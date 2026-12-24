#!/usr/bin/env node
/**
 * keeps the pictures of the projects' live pages up to date:
 *
 *   pnpm run refresh <project-id> [picture…]   # retake its pictures, or only the named ones
 *   pnpm run stale [project-id…]               # list the pictures whose live page looks different
 *
 * how each picture is taken is in scripts/picture-recipes.mjs. refresh changes files here and
 * nothing else: the alt texts and captions are for whoever ran it to check, and so are the
 * commit and the push. it needs chrome; PICTURES_CHROME names another chromium's path.
 * nothing opens on the screen and nothing makes a sound.
 */
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { runnerImport } from "vite";
import { compare, pixels, WIDTH } from "./picture-compare.mjs";
import { KEPT, MANUAL, RECIPES } from "./picture-recipes.mjs";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const SHOWCASE = join(ROOT, "src/lib/showcase.ts");
const PICTURE_WIDTH = 2560;
/** pages open at once: more than this and the heavy ones slow each other down */
const AT_ONCE = 4;
/** our own visits stay out of the sites' visitor numbers */
const ANALYTICS = /posthog\.com|google-analytics\.com|googletagmanager\.com/;

/** showcase.ts imports json and files without extensions, so vite loads it */
async function loadProjects() {
    const { module } = await runnerImport(SHOWCASE, { root: ROOT, configFile: false, logLevel: "error" });
    return module.PROJECTS;
}

/** each picture's shot in showcase.ts, by image id: `/showcase/tally-timeline-2560.webp` is `tally-timeline` */
const shotOf = (project, image) => project.shots.find((s) => s.image.src.replace(/^.*\/|-\d+\.webp$/g, "") === image);

const launch = () =>
    chromium.launch({
        ...(process.env.PICTURES_CHROME ? { executablePath: process.env.PICTURES_CHROME } : { channel: "chrome" }),
        // headless chrome draws in software unless told otherwise, and maps and canvases crawl
        args: ["--mute-audio", "--enable-gpu"],
        env: { ...process.env, PULSE_SINK: "agent_silence" },
    });

/** a page gets a second go before it counts as failed: a slow network or a crashed tab is not news */
const onPage = (browser, recipe, use) => openPage(browser, recipe, use).catch(() => openPage(browser, recipe, use));

/** opens a recipe's page, follows its steps and waits for it to settle; `use` gets the page */
async function openPage(browser, recipe, use) {
    const context = await browser.newContext({
        viewport: { width: recipe.width, height: Math.round((recipe.width * 9) / 16) },
        deviceScaleFactor: PICTURE_WIDTH / recipe.width,
        locale: "en-US",
        timezoneId: "Europe/Prague",
        colorScheme: "light",
    });
    try {
        await context.route(ANALYTICS, (route) => route.abort());
        const page = await context.newPage();
        page.setDefaultTimeout(30_000);
        if (recipe.clock) await page.clock.setFixedTime(recipe.clock);
        const response = await page.goto(recipe.url, { timeout: 30_000 });
        if (!response?.ok()) throw new Error(`${recipe.url} answered ${response?.status()}`);
        await loaded(page);
        await recipe.steps?.(page);
        await loaded(page);
        // entrances and scroll reveals
        await page.waitForTimeout(3000);
        return await use(page);
    } finally {
        await context.close();
    }
}

/** the network quiet, the fonts in and the images on the screen loaded */
async function loaded(page) {
    await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
    await page.waitForFunction(
        () =>
            document.fonts.status === "loaded" &&
            [...document.images].every(
                (i) => i.complete || !i.checkVisibility() || i.getBoundingClientRect().top > innerHeight,
            ),
        null,
        { timeout: 10_000 },
    );
}

/** where a recipe's ignored things are on the screen, as fractions of it */
const ignoredBoxes = (page, selectors = []) =>
    page.evaluate(
        (list) =>
            list.flatMap((selector) => {
                const found = [...document.querySelectorAll(selector)];
                if (!found.length) throw new Error(`nothing matches ${selector}, which the recipe ignores`);
                return found.map((el) => {
                    const r = el.getBoundingClientRect();
                    return { x: r.x / innerWidth, y: r.y / innerHeight, width: r.width / innerWidth, height: r.height / innerHeight };
                });
            }),
        selectors,
    );

/** runs `work` over `items`, a few at a time, in order of the results */
async function few(items, work) {
    const results = [];
    let next = 0;
    const lane = async () => {
        while (next < items.length) {
            const i = next++;
            results[i] = await work(items[i]);
        }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, items.length) }, lane));
    return results;
}

/**
 * writes today as the day a picture was taken. a date that was the last use of a named day
 * takes the name with it, since an unused one fails the type check
 */
export function dateShot(source, image, today) {
    const key = /^[a-z_$][\w$]*$/i.test(image) ? `.${image}` : `["${image}"]`;
    const start = source.indexOf(`image: SHOWCASE_IMAGES${key},`);
    const at = source.indexOf("taken: ", start);
    if (start < 0 || at < 0) throw new Error(`showcase.ts has no dated shot of ${image}`);
    const end = source.indexOf(",", at);
    const was = source.slice(at + "taken: ".length, end);
    const dated = `${source.slice(0, at)}taken: "${today}"${source.slice(end)}`;
    if (!/^\w+$/.test(was) || dated.match(new RegExp(`\\b${was}\\b`, "g")).length > 1) return dated;
    return dated.replace(new RegExp(`(?:/\\*\\*[^\\n]*\\*/\\n)?const ${was} = [^\\n]*\\n`), "");
}

function recipesFor(id) {
    if (RECIPES[id]) return RECIPES[id];
    const known = Object.keys(RECIPES).join(", ");
    throw new Error(MANUAL[id] ? `${id} is done by hand: ${MANUAL[id]}` : `no recipe for "${id}". there are recipes for ${known}`);
}

async function refresh(id, only) {
    const all = recipesFor(id);
    const unknown = only.find((image) => !all.some((r) => r.image === image));
    if (unknown) throw new Error(`${id} has no recipe for "${unknown}", only for ${all.map((r) => r.image).join(", ")}`);
    const recipes = only.length ? all.filter((r) => only.includes(r.image)) : all;
    const project = (await loadProjects()).find((p) => p.id === id);
    const work = await mkdtemp(join(tmpdir(), `pictures-${id}-`));
    const masters = join(work, "new");
    await mkdir(masters);
    const browser = await launch();
    try {
        // every picture first, so a page that fails leaves the repo as it was
        await few(recipes, (recipe) =>
            onPage(browser, recipe, (page) => page.screenshot({ path: join(masters, `${recipe.image}.png`) })),
        );
    } finally {
        await browser.close();
    }
    for (const { image } of recipes) {
        await sharp(join(ROOT, "public", shotOf(project, image).image.src)).png().toFile(join(work, `${image}-before.png`));
    }
    execFileSync("node", [join(ROOT, "scripts/showcase-images.mjs"), masters, "--keep"], { stdio: "inherit" });
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    let source = await readFile(SHOWCASE, "utf8");
    for (const { image } of recipes) source = dateShot(source, image, today);
    await writeFile(SHOWCASE, source);

    console.log(`\n${id}: ${recipes.length} new, dated ${today}. look at each one: do its words still describe it?`);
    for (const { image } of recipes) {
        const shot = shotOf(project, image);
        console.log(`\n  new      ${join(masters, `${image}.png`)}`);
        console.log(`  before   ${join(work, `${image}-before.png`)}`);
        console.log(`  alt      ${shot.alt}`);
        console.log(`  caption  ${shot.caption ?? "(none)"}`);
    }
    console.log(`\nthe words are in src/lib/showcase.ts. nothing is committed; to undo it: git checkout public/showcase src/lib/showcase.ts src/lib/showcase-images-generated.ts.`);
}

/** the picture and the page side by side, what differs outlined in red on both */
async function sideBySide(picture, frame, tiles, path) {
    const { data, info } = await sharp(picture).resize({ width: WIDTH * 2 }).png().toBuffer({ resolveWithObject: true });
    const marks = tiles.map((t) => `<rect x="${t.x * 2}" y="${t.y * 2}" width="${t.size * 2}" height="${t.size * 2}"/>`).join("");
    const outline = Buffer.from(
        `<svg width="${info.width}" height="${info.height}"><g fill="red" fill-opacity=".15" stroke="red">${marks}</g></svg>`,
    );
    const live = await sharp(frame).resize({ width: info.width, height: info.height, fit: "fill" }).png().toBuffer();
    await sharp({ create: { width: info.width * 2 + 20, height: info.height, channels: 3, background: "#fff" } })
        .composite([data, live].flatMap((input, i) => [input, outline].map((layer) => ({ input: layer, left: i * (info.width + 20), top: 0 }))))
        .png()
        .toFile(path);
}

async function check(browser, project, recipe, work) {
    const shot = shotOf(project, recipe.image);
    const file = join(ROOT, "public", shot.image.src);
    try {
        const { frames, ignore } = await onPage(browser, recipe, async (page) => {
            const boxes = await ignoredBoxes(page, recipe.ignore);
            const taken = [];
            for (let i = 0; i < 5; i += 1) {
                taken.push(await page.screenshot());
                await page.waitForTimeout(700);
            }
            return { frames: taken, ignore: boxes };
        });
        const result = compare(await pixels(file), await Promise.all(frames.map(pixels)), ignore);
        const picture = join(work, `${recipe.image}.png`);
        await sideBySide(file, frames[0], result.tiles, picture);
        return { project, recipe, shot, picture, ...result };
    } catch (error) {
        return { project, recipe, shot, verdict: "failed", why: error.message.split("\n")[0] };
    }
}

async function stale(ids) {
    const chosen = ids.length ? ids : Object.keys(RECIPES);
    const jobs = chosen.flatMap((id) => recipesFor(id).map((recipe) => ({ id, recipe })));
    const projects = await loadProjects();
    const work = await mkdtemp(join(tmpdir(), "pictures-stale-"));
    const browser = await launch();
    let results;
    try {
        results = await few(jobs, ({ id, recipe }) => check(browser, projects.find((p) => p.id === id), recipe, work));
    } finally {
        await browser.close();
    }
    const percent = (n) => `${Math.round(n * 100)}%`.padStart(4);
    const SAYS = { old: "LOOKS OLD", same: "same", unsure: "can't tell, most of it moves", failed: "COULDN'T TAKE IT" };
    for (const r of results) {
        const numbers = r.why ?? `${percent(r.changed)} differs, ${percent(r.compared)} of it compared`;
        console.log(`${r.project.id.padEnd(13)} ${r.recipe.image.padEnd(20)} ${r.shot.taken}  ${numbers}  ${SAYS[r.verdict]}`);
    }
    const old = results.filter((r) => r.verdict !== "same");
    const again = [...new Set(old.map((r) => r.project.id))].map(
        (id) => `  pnpm run refresh ${id} ${old.filter((r) => r.project.id === id).map((r) => r.recipe.image).join(" ")}`,
    );
    console.log(`\npicture and page side by side: ${work}`);
    if (again.length) console.log(`look at those, then:\n${again.join("\n")}`);
    else console.log("every picture still looks like its page");
    if (!ids.length) console.log(`by hand, never checked: ${[...Object.keys(MANUAL), ...Object.keys(KEPT)].join(", ")}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [command, ...ids] = process.argv.slice(2);
    const run = command === "refresh" && ids.length ? refresh(ids[0], ids.slice(1)) : command === "stale" ? stale(ids) : null;
    if (!run) {
        console.error("usage: pnpm run refresh <project-id> [picture…]\n       pnpm run stale [project-id…]");
        process.exit(1);
    }
    run.catch((error) => {
        console.error(error.message);
        process.exit(1);
    });
}

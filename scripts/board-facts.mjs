#!/usr/bin/env node
/**
 * reads the numbers the homepage states off the projects themselves and writes them to
 * src/lib/board-facts.json (plus the model map toy's points). run it by hand when a
 * number should move, look at the diff, commit it:
 *
 *   pnpm run facts                 # everything it can reach
 *   pnpm run facts tally radio  # only some sources
 *
 * sources: the public endpoints a visitor can open (the model map page, diskzokej's
 * /api/radio, font tinder's catalog, github's api for beadside's first issue, the
 * breakbeat loom's own modules as the site serves them, npm for oneset's version, the
 * apify store for my actors and their prices) and the local repos for git history
 * (tally, the t3 fork), for the apps that run on oneset and for barkestra's score. a source that can't be read
 * keeps its last value and says so, so a run on a machine without the repos still
 * refreshes the rest. every section carries the date it was read.
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const OUT = join(ROOT, "src/lib/board-facts.json");
const MODEL_OUT = join(ROOT, "src/components/minis/model-map-points.json");

const REPOS = {
    tally: process.env.TALLY_REPO ?? join(homedir(), "git/tally"),
    t3: process.env.T3_REPO ?? join(homedir(), "git/t3code"),
};
/** the fork's shipping branch and the upstream it sits on */
const T3_BRANCH = process.env.T3_BRANCH ?? "release-feed";
const T3_UPSTREAM = process.env.T3_UPSTREAM ?? "origin/main";
/** whose commits count as mine in the fork; upstream work cherry-picked into it does not */
const ME = process.env.GIT_AUTHOR_MATCH ?? "michal.psencik";

const today = () => new Date().toISOString().slice(0, 10);
const git = (repo, ...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();

async function json(url) {
    const res = await fetch(url, { headers: { "user-agent": "thatmike1.dev facts script" } });
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return res.json();
}

/** tally: commits per day from the first to the last, and whether anyone else wrote any */
function tally() {
    const repo = REPOS.tally;
    const lines = git(repo, "log", "--format=%ad|%an", "--date=short").split("\n").filter(Boolean);
    const dates = lines.map((l) => l.split("|")[0]).sort();
    const authors = new Set(lines.map((l) => l.split("|")[1]));
    const from = dates[0];
    const to = dates.at(-1);
    const span = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
    const days = Array.from({ length: span }, () => 0);
    for (const d of dates) days[Math.round((Date.parse(d) - Date.parse(from)) / 86_400_000)]++;
    return { readOn: today(), from, to, commits: dates.length, authors: authors.size, days };
}

/** the t3 fork: my commits on the shipping branch since it left upstream, and their lines */
function t3() {
    const repo = REPOS.t3;
    const base = git(repo, "merge-base", T3_BRANCH, T3_UPSTREAM);
    const range = `${base}..${T3_BRANCH}`;
    const mine = git(repo, "log", "--no-merges", `--author=${ME}`, "--format=%H", range)
        .split("\n")
        .filter(Boolean);
    const numstat = git(repo, "log", "--no-merges", `--author=${ME}`, "--numstat", "--format=", range);
    let added = 0;
    let removed = 0;
    const files = new Set();
    for (const row of numstat.split("\n")) {
        const [a, d, file] = row.split("\t");
        if (!file || a === "-") continue;
        added += Number(a);
        removed += Number(d);
        files.add(file);
    }
    const others = git(repo, "log", "--no-merges", "--format=%an", range)
        .split("\n")
        .filter((name) => name && !name.includes(ME)).length;
    return {
        readOn: today(),
        branch: T3_BRANCH,
        upstreamFrom: git(repo, "log", "-1", "--format=%cd", "--date=short", base),
        head: git(repo, "log", "-1", "--format=%cd", "--date=short", T3_BRANCH),
        commits: mine.length,
        added,
        removed,
        files: files.size,
        cherryPicked: others,
    };
}

/** diskzokej's public dial: stations per lane, in the dial's order from quiet to loud */
async function radio() {
    const data = await json("https://diskzokej.thatmike1.dev/api/radio");
    const lanes = data.lanes.map((lane) => ({
        lane: lane.name,
        note: lane.note,
        stations: data.stations.filter((s) => s.lane === lane.id).length,
    }));
    return { readOn: today(), stations: data.stations.length, lanes };
}

/** the model map page's own data: how many points, how many priced, the frontier */
async function models() {
    const res = await fetch("https://models.thatmike1.dev/");
    if (!res.ok) throw new Error(`models.thatmike1.dev: ${res.status}`);
    const html = await res.text();
    const start = html.indexOf("const P = ");
    const end = html.indexOf(";\n", start);
    if (start === -1 || end === -1) throw new Error("model map page: no data block");
    const P = JSON.parse(html.slice(start + "const P = ".length, end));
    const priced = P.rows.filter((r) => typeof r.cost === "number" && typeof r.ii === "number");
    const current = priced.filter((r) => r.tier === "current");
    const frontier = (rows) => {
        let best = -Infinity;
        let n = 0;
        for (const r of [...rows].sort((a, b) => a.cost - b.cost)) {
            if (r.ii > best) {
                best = r.ii;
                n++;
            }
        }
        return n;
    };
    // the page's own short label (the name before its parenthesis) and its effort words,
    // where "none" is shown as "off" and a model without a dial has no effort at all
    const points = current
        .map((r) => [
            r.name.split(" (")[0].trim(),
            r.creator,
            r.effort === "none" ? "off" : (r.effort ?? ""),
            r.ii,
            r.cost,
            Math.round(r.tokens / 100) / 10,
        ])
        .sort((a, b) => a[4] - b[4]);
    await writeFile(
        MODEL_OUT,
        `${JSON.stringify({ refreshed: P.generated, version: P.version, points }, null, 0)}\n`,
    );
    return {
        readOn: today(),
        version: P.version,
        refreshed: P.generated,
        points: P.rows.length,
        priced: priced.length,
        frontier: frontier(priced),
        current: current.length,
        currentFrontier: frontier(current),
    };
}

/** font tinder's catalog: how many families, and each deck's shape map squeezed onto a grid */
async function fonts() {
    const catalog = await json("https://fonts.thatmike1.dev/catalog.json");
    const cols = 47;
    const rows = 31;
    const decks = new Map();
    for (const family of catalog.families) {
        for (const [deck, [x, y]] of Object.entries(family.map ?? {})) {
            if (!decks.has(deck)) decks.set(deck, { fonts: 0, cells: new Map() });
            const entry = decks.get(deck);
            entry.fonts++;
            const key = `${Math.min(cols - 1, Math.floor(x * cols))},${Math.min(rows - 1, Math.floor(y * rows))}`;
            entry.cells.set(key, (entry.cells.get(key) ?? 0) + 1);
        }
    }
    const order = ["reading", "code", "headings"];
    const maps = [...decks.entries()]
        .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
        .map(([deck, { fonts, cells }]) => ({
            deck,
            fonts,
            cells: [...cells.entries()]
                .map(([key, n]) => [...key.split(",").map(Number), n])
                .sort((a, b) => a[0] - b[0] || a[1] - b[1])
                .flat(),
        }));
    return {
        readOn: today(),
        builtAt: catalog.builtAt.slice(0, 10),
        families: catalog.count,
        grid: { cols, rows },
        maps,
    };
}

/** the breakbeat loom's feel the board draws: fast jungle, the one in its screenshot */
const BREAKBEAT_FEEL = 1;

/**
 * the breakbeat loom: its feels, how many written parts each lane family has, its
 * recorded kits, its bass lines, and one feel's groove as written. the site serves its own es modules, so this fetches them,
 * imports them from a scratch folder and reads the numbers off the code that plays
 */
async function breakbeat() {
    const base = "https://breakbeat.thatmike1.dev/src/";
    const dir = await mkdtemp(join(tmpdir(), "breakbeat-facts-"));
    try {
        // pattern.js and recorded-kit.js import bass.js and kits.js, so those come too
        const files = ["pattern.js", "bass.js", "kits.js", "groove-parts.js", "playground.js", "recorded-kit.js"];
        for (const file of files) {
            const res = await fetch(base + file);
            if (!res.ok) throw new Error(`${base + file}: ${res.status}`);
            await writeFile(join(dir, file), await res.text());
        }
        const load = (file) => import(pathToFileURL(join(dir, file)).href);
        const { PRESETS, STEPS, TRACKS } = await load("pattern.js");
        const { PARTS } = await load("groove-parts.js");
        const { FEELS } = await load("playground.js");
        const { BASS_LINES } = await load("bass.js");
        const { KITS } = await load("kits.js");
        const { kitFiles } = await load("recorded-kit.js");
        // the kits that play recordings (the original synth has no lanes), and their files
        const recorded = KITS.filter((kit) => kit.lanes);
        const recordings = recorded.reduce((sum, kit) => sum + kitFiles(kit).length, 0);
        // a feel's combinations are its written kick, hat and rim+ghost parts, crossed
        const combos = PARTS.map((bank) => {
            const seen = new Set();
            for (const kick of bank)
                for (const hat of bank)
                    for (const clicks of bank)
                        seen.add(JSON.stringify([kick.kick, hat.hat, clicks.perc, clicks.ghost]));
            return seen.size;
        });
        const preset = PRESETS[BREAKBEAT_FEEL];
        return {
            readOn: today(),
            feels: FEELS.map((feel, i) => ({ name: feel.name.toLowerCase(), bpm: PRESETS[i].bpm })),
            partsPerLane: Math.min(...PARTS.map((bank) => bank.length)),
            combinations: Math.min(...combos),
            kits: recorded.map((kit) => kit.label.toLowerCase()),
            recordings,
            bassLines: Math.min(...BASS_LINES.map((lines) => lines.length)),
            steps: STEPS,
            groove: {
                feel: FEELS[BREAKBEAT_FEEL].name.toLowerCase(),
                bpm: preset.bpm,
                lanes: preset.tracks.map((track) => ({
                    lane: TRACKS.find((t) => t.id === track.id).name.toLowerCase(),
                    steps: track.steps.map((v) => Math.round(v * 100) / 100),
                })),
            },
        };
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
}

/** beadside's first outside issue, as github shows it */
async function beadsideIssue() {
    const issue = await json("https://api.github.com/repos/thatmike1/beadside/issues/1");
    return {
        readOn: today(),
        number: issue.number,
        title: issue.title,
        state: issue.state,
        author: issue.user.login,
        opened: issue.created_at.slice(0, 10),
    };
}

/**
 * oneset: how many of my apps run on it, read off their code. every package.json under
 * the roots below that depends on oneset is one app (a package inside an app's folder
 * counts once, with its app); an app serves its actions through oneset when its code
 * imports oneset/doors outside its tests, and calls other apps through it when it only
 * imports the client or remote reader. oneset's own repo and its trial copies are not apps. the page names
 * only the apps already public on it; the rest stay a number, so no name is written here
 */
const ONESET_ROOTS = (process.env.ONESET_ROOTS ?? `${join(homedir(), "git")}:${join(homedir(), "git/ccChat-general/projects")}`).split(":");
/** folder names the page may say out loud, as it says them */
const ONESET_PUBLIC = { nakup: "nákup", diskzokej: "diskzokej" };

async function oneset() {
    const found = execFileSync(
        "find",
        [...ONESET_ROOTS, "-maxdepth", "4", "-name", "package.json", "-not", "-path", "*/node_modules/*", "-not", "-path", "*/.git/*"],
        { encoding: "utf8" },
    )
        .split("\n")
        .filter(Boolean);
    const apps = new Map();
    for (const file of found) {
        const pkg = JSON.parse(await readFile(file, "utf8"));
        const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
        if (pkg.name === "oneset" || !deps.oneset) continue;
        const dir = resolve(file, "..");
        // oneset's own repo, its trials and its packing test are not apps
        if (/\/oneset[^/]*(\/|$)/.test(dir.slice(homedir().length))) continue;
        // a package inside another app's folder (a web/ or server/ half) is that app
        // the deepest root it sits under, so a project folder is not counted as its parent repo
        const root = ONESET_ROOTS.map((r) => resolve(r))
            .sort((a, b) => b.length - a.length)
            .find((r) => dir.startsWith(`${r}/`));
        const app = dir.slice(root.length + 1).split("/")[0];
        const code = execFileSync(
            "grep",
            ["-rhoE", "--include=*.js", "--include=*.mjs", "--include=*.ts", "--include=*.tsx", "--exclude-dir=node_modules", "--exclude-dir=dist", "--exclude-dir=vendor", "--exclude-dir=test", "--exclude-dir=tests", "--exclude=*.test.*", "from [\"']oneset(/[a-z]+)?[\"']", join(root, app)],
            { encoding: "utf8" },
        );
        const serves = code.includes("oneset/doors");
        const seen = apps.get(app) ?? { serves: false };
        apps.set(app, { serves: seen.serves || serves });
    }
    // a machine without the repos finds none; keep the last count rather than write a zero
    if (!apps.size) throw new Error("found no app on oneset; are the repos on this machine?");
    const latest = await json("https://registry.npmjs.org/oneset/latest");
    const names = [...apps.keys()];
    return {
        readOn: today(),
        version: latest.version,
        apps: apps.size,
        serving: names.filter((n) => apps.get(n).serves).length,
        calling: names.filter((n) => !apps.get(n).serves).length,
        named: names.filter((n) => n in ONESET_PUBLIC && apps.get(n).serves).map((n) => ONESET_PUBLIC[n]).sort(),
    };
}

/** barkestra's score for the song in the clip on the page: deck the halls, as the dog sings it */
const BARKESTRA_SONG =
    process.env.BARKESTRA_SONG ?? join(homedir(), "git/ccChat-general/projects/barkestra/songs/deck.py");

/**
 * barkestra: every note the dog sings in the clip, as [pitch, beat]. the score writes
 * one verse and sings it twice, the second a whole tone up, so this reads the verse and
 * the line that repeats it, and refuses a score that is no longer built that way
 */
async function barkestra() {
    const source = await readFile(BARKESTRA_SONG, "utf8");
    const verse = source.match(/^LINE = \(\n([\s\S]*?)^\)/m)?.[1];
    const repeat = "SONG = [(at(16 * v + t), n + 2 * v) for v in range(2) for t, n in LINE]";
    if (!verse || !source.includes(repeat)) throw new Error("barkestra's score is written another way now");
    const line = [...verse.matchAll(/\(([\d.]+), (\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const notes = [0, 1].flatMap((v) => line.map(([beat, pitch]) => [pitch + 2 * v, beat + 16 * v]));
    return { readOn: today(), song: "deck the halls", verse: 16, notes };
}

/** my actors on the apify store: how many are public, and what a row costs, cheapest to dearest */
async function actors() {
    const { data } = await json("https://api.apify.com/v2/store?username=thatmike1&limit=1000");
    const rows = data.items.map(
        (actor) =>
            actor.currentPricingInfo?.pricingPerEvent?.actorChargeEvents?.["apify-default-dataset-item"]?.eventPriceUsd,
    );
    // a free or differently priced actor would make "pay by the row" untrue, so it stops here
    if (!rows.length || rows.some((price) => typeof price !== "number")) {
        throw new Error("an actor has no price per row");
    }
    return { readOn: today(), actors: rows.length, rows: rows.sort((a, b) => a - b) };
}

const SOURCES = { tally, t3, radio, models, fonts, beadsideIssue, breakbeat, oneset, barkestra, actors };

async function main() {
    const wanted = process.argv.slice(2);
    const names = wanted.length ? wanted : Object.keys(SOURCES);
    const unknown = names.filter((n) => !(n in SOURCES));
    if (unknown.length) throw new Error(`unknown source: ${unknown.join(", ")}`);

    let facts = {};
    try {
        facts = JSON.parse(await readFile(OUT, "utf8"));
    } catch {
        // first run: nothing to keep
    }
    for (const name of names) {
        try {
            facts[name] = await SOURCES[name]();
            console.log(`${name.padEnd(14)} read`);
        } catch (error) {
            console.error(`${name.padEnd(14)} kept the last value (${error.message.split("\n")[0]})`);
        }
    }
    await writeFile(OUT, `${JSON.stringify(facts, null, 2)}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main().catch((error) => {
        console.error(error.message);
        process.exit(1);
    });
}

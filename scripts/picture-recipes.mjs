/**
 * how each picture of a live page is taken, one entry per picture, by project id. read by
 * scripts/pictures.mjs, for `pnpm run refresh <id>` and `pnpm run stale`.
 *
 * image: its id in SHOWCASE_IMAGES. url: the page. width: the browser's width in css px;
 *   every picture is 16:9 and comes out 2560 wide, so a smaller width means bigger text.
 * clock: the moment the page believes it is, for pages that show something dated.
 * steps: what to click, scroll to or wait for, as playwright calls. it stops with an error
 *   when something is gone, which is how a redesigned page says its recipe needs a look.
 * ignore: selectors for what is meant to change by itself (rankings, what's playing). the
 *   check doesn't compare those places; the picture still shows them.
 */

const scrollTo = (locator, block = "start") =>
    locator.evaluate((el, where) => el.scrollIntoView({ block: where, behavior: "instant" }), block);

const nexiflow = async (page) => {
    await page.getByRole("button", { name: "Odmítnout vše" }).click();
};
const LOOM = { url: "https://breakbeat.thatmike1.dev/", width: 1920 };
const breakbeat = async (page, feel) => {
    await page.getByRole("button", { name: "Skip tour" }).click();
    await page.getByRole("button", { name: feel }).click();
    await page.locator("#play").click();
};

/** zermatt before dawn on 4 december 2026, when mercury stays behind the ridge: far from home on purpose */
const ZERMATT = {
    url: "https://canisee.thatmike1.dev/?at=46.0207,7.7491&t=20261203T2350Z&sel=planet-tonight-mercury-2026-12-04",
    width: 1920,
    clock: "2026-12-03T23:50:00Z",
};

const mapDrawn = (page) => page.getByText("Drawing the map").waitFor({ state: "hidden", timeout: 40_000 });

export const RECIPES = {
    nexiflow: [
        { image: "nexiflow", url: "https://nexiflow.cz", width: 1440, steps: nexiflow },
        {
            image: "nexiflow-handover",
            url: "https://nexiflow.cz",
            width: 1440,
            steps: async (page) => {
                await nexiflow(page);
                await scrollTo(page.locator("section", { hasText: "Promluvte si se zákazníkem" }).last(), "center");
                // the bar at the top covers a strip, so the middle is a little lower
                await page.evaluate(() => scrollBy({ top: -48, behavior: "instant" }));
            },
        },
    ],
    // one tracking cookie planted, so the readout has something it blocked
    "good-cookie": [
        {
            image: "good-cookie",
            url: "https://goodcookie.app/",
            width: 1920,
            steps: (page) => page.locator("#dock-btn").click(),
        },
    ],
    tapeline: [
        { image: "tapeline", url: "https://size-chart.thatmike1.dev/", width: 1440 },
        {
            image: "tapeline-collection",
            url: "https://size-chart.thatmike1.dev/",
            width: 1440,
            steps: (page) => scrollTo(page.locator("section", { hasText: "One chart for the whole collection" }).last(), "center"),
        },
    ],
    messscribe: [
        { image: "messscribe", url: "https://www.ssscribe.app/", width: 1280 },
        {
            image: "messscribe-chat",
            url: "https://www.ssscribe.app/",
            width: 1280,
            steps: (page) => scrollTo(page.locator("section.preview"), "center"),
        },
    ],
    "t3-code": [
        { image: "t3", url: "https://t3.thatmike1.dev/", width: 1920 },
        {
            image: "t3-switcher",
            url: "https://t3.thatmike1.dev/",
            width: 1920,
            steps: async (page) => {
                await scrollTo(page.getByRole("heading", { name: "Ctrl+Tab between threads" }));
                await page.evaluate(() => scrollBy({ top: -127, behavior: "instant" }));
                // the demo steps through the list by itself and closes it, so its clock is
                // stopped 2.4 seconds in, on the fourth thread
                const now = Date.now();
                await page.clock.install({ time: now });
                await page.clock.pauseAt(now + 1000);
                await page.locator("[data-sw=walk]").click();
                await page.clock.runFor(2400);
            },
        },
    ],
    "model-map": [
        {
            image: "models-frontier",
            url: "https://models.thatmike1.dev/",
            width: 1920,
            ignore: ["#meta", "#canvas", "#rail"],
        },
        {
            image: "models",
            url: "https://models.thatmike1.dev/",
            width: 1920,
            steps: (page) => scrollTo(page.locator("#rows")),
            ignore: ["#meta", "#status", "#tbl"],
        },
    ],
    "font-tinder": [
        {
            image: "fonts",
            url: "https://fonts.thatmike1.dev/",
            width: 2560,
            steps: (page) => page.getByText("start swiping").click(),
        },
    ],
    diskzokej: [
        {
            image: "diskzokej",
            url: "https://diskzokej.thatmike1.dev/",
            width: 2560,
            steps: async (page) => {
                for (const station of ["cliqhop idm", "Groove Salad", "Record UK Garage"]) {
                    await page.getByRole("button", { name: `add ${station} to favorites`, exact: true }).first().click();
                }
                await page.getByRole("button", { name: "tune to Chillsynth" }).first().click();
                await page.mouse.move(0, 0);
                await page.waitForTimeout(3000);
            },
            ignore: [".row .what", ".nowline", ".talk"],
        },
    ],
    canisee: [
        {
            ...ZERMATT,
            image: "canisee",
            steps: mapDrawn,
        },
        {
            ...ZERMATT,
            image: "canisee-look",
            steps: async (page) => {
                await mapDrawn(page);
                await page.locator(".look-tile").first().click();
            },
        },
    ],
    breakbeat: [
        {
            image: "breakbeat",
            ...LOOM,
            steps: async (page) => {
                await breakbeat(page, "Fast jungle");
                await page.locator("[data-fill='4']").click();
                await page.keyboard.down("3");
            },
        },
        {
            image: "breakbeat-bass",
            ...LOOM,
            steps: async (page) => {
                await breakbeat(page, "Heavy breaks");
                await page.locator("#bass-pick").click();
            },
        },
        {
            image: "breakbeat-take",
            ...LOOM,
            steps: async (page) => {
                await breakbeat(page, "Bouncy garage");
                await page.locator("#kit").selectOption("bop");
                await page.locator("#record").click();
                await page.waitForTimeout(8000);
            },
        },
    ],
};

/** pictures nobody can retake by opening a page, by project id, and why */
export const MANUAL = {
    barkestra: "its picture is a frame of its film: `pnpm run film <film.mp4>`",
    "apify-actors": "a grid put together from the actors' store icons, not a page",
    beadside: "runs on your own machine, staged with an invented backlog; two of the four are the october before",
    oneset: "a throwaway app on the library, staged for the picture",
    tally: "runs on your own machine, fed an invented week",
    nakup: "behind a login, staged with an invented household",
};

/** single pictures kept as they are inside a project that has recipes */
export const KEPT = { "breakbeat-october": "how it looked on its first day" };

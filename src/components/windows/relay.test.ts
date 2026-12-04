import { describe, expect, it } from "vitest";
import { checkDial, checkMap, parseDial, parseMapPage, readCapped } from "./relay";

const RADIO = {
    lanes: [
        { id: "drift", name: "drift", note: "no beats, no words", hue: "electronic" },
        { id: "breaks", name: "breaks", note: "chopped drums", hue: "electronic" },
        { id: "empty", name: "empty", note: "nothing here" },
    ],
    stations: [
        {
            id: "soma-dronezone",
            kind: "live",
            source: "somafm",
            name: "Drone Zone",
            lane: "drift",
            blurb: "Served best chilled.",
            listeners: 896,
            stream: "https://ice1.somafm.com/dronezone",
            image: "https://api.somafm.com/logos/256/dronezone.png",
            now: { artist: "Waveform Transmission", title: "V 3.2-3.4" },
        },
        { name: "Record Jungle", lane: "breaks", source: "radio record", listeners: null, now: null },
        { name: "Nowhere", lane: "no-such-lane" },
        { lane: "breaks" },
        "junk",
    ],
};

describe("dial relay", () => {
    it("keeps lanes, stations and what is playing, and drops streams and images", () => {
        const dial = parseDial(RADIO, "2026-12-04T00:00:00.000Z");
        expect(dial).not.toBeNull();
        expect(dial!.lanes.map((l) => l.id)).toEqual(["drift", "breaks"]);
        expect(dial!.stations).toHaveLength(2);
        expect(dial!.stations[0]).toEqual({
            name: "Drone Zone",
            lane: "drift",
            source: "somafm",
            listeners: 896,
            now: { artist: "Waveform Transmission", title: "V 3.2-3.4" },
            blurb: "Served best chilled.",
        });
        expect(JSON.stringify(dial)).not.toContain("http");
    });

    it("caps long strings", () => {
        const long = { ...RADIO, stations: [{ name: "x".repeat(500), lane: "drift", blurb: "y".repeat(900) }] };
        const dial = parseDial(long, "2026-12-04T00:00:00.000Z")!;
        expect(dial.stations[0].name.length).toBeLessThanOrEqual(60);
        expect(dial.stations[0].blurb.length).toBeLessThanOrEqual(140);
    });

    it("refuses what is not a dial", () => {
        expect(parseDial(null, "x")).toBeNull();
        expect(parseDial({ lanes: [], stations: [] }, "x")).toBeNull();
        expect(parseDial({ lanes: "drift", stations: [] }, "x")).toBeNull();
        expect(parseDial({ lanes: RADIO.lanes, stations: Array(401).fill(RADIO.stations[0]) }, "x")).toBeNull();
    });

    it("the window's own check accepts the relay's output and nothing without a date", () => {
        const dial = parseDial(RADIO, "2026-12-04T00:00:00.000Z");
        const round = checkDial(JSON.parse(JSON.stringify(dial)));
        expect(round).toEqual(dial);
        expect(checkDial({ ...dial, readAt: "not a date" })).toBeNull();
    });
});

const row = (name: string, ii: number, cost: number, effort: string | null = "high", tier = "current") => ({
    name: `${name} (Something)`,
    creator: "Anthropic",
    tier,
    effort,
    ii,
    cost,
    tokens: 12345,
});

const page = (P: unknown) => `<html><script>\nconst P = ${JSON.stringify(P)};\nconst other = 1;\n</script></html>`;

describe("model map relay", () => {
    const rows = Array.from({ length: 10 }, (_, i) => row(`Model ${i}`, 20 + i, 0.01 * (i + 1)));

    it("reads the current points out of the page, the way the facts script does", () => {
        const map = parseMapPage(
            page({ generated: "2026-12-01", version: 5, rows: [...rows, row("Old", 10, 1, "low", "legacy"), row("Dial", 30, 0.5, "none")] }),
        );
        expect(map).not.toBeNull();
        expect(map!.refreshed).toBe("2026-12-01");
        expect(map!.version).toBe(5);
        expect(map!.points).toHaveLength(11);
        expect(map!.points.find((p) => p[0] === "Dial")?.[2]).toBe("off");
        expect(map!.points[0]).toEqual(["Model 0", "Anthropic", "high", 20, 0.01, 12.3]);
        // sorted by cost
        const costs = map!.points.map((p) => p[4]);
        expect(costs).toEqual([...costs].sort((a, b) => a - b));
    });

    it("refuses a page without its data block, or with too little in it", () => {
        expect(parseMapPage("<html>nothing</html>")).toBeNull();
        expect(parseMapPage("const P = {not json;\n")).toBeNull();
        expect(parseMapPage(page({ generated: "2026-12-01", version: 5, rows: rows.slice(0, 3) }))).toBeNull();
        expect(parseMapPage(page({ version: 5, rows }))).toBeNull();
    });

    it("drops points with impossible numbers", () => {
        const bad = [...rows, row("Free", 40, 0), row("Genius", 400, 1), { ...row("NaN", 30, 1), ii: "30" }];
        const map = parseMapPage(page({ generated: "2026-12-01", version: 5, rows: bad }))!;
        expect(map.points.map((p) => p[0])).not.toContain("Free");
        expect(map.points.map((p) => p[0])).not.toContain("Genius");
        expect(map.points).toHaveLength(10);
    });

    it("the window's own check round-trips the relay's output", () => {
        const map = parseMapPage(page({ generated: "2026-12-01T10:00:00Z", version: 5, rows }))!;
        expect(map.refreshed).toBe("2026-12-01");
        expect(checkMap(JSON.parse(JSON.stringify(map)))).toEqual(map);
        expect(checkMap({ ...map, points: "x" })).toBeNull();
        // a date that has the right shape and is not a day is not "live" data
        expect(checkMap({ ...map, refreshed: "2026-99-99" })).toBeNull();
        expect(checkMap({ ...map, refreshed: "2026-02-30" })).toBeNull();
    });
});

describe("capped read", () => {
    it("reads a small body and refuses a big one", async () => {
        expect(await readCapped(new Response("hello"), 10)).toBe("hello");
        expect(await readCapped(new Response("x".repeat(11)), 10)).toBeNull();
        const declared = new Response("tiny", { headers: { "content-length": "99999" } });
        expect(await readCapped(declared, 10)).toBeNull();
    });
});

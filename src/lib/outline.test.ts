import { describe, expect, it } from "vitest";
import { dwell, pageAt, penAt, reaches, reading } from "./outline";

describe("the pen at the edge", () => {
    // one alone, two side by side, one alone
    const places = [{ top: 1000 }, { top: 2000 }, { top: 2000 }, { top: 3000 }];
    const reached = reaches(places, 4000);

    it("visits projects that share a row one after the other", () => {
        expect(reached).toEqual([1000, 2000, 2500, 3000]);
    });

    it("knows which project is being read, and how far through it", () => {
        expect(reading(900, reached, 4000)).toEqual({ here: -1, on: 0 });
        expect(reading(1000, reached, 4000)).toEqual({ here: 0, on: 0 });
        expect(reading(2250, reached, 4000)).toEqual({ here: 1, on: 0.5 });
        expect(reading(9000, reached, 4000)).toEqual({ here: 3, on: 1 });
    });

    it("never goes back up while the page goes down", () => {
        const beads = [40, 80, 120, 160];
        let last = -Infinity;
        for (let y = 0; y < 4500; y += 25) {
            const at = penAt(reading(y, reached, 4000), beads, 200);
            expect(at).toBeGreaterThanOrEqual(last);
            last = at;
        }
        expect(last).toBe(200);
    });

    it("waits at the first bead until the board starts", () => {
        expect(penAt({ here: -1, on: 0 }, [40, 80], 200)).toBe(40);
        expect(penAt({ here: -1, on: 0 }, [], 200)).toBe(0);
    });

    it("rests on a bead when it's dragged near one, and turns over half way", () => {
        const beads = [40, 80, 120];
        expect(dwell(20, beads, 120)).toBe(40);
        expect(dwell(50, beads, 120)).toBe(40);
        expect(dwell(60, beads, 120)).toBeCloseTo(60);
        expect(dwell(70, beads, 120)).toBe(80);
        expect(dwell(120, beads, 120)).toBe(120);
        for (let y = 40, last = 0; y <= 120; y++) {
            expect(dwell(y, beads, 120)).toBeGreaterThanOrEqual(last);
            last = dwell(y, beads, 120);
        }
    });

    it("takes the page to where the pen would have stood there", () => {
        const beads = [40, 80, 120, 160];
        for (let y = 1000; y <= 4000; y += 125) {
            const pen = penAt(reading(y, reached, 4000), beads, 200);
            expect(pageAt(pen, beads, reached, 4000, 200)).toBeCloseTo(y);
        }
        expect(pageAt(-50, beads, reached, 4000, 200)).toBe(1000);
        expect(pageAt(999, beads, reached, 4000, 200)).toBe(4000);
    });
});

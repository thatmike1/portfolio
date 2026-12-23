import { describe, expect, it } from "vitest";
import { crossed, inkPath, slashPoints, strikePoints, thin } from "./ink";

const box = { left: 100, top: 50, width: 200, height: 30 };

describe("a stroke", () => {
    it("is one closed outline, a dot when nobody moved, and nothing when nobody pressed", () => {
        expect(inkPath([], 6)).toBe("");
        expect(inkPath([{ x: 5, y: 5 }], 6)).toMatch(/^M.*Z$/);
        const path = inkPath(strikePoints(box), 6);
        expect(path).toMatch(/^M.*Z$/);
        expect(path).not.toContain("NaN");
    });

    it("drops points that sit on top of each other", () => {
        const slow = Array.from({ length: 100 }, (_, i) => ({ x: i * 0.2, y: 0 }));
        expect(thin(slow).length).toBeLessThan(10);
        expect(thin(slow)[0]).toEqual({ x: 0, y: 0 });
    });

    it("strikes a box from before its start to past its end, whatever the hand does", () => {
        for (const wobble of [0, 0.5, 0.999]) {
            const points = strikePoints(box, () => wobble);
            expect(points[0].x).toBeLessThan(box.left);
            expect(points.at(-1)?.x).toBeGreaterThan(box.left + box.width);
            for (const p of points) {
                expect(p.y).toBeGreaterThan(box.top);
                expect(p.y).toBeLessThan(box.top + box.height);
            }
            expect(crossed(points, box)).toBeGreaterThan(0.9);
        }
        expect(slashPoints(box)[0].x).toBeGreaterThan(slashPoints(box).at(-1)?.x ?? 0);
    });
});

describe("what a stroke crossed", () => {
    const line = (y: number, from = 90, to = 310) => Array.from({ length: 40 }, (_, i) => ({ x: from + ((to - from) * i) / 39, y }));
    it("counts the width covered inside the box", () => {
        expect(crossed(line(65), box)).toBeGreaterThan(0.95);
        expect(crossed(line(65, 90, 200), box)).toBeCloseTo(0.5, 1);
    });
    it("does not count a line drawn over or under the words", () => {
        expect(crossed(line(20), box)).toBe(0);
        expect(crossed(line(120), box)).toBe(0);
    });
    it("does not count a tap or a stroke straight down", () => {
        expect(crossed([{ x: 150, y: 60 }], box)).toBe(0);
        expect(crossed([{ x: 150, y: 40 }, { x: 151, y: 60 }, { x: 150, y: 80 }], box)).toBeLessThan(0.05);
    });
});

import { describe, expect, it } from "vitest";
import { REACH, RING, createSway, createWave, heldAt, stringPath } from "./string-wave";

describe("a string", () => {
    it("starts where it was let go, never leaves the room it has, and ends dead still", () => {
        const wave = createWave();
        wave.release(300, 30, 1000);
        expect(Math.abs(wave.at(300, 0, 1000) - 30)).toBeLessThan(6);
        for (let t = 0; t < RING; t += 0.01)
            for (const x of [0, 120, 300, 555, 990, 1000]) expect(Math.abs(wave.at(x, t, 1000))).toBeLessThanOrEqual(REACH);
        for (const x of [120, 300, 555]) {
            expect(Math.abs(wave.at(x, RING - 0.02, 1000))).toBeLessThan(0.3);
            expect(wave.at(x, RING, 1000)).toBe(0);
        }
    });

    it("bends straight to the finger from both ends", () => {
        const held = { x: 250, y: -20 };
        expect(heldAt(held, 250, 1000)).toBe(-20);
        expect(heldAt(held, 125, 1000)).toBe(-10);
        expect(heldAt(held, 1000, 1000)).toBeCloseTo(0);
    });

    it("is one straight line at rest", () => {
        expect(stringPath(800, 44, null)).toBe("M0 44H800");
        expect(stringPath(800, 44, () => 1).startsWith("M0.0 45.00L")).toBe(true);
    });

    it("lags behind a scroll, a fling no further than it can go, and settles when the page stops", () => {
        const slow = createSway();
        const fast = createSway();
        let bent = 0;
        let flung = 0;
        for (let i = 0; i < 30; i++) {
            slow.push(4, 0.5);
            fast.push(120, 0.5);
            slow.step(1 / 60);
            fast.step(1 / 60);
            bent = Math.max(bent, slow.at(200, 400));
            flung = Math.max(flung, fast.at(200, 400));
        }
        expect(bent).toBeGreaterThan(3);
        expect(flung).toBeGreaterThan(bent);
        expect(flung).toBeLessThanOrEqual(REACH);
        let steps = 0;
        while (fast.step(1 / 60) && steps < 600) steps += 1;
        expect(steps).toBeLessThan(300);
        // a dropped frame doesn't throw it
        const late = createSway();
        late.push(80, 0.3);
        late.step(0.05);
        expect(Math.abs(late.at(120, 400))).toBeLessThanOrEqual(REACH);
        expect(late.at(0, 400)).toBeCloseTo(0);
    });
});

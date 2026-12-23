import { describe, expect, it } from "vitest";
import { REACH, RING, createWave, heldAt, stringPath } from "./string-wave";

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
});

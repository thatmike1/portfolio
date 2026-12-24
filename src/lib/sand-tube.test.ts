import { describe, expect, it } from "vitest";
import { TUBE_H, TUBE_W, createTube, inTube } from "./sand-tube";

const grains = (cells: Uint8Array) => cells.filter((c) => c > 0 && c < 255).length;

describe("the u's tube of sand", () => {
    it("never spills or makes a grain, however often it is turned over", () => {
        const tube = createTube();
        const start = grains(tube.cells);
        expect(start).toBeGreaterThan(500);
        for (const gravity of [1, -1, 1, -1] as const) for (let i = 0; i < 160; i++) tube.step(gravity);
        expect(grains(tube.cells)).toBe(start);
        for (let y = 0; y < TUBE_H; y++)
            for (let x = 0; x < TUBE_W; x++) expect(tube.cells[y * TUBE_W + x] === 255).toBe(!inTube(x, y));
    });

    it("comes to rest, so nothing keeps running", () => {
        const tube = createTube();
        for (let i = 0; i < 400; i++) tube.step(-1);
        for (let i = 0; i < 600; i++) tube.step(1);
        expect(tube.step(1)).toBe(0);
    });
});

import { describe, expect, it } from "vitest";
import { GLASS, hooks, lights } from "./lights";

describe("the lights on a string", () => {
    it("hang evenly, and there are always a few", () => {
        expect(hooks(400, 100)).toEqual([50, 150, 250, 350]);
        expect(hooks(60, 100)).toHaveLength(3);
    });

    it("hang straight down from a string at rest, in turn through the colours", () => {
        const { back, glass } = lights([50, 150], 44, null, (i) => i, 1);
        expect(back).toContain("M46.0 44.0L54.0 44.0");
        expect(back).toContain("M146.0 44.0L154.0 44.0");
        expect(glass).toHaveLength(GLASS.length);
        expect(glass[0]).toContain("M47.3 50.2");
        expect(glass[1]).toContain("M147.3 50.2");
        expect(glass.slice(2).join("")).toBe("");
    });

    it("go with the string, and lean the way it slopes", () => {
        const first = (d: string) => d.match(/-?[\d.]+/g)!.slice(0, 4).map(Number);
        const [x0, y0, x1, y1] = first(lights([50], 44, (x) => x * 0.2, () => 0, 1).back);
        expect((x0 + x1) / 2).toBeCloseTo(50, 0);
        expect((y0 + y1) / 2).toBeCloseTo(54, 0);
        expect(y1).toBeGreaterThan(y0);
    });
});

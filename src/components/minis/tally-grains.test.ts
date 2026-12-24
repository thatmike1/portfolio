import { expect, it } from "vitest";
import { flight, grains, sessions } from "./tally-grains";

it("takes the same ninety-nine squares from the meter into the four session shares", () => {
    expect(grains).toHaveLength(99);
    for (const pull of [0, 1]) {
        const points = grains.map((g) => flight(g, pull));
        expect(new Set(points.map(({ x, y }) => [x, y].join())).size).toBe(99);
        if (pull) {
            const piles = sessions.map((_, i) => points.filter((p) => Math.floor(p.x / 100) === i).length);
            expect(piles).toEqual([50, 27, 20, 2]);
        }
    }
});

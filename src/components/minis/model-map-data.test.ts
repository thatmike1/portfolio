import { expect, it, vi } from "vitest";
import { POINTS } from "./model-map-data";

vi.mock("./model-map-points.json", () => ({
    default: {
        refreshed: "2026-12-17",
        version: 5,
        points: [
            ["free", "vendor", "", 10, 0, 83.6],
            ["negative", "vendor", "", 10, -1, 12],
            ["unknown", "vendor", "", 10, Infinity, 12],
            ["priced", "vendor", "", 10, 0.005, 12],
        ],
    },
}));

it("keeps only finite positive costs on the snapshot's log axis before the live map loads", () => {
    expect(POINTS).toEqual([["priced", "vendor", "", 10, 0.005, 12]]);
});

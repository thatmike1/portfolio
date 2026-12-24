import { describe, expect, it } from "vitest";
import { lightsAreUp } from "./season";

describe("the christmas lights", () => {
    it("are up from christmas eve to three kings, by the clock in czechia", () => {
        expect(lightsAreUp(new Date("2026-12-23T22:59:00Z"))).toBe(false);
        // midnight in prague is 23:00 utc
        expect(lightsAreUp(new Date("2026-12-23T23:00:00Z"))).toBe(true);
        expect(lightsAreUp(new Date("2026-12-31T12:00:00Z"))).toBe(true);
        expect(lightsAreUp(new Date("2027-01-06T12:00:00Z"))).toBe(true);
        expect(lightsAreUp(new Date("2027-01-06T23:00:00Z"))).toBe(false);
        expect(lightsAreUp(new Date("2027-06-01T12:00:00Z"))).toBe(false);
    });

    it("can be put up any day to look at", () => {
        expect(lightsAreUp(new Date("2027-06-01T12:00:00Z"), "?lights")).toBe(true);
    });
});

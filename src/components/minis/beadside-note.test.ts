import { expect, it } from "vitest";
import { slideNote } from "./beadside-note";

it("keeps a note between its stops", () => {
    expect(slideNote(-10, 160)).toEqual({ offset: 0, send: false });
    expect(slideNote(200, 160)).toEqual({ offset: 160, send: true });
});

it("takes a short swipe but lets you pull back", () => {
    expect(slideNote(60, 160).send).toBe(true);
    expect(slideNote(66, 420).send).toBe(true);
    expect(slideNote(12, 160).send).toBe(false);
});

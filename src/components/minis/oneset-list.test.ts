import { expect, it } from "vitest";
import { addItem, aim, doors, nextItem, seed } from "./oneset-list";

it("aims at the nearest door without letting a fast swipe leave the stage", () => {
    expect(aim(-2)).toEqual({ position: 0.5, door: "page" });
    expect(aim(1.95).door).toBe("chatgpt");
    expect(aim(2.1).door).toBe("terminal");
    expect(aim(6)).toEqual({ position: 3.5, door: "api" });
});

it.each(doors)("adds the same oat milk through %s and records its origin", (door) => {
    expect(addItem([], door)).toEqual([{ id: 1, name: "oat milk", door }]);
});

it("keeps the newest three entries on one receipt and deals another grocery", () => {
    const list = doors.reduce(addItem, []);
    expect(list.map(({ door }) => door)).toEqual(["api", "terminal", "chatgpt"]);
    expect(nextItem(list[0].id)).toBe("oat milk");
});

it("starts the toy with two other doors on the receipt and oat milk ready", () => {
    const list = addItem(seed, "terminal");
    expect(list.map(({ name, door }) => [name, door])).toEqual([
        ["oat milk", "terminal"],
        ["pears", "page"],
        ["coffee", "chatgpt"],
    ]);
});

import { expect, it } from "vitest";
import { signal, tune } from "./dial-signal";
import { FACTS } from "../../lib/facts";

it("keeps the in-between positions but stops at either end", () => {
    expect(tune(4, -60, 60)).toBe(0);
    expect(tune(4, 25, 60)).toBe(6.5);
    expect(tune(58, 60, 60)).toBe(59);
    expect(tune(0, 100, 1)).toBe(0);
});

it("gives every lane a different trace, with static only between stations", () => {
    const lines = FACTS.radio.lanes.map(({ lane }) => signal(lane, 4, 0).line);
    expect(new Set(lines).size).toBe(lines.length);
    expect(signal("drift", 4.5, 0).staticDots).toBeTruthy();
    expect(signal("loud", 4, 0).staticDots).toBe("");
});

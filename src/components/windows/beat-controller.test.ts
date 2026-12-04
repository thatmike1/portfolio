import { describe, expect, it, vi } from "vitest";
import { BeatController, stopWhenAway } from "./beat-controller";
import type { BeatState } from "./beat-controller";

/** a load the test resolves or rejects by hand */
function deferred<T>() {
    let resolve!: (v: T) => void;
    let reject!: (e: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

function rig() {
    const loads: Array<ReturnType<typeof deferred<string>>> = [];
    const started: string[] = [];
    const halted: string[] = [];
    const states: BeatState["kind"][] = [];
    let n = 0;
    const beat = new BeatController<string, string>({
        load: () => {
            const d = deferred<string>();
            loads.push(d);
            return d.promise;
        },
        start: (buffer) => {
            const voice = `${buffer}#${++n}`;
            started.push(voice);
            return voice;
        },
        halt: (voice) => halted.push(voice),
        onChange: (s) => states.push(s.kind),
    });
    return { beat, loads, started, halted, states };
}

describe("beat controller", () => {
    it("starts idle and fetches nothing, plays nothing on its own", async () => {
        const { beat, loads, started } = rig();
        await flush();
        expect(beat.state.kind).toBe("idle");
        expect(loads).toHaveLength(0);
        expect(started).toHaveLength(0);
    });

    it("loads on the first press, then plays", async () => {
        const { beat, loads, started, states } = rig();
        beat.play();
        expect(beat.state.kind).toBe("loading");
        expect(loads).toHaveLength(1);
        expect(started).toHaveLength(0);
        loads[0].resolve("loop");
        await flush();
        expect(beat.state.kind).toBe("playing");
        expect(started).toEqual(["loop#1"]);
        expect(states).toEqual(["loading", "playing"]);
    });

    it("stop silences the voice at once", async () => {
        const { beat, loads, halted } = rig();
        beat.play();
        loads[0].resolve("loop");
        await flush();
        beat.stop();
        expect(halted).toEqual(["loop#1"]);
        expect(beat.state).toEqual({ kind: "stopped", reason: "press" });
        expect(beat.voice).toBeNull();
    });

    it("a second press while loading does not load twice", async () => {
        const { beat, loads } = rig();
        beat.play();
        beat.play();
        expect(loads).toHaveLength(1);
    });

    it("plays again from the kept loop without fetching it again", async () => {
        const { beat, loads, started } = rig();
        beat.play();
        loads[0].resolve("loop");
        await flush();
        beat.stop();
        beat.play();
        expect(loads).toHaveLength(1);
        expect(beat.state.kind).toBe("playing");
        expect(started).toEqual(["loop#1", "loop#2"]);
    });

    it("a failed load says so and a later press tries again", async () => {
        const { beat, loads, started } = rig();
        beat.play();
        loads[0].reject(new Error("offline"));
        await flush();
        expect(beat.state.kind).toBe("failed");
        expect(started).toHaveLength(0);
        beat.play();
        expect(loads).toHaveLength(2);
        loads[1].resolve("loop");
        await flush();
        expect(beat.state.kind).toBe("playing");
    });

    it("stop during loading wins: the load lands silently", async () => {
        const { beat, loads, started } = rig();
        beat.play();
        beat.stop();
        expect(beat.state).toEqual({ kind: "stopped", reason: "press" });
        loads[0].resolve("loop");
        await flush();
        expect(beat.state.kind).toBe("stopped");
        expect(started).toHaveLength(0);
        // and the next press uses what arrived instead of fetching again
        beat.play();
        expect(loads).toHaveLength(1);
        expect(started).toEqual(["loop#1"]);
    });

    it("a failure that answers after a stop stays a stop", async () => {
        const { beat, loads } = rig();
        beat.play();
        beat.stop("offscreen");
        loads[0].reject(new Error("late"));
        await flush();
        expect(beat.state).toEqual({ kind: "stopped", reason: "offscreen" });
    });

    it("stop then play then stop again during a slow first load never starts the stale one", async () => {
        const { beat, loads, started } = rig();
        beat.play();
        beat.stop();
        beat.play(); // a second load, the first is now stale
        expect(loads).toHaveLength(2);
        beat.stop();
        loads[0].resolve("first");
        loads[1].resolve("second");
        await flush();
        expect(started).toHaveLength(0);
        expect(beat.state.kind).toBe("stopped");
    });

    it("toggle is play when quiet and stop when sounding or loading", async () => {
        const { beat, loads, halted } = rig();
        beat.toggle();
        expect(beat.state.kind).toBe("loading");
        beat.toggle();
        expect(beat.state.kind).toBe("stopped");
        beat.toggle();
        loads[1]?.resolve("loop");
        loads[0].resolve("loop");
        await flush();
        expect(beat.state.kind).toBe("playing");
        beat.toggle();
        expect(beat.state.kind).toBe("stopped");
        expect(halted).toHaveLength(1);
    });

    it("a start that throws is a failure, not a stuck play", async () => {
        const beat = new BeatController<string, string>({
            load: () => Promise.resolve("loop"),
            start: () => {
                throw new Error("audio device gone");
            },
            halt: () => {},
        });
        beat.play();
        await flush();
        expect(beat.state.kind).toBe("failed");
    });

    it("stop on a quiet window changes nothing", () => {
        const { beat, states } = rig();
        beat.stop("hidden");
        expect(beat.state.kind).toBe("idle");
        expect(states).toEqual([]);
    });
});

describe("stop when away", () => {
    function fakeDoc() {
        const listeners = new Set<() => void>();
        return {
            hidden: false,
            addEventListener: (_: string, fn: () => void) => listeners.add(fn),
            removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
            fire() {
                for (const fn of listeners) fn();
            },
            listeners,
        };
    }

    it("a hidden tab stops the beat", async () => {
        const { beat, loads, halted } = rig();
        const doc = fakeDoc();
        stopWhenAway({} as Element, (r) => beat.stop(r), { doc: doc as never });
        beat.play();
        loads[0].resolve("loop");
        await flush();
        doc.hidden = true;
        doc.fire();
        expect(beat.state).toEqual({ kind: "stopped", reason: "hidden" });
        expect(halted).toEqual(["loop#1"]);
    });

    it("coming back to the tab does not start it again", async () => {
        const { beat, loads, started } = rig();
        const doc = fakeDoc();
        stopWhenAway({} as Element, (r) => beat.stop(r), { doc: doc as never });
        beat.play();
        loads[0].resolve("loop");
        await flush();
        doc.hidden = true;
        doc.fire();
        doc.hidden = false;
        doc.fire();
        expect(beat.state.kind).toBe("stopped");
        expect(started).toHaveLength(1);
    });

    it("scrolling the window away stops it, scrolling back does not restart it", async () => {
        const { beat, loads } = rig();
        let report: (visible: boolean) => void = () => {};
        const unobserve = vi.fn();
        stopWhenAway({} as Element, (r) => beat.stop(r), {
            doc: fakeDoc() as never,
            observe: (_, fn) => {
                report = fn;
                return unobserve;
            },
        });
        beat.play();
        loads[0].resolve("loop");
        await flush();
        report(false);
        expect(beat.state).toEqual({ kind: "stopped", reason: "offscreen" });
        report(true);
        expect(beat.state.kind).toBe("stopped");
    });

    it("a hidden tab during loading stops the load from ever sounding", async () => {
        const { beat, loads, started } = rig();
        const doc = fakeDoc();
        stopWhenAway({} as Element, (r) => beat.stop(r), { doc: doc as never });
        beat.play();
        doc.hidden = true;
        doc.fire();
        loads[0].resolve("loop");
        await flush();
        expect(started).toHaveLength(0);
        expect(beat.state).toEqual({ kind: "stopped", reason: "hidden" });
    });

    it("unbinding removes every listener", () => {
        const doc = fakeDoc();
        const unobserve = vi.fn();
        const off = stopWhenAway({} as Element, () => {}, { doc: doc as never, observe: () => unobserve });
        expect(doc.listeners.size).toBe(1);
        off();
        expect(doc.listeners.size).toBe(0);
        expect(unobserve).toHaveBeenCalled();
    });
});

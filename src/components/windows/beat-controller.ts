/**
 * the beat window's play and stop, with the sound itself handed in. sound that
 * misbehaves is the worst bug this page can have, so the rules live here, small and
 * tested, and the component only wires them to buttons and the audio graph:
 *
 * - nothing happens until play is pressed: constructing this loads and plays nothing
 * - the loop is fetched once, on the first press, and kept for the next
 * - stop stops at once, from any state, and a load still in flight when stop comes
 *   lands silently: it is kept for later, never started
 * - leaving the tab or scrolling the window away is a stop like any other
 */

export type StopReason = "press" | "hidden" | "offscreen";

export type BeatState =
    | { kind: "idle" }
    | { kind: "loading" }
    | { kind: "playing" }
    | { kind: "stopped"; reason: StopReason }
    | { kind: "failed" };

export type BeatDeps<Buffer, Voice> = {
    /** fetch and decode the loop; called at most once per successful load */
    load: () => Promise<Buffer>;
    /** start the loop sounding now and hand back what stops it */
    start: (buffer: Buffer) => Voice;
    /** silence a voice at once */
    halt: (voice: Voice) => void;
    onChange?: (state: BeatState) => void;
};

export class BeatController<Buffer, Voice> {
    private current: BeatState = { kind: "idle" };
    private buffer: Buffer | null = null;
    private sounding: Voice | null = null;
    /** bumped by every stop, so a load that answers after it knows it is stale */
    private generation = 0;
    private readonly deps: BeatDeps<Buffer, Voice>;

    constructor(deps: BeatDeps<Buffer, Voice>) {
        this.deps = deps;
    }

    get state(): BeatState {
        return this.current;
    }

    /** the voice that is sounding, if one is */
    get voice(): Voice | null {
        return this.sounding;
    }

    get playing(): boolean {
        return this.current.kind === "playing";
    }

    play(): void {
        if (this.current.kind === "playing" || this.current.kind === "loading") return;
        if (this.buffer !== null) {
            this.begin(this.buffer);
            return;
        }
        const generation = ++this.generation;
        this.set({ kind: "loading" });
        let pending: Promise<Buffer>;
        try {
            pending = this.deps.load();
        } catch {
            this.set({ kind: "failed" });
            return;
        }
        pending.then(
            (buffer) => {
                this.buffer = buffer;
                if (generation !== this.generation || this.current.kind !== "loading") return;
                this.begin(buffer);
            },
            () => {
                if (generation !== this.generation || this.current.kind !== "loading") return;
                this.set({ kind: "failed" });
            },
        );
    }

    stop(reason: StopReason = "press"): void {
        this.generation++;
        const voice = this.sounding;
        this.sounding = null;
        if (voice !== null) this.deps.halt(voice);
        if (this.current.kind === "playing" || this.current.kind === "loading") {
            this.set({ kind: "stopped", reason });
        }
    }

    /** the one button: play when quiet, stop when sounding or on its way */
    toggle(): void {
        if (this.current.kind === "playing" || this.current.kind === "loading") this.stop("press");
        else this.play();
    }

    private begin(buffer: Buffer): void {
        try {
            this.sounding = this.deps.start(buffer);
        } catch {
            this.sounding = null;
            this.set({ kind: "failed" });
            return;
        }
        this.set({ kind: "playing" });
    }

    private set(state: BeatState): void {
        this.current = state;
        this.deps.onChange?.(state);
    }
}

/** the bits of the page the away-watch listens to, so a test can hand in fakes */
export type AwayHooks = {
    doc: Pick<Document, "addEventListener" | "removeEventListener"> & { hidden: boolean };
    observe?: (target: Element, onChange: (visible: boolean) => void) => () => void;
};

/**
 * stop when the tab is hidden or the window scrolls off the screen. returns the
 * unbinding function. it only ever stops: coming back never starts the sound again
 */
export function stopWhenAway(
    target: Element,
    stop: (reason: StopReason) => void,
    hooks: AwayHooks,
): () => void {
    const onVisibility = () => {
        if (hooks.doc.hidden) stop("hidden");
    };
    hooks.doc.addEventListener("visibilitychange", onVisibility);
    const unobserve = hooks.observe?.(target, (visible) => {
        if (!visible) stop("offscreen");
    });
    return () => {
        hooks.doc.removeEventListener("visibilitychange", onVisibility);
        unobserve?.();
    };
}

/** the browser's own intersection observer, as the away-watch wants it */
export function observeVisible(target: Element, onChange: (visible: boolean) => void): () => void {
    if (typeof IntersectionObserver === "undefined") return () => {};
    const io = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), { threshold: 0 });
    io.observe(target);
    return () => io.disconnect();
}

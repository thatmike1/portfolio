/*
 * the margin line. on paper a margin is a red rule; here it is a string. it hangs
 * still, it buzzes when an agent needs me, and
 * a visitor can pluck it. it runs down the page beside the sheet on a wide screen and
 * across it on a phone. nothing is drawn unless it is ringing or being pulled
 */

const MODES = 6;
const PARTS = 44;

export type MarginString = {
    /** set it ringing: how far it was pulled in px, and where along it, 0 to 1 */
    pluck(pull: number, where?: number): void;
    stop(): void;
};

export function createString(svg: SVGSVGElement, still: boolean): MarginString {
    const line = svg.querySelector<SVGPathElement>("[data-line]");
    const field = svg.querySelector<SVGPathElement>("[data-field]");
    if (!line || !field) throw new Error("red pen: the margin string has no line");
    const amp = new Float64Array(MODES + 1);
    let struck = 0;
    let loudest = 0;
    let pull: { along: number; off: number } | null = null;
    let frame = 0;
    let length = 0;
    let depth = 0;
    let down = true;

    const offset = (s: number, seconds: number) => {
        if (pull) return s < pull.along ? (pull.off * s) / pull.along : (pull.off * (length - s)) / (length - pull.along);
        let y = 0;
        for (let n = 1; n <= MODES; n++)
            y += amp[n] * Math.exp(-seconds * (2.4 + n * 0.8)) * Math.cos(seconds * 34 * n) * Math.sin((n * Math.PI * s) / length);
        return y;
    };
    function draw(now: number) {
        frame = 0;
        const seconds = (now - struck) / 1000;
        const ringing = loudest * Math.exp(-seconds * 3.2) > 0.25;
        let d = "";
        for (let i = 0; i <= PARTS; i++) {
            const s = (length * i) / PARTS;
            const off = depth / 2 + (pull || ringing ? offset(s, seconds) : 0);
            d += `${i ? "L" : "M"}${(down ? off : s).toFixed(1)} ${(down ? s : off).toFixed(1)}`;
        }
        line?.setAttribute("d", d);
        field?.setAttribute("d", down ? `${d}L${depth} ${length}L${depth} 0Z` : `${d}L${length} ${depth}L0 ${depth}Z`);
        if (ringing && !pull) next();
    }
    const next = () => {
        frame ||= requestAnimationFrame(draw);
    };
    function measure() {
        const { width, height } = svg.getBoundingClientRect();
        down = height > width;
        length = Math.max(1, down ? height : width);
        depth = down ? width : height;
        draw(performance.now());
    }
    function ring(off: number, where: number) {
        if (still) return next();
        const p = Math.min(0.9, Math.max(0.1, where));
        for (let n = 1; n <= MODES; n++)
            amp[n] = ((2 * off) / (n * n * Math.PI * Math.PI * p * (1 - p))) * Math.sin(n * Math.PI * p);
        loudest = Math.abs(off);
        struck = performance.now();
        next();
    }

    const along = (e: PointerEvent) => {
        const box = svg.getBoundingClientRect();
        const s = down ? e.clientY - box.top : e.clientX - box.left;
        const off = (down ? e.clientX - box.left : e.clientY - box.top) - depth / 2;
        const most = depth / 2 - 4;
        return { along: Math.min(length - 12, Math.max(12, s)), off: Math.min(most, Math.max(-most, off)) };
    };
    const onDown = (e: PointerEvent) => {
        if (still || e.button !== 0) return;
        // a finger is scrolling as often as not, so on touch the string only gets a tap
        if (e.pointerType === "touch") return ring(14, along(e).along / length);
        e.preventDefault();
        svg.setPointerCapture(e.pointerId);
        pull = along(e);
        next();
    };
    const onMove = (e: PointerEvent) => {
        if (!pull) return;
        pull = along(e);
        next();
    };
    const onUp = () => {
        if (!pull) return;
        const { along: s, off } = pull;
        pull = null;
        ring(Math.abs(off) < 6 ? 14 : off, s / length);
    };
    svg.addEventListener("pointerdown", onDown);
    svg.addEventListener("pointermove", onMove);
    svg.addEventListener("pointerup", onUp);
    svg.addEventListener("pointercancel", onUp);
    const ro = "ResizeObserver" in window ? new ResizeObserver(measure) : null;
    ro?.observe(svg);
    measure();

    return {
        pluck: (off, where = 0.36) => ring(off, where),
        stop() {
            cancelAnimationFrame(frame);
            ro?.disconnect();
            svg.removeEventListener("pointerdown", onDown);
            svg.removeEventListener("pointermove", onMove);
            svg.removeEventListener("pointerup", onUp);
            svg.removeEventListener("pointercancel", onUp);
            line.removeAttribute("d");
            field.removeAttribute("d");
        },
    };
}

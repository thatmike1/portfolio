import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { day } from "../../lib/facts";
import { checkMap } from "../windows/relay";
import type { MapData } from "../windows/relay";
import { POINTS, SNAPSHOT_REFRESHED, VENDOR_COLOR, VERSION } from "./model-map-data";
import "./model-map-mini.css";

/**
 * the frontier chart from the model map, small: every current model at every
 * reasoning effort, intelligence against what one benchmark task costs. pointing at a
 * dot lights up the same model's other efforts, which is the whole argument of the
 * map in one gesture: the effort dial moves the cost more than the model choice does.
 *
 * the map refreshes itself daily, so the points baked into the site are always a
 * little behind. when the toy mounts (about a screen before it scrolls in) it asks
 * the portfolio's own relay, /api/model-map, for today's points and redraws with
 * them. until that answers, and whenever it cannot, it draws the baked snapshot and
 * says so. the chart's box depends on its width alone, so live points land without
 * moving anything.
 */

type Point = {
    key: string;
    model: string;
    vendor: string;
    effort: string;
    intel: number;
    cost: number;
    tokens: number;
};

type Source = { live: boolean; refreshed: string; version: number };

const EFFORT_ORDER = ["off", "low", "medium", "high", "xhigh", "max"];

const SNAPSHOT: MapData = { refreshed: SNAPSHOT_REFRESHED, version: VERSION, points: POINTS };

/** everything the chart derives from one set of points */
function chartOf(points: MapData["points"]) {
    // two rows can share a short name and effort (the snapshot has two "qwen3.8 max"
    // without a dial), so a repeat gets a counter to keep every dot's key its own
    const seen = new Map<string, number>();
    const data: Point[] = points.map(([model, vendor, effort, intel, cost, tokens]) => ({
        key: (() => {
            const base = `${model}·${effort}`;
            const n = (seen.get(base) ?? 0) + 1;
            seen.set(base, n);
            return n > 1 ? `${base}#${n}` : base;
        })(),
        model,
        vendor,
        effort,
        intel,
        cost,
        tokens,
    }));
    const byCost = data.slice().sort((a, b) => a.cost - b.cost);
    // the best score reachable at or below each cost: nothing in the set beats these on both axes
    const frontier: Point[] = [];
    let best = -Infinity;
    for (const p of byCost) {
        if (p.intel > best) {
            best = p.intel;
            frontier.push(p);
        }
    }
    // the axes follow the data: between the snapshot and the first live read the map
    // moved past a $10 task and a score of 60, and a fixed frame clipped both
    const costs = data.map((p) => Math.log10(p.cost));
    const intel = data.map((p) => p.intel);
    const xLo = Math.min(...costs) - 0.18;
    const xHi = Math.max(...costs) + 0.18;
    const yLo = Math.max(0, Math.floor((Math.min(...intel) - 2) / 10) * 10);
    const yHi = Math.ceil((Math.max(...intel) + 2) / 10) * 10;
    const xTicks: number[] = [];
    for (let e = Math.ceil(xLo); e <= Math.floor(xHi); e++) xTicks.push(10 ** e);
    const yTicks: number[] = [];
    for (let t = yLo; t <= yHi; t += 10) yTicks.push(t);
    return {
        data,
        byCost,
        frontier,
        onFrontier: new Set(frontier.map((p) => p.key)),
        vendors: [...new Set(data.map((p) => p.vendor))],
        xLo,
        xHi,
        yLo,
        yHi,
        xTicks,
        yTicks,
    };
}

/** the dot that starts lit, or stays lit when new points arrive */
const pickActive = (data: Point[], keep?: string) =>
    data.find((p) => p.key === keep) ??
    data.find((p) => p.model === "Claude Opus 5.5" && p.effort === "high") ??
    data.find((p) => p.vendor === "Anthropic") ??
    data[0];

const shortName = (model: string) => model.replace(/^Claude /, "");
const money = (v: number) => (v < 0.1 ? `$${v.toFixed(3)}` : `$${v.toFixed(2)}`);
const named = (p: Point) => `${shortName(p.model)}${p.effort ? ` ${p.effort}` : ""}`;
const tickLabel = (t: number) => `$${t < 1 ? +t.toFixed(4) : t.toLocaleString("en")}`;

const PAD = { l: 34, r: 14, t: 14, b: 26 };

export default function ModelMapMini() {
    const box = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState({ w: 560, h: 340 });
    const [map, setMap] = useState<MapData>(SNAPSHOT);
    const [source, setSource] = useState<Source>({
        live: false,
        refreshed: SNAPSHOT.refreshed,
        version: SNAPSHOT.version,
    });
    const chart = useMemo(() => chartOf(map.points), [map]);
    const { data, byCost, frontier, onFrontier, vendors, xLo, xHi, yLo, yHi, xTicks, yTicks } = chart;
    const [activeKey, setActiveKey] = useState<string | undefined>(undefined);
    const active = pickActive(data, activeKey);
    const setActive = (p: Point) => setActiveKey(p.key);

    // today's points from the portfolio's relay; the snapshot stays up until they
    // answer, and for good if they never do
    useEffect(() => {
        const abort = new AbortController();
        fetch("/api/model-map", { signal: abort.signal })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                const live = checkMap(json);
                if (!live || abort.signal.aborted) return;
                setMap(live);
                setSource({ live: true, refreshed: live.refreshed, version: live.version });
            })
            .catch(() => {
                // offline or refused: the snapshot is the answer
            });
        return () => abort.abort();
    }, []);

    useEffect(() => {
        const node = box.current;
        if (!node) return;
        const measure = () => {
            const w = node.clientWidth;
            setSize({ w, h: Math.round(Math.max(240, Math.min(420, w * 0.62))) });
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    const { w, h } = size;
    const X = (cost: number) => PAD.l + ((Math.log10(cost) - xLo) / (xHi - xLo)) * (w - PAD.l - PAD.r);
    const Y = (intel: number) => PAD.t + (1 - (intel - yLo) / (yHi - yLo)) * (h - PAD.t - PAD.b);

    const frontierPath = frontier
        .map((p, i) => {
            const px = X(p.cost).toFixed(1);
            const py = Y(p.intel).toFixed(1);
            return i ? `H${px}V${py}` : `M${px},${py}`;
        })
        .join("");

    const ladder = data
        .filter((q) => q.model === active.model)
        .sort((a, b) => EFFORT_ORDER.indexOf(a.effort) - EFFORT_ORDER.indexOf(b.effort));
    const lo = ladder[0];
    const hi = ladder[ladder.length - 1];
    const ladderPath = ladder
        .map((p, i) => `${i ? "L" : "M"}${X(p.cost).toFixed(1)},${Y(p.intel).toFixed(1)}`)
        .join("");

    // label the ends of the effort ladder and the lit dot, and nudge a label down a line
    // when it would sit on top of the one before it
    const labelled: { p: Point; x: number; y: number; right: boolean }[] = [];
    for (const p of ladder) {
        if (p !== lo && p !== hi && p.key !== active.key) continue;
        const right = X(p.cost) < w - 80;
        const x = X(p.cost) + (right ? 11 : -11);
        let y = Y(p.intel) + 3.5;
        for (const other of labelled) {
            if (Math.abs(other.x - x) < 70 && Math.abs(other.y - y) < 12) y = other.y + 13;
        }
        labelled.push({ p, x, y, right });
    }

    const pickNearest = (event: PointerEvent<HTMLDivElement>) => {
        const rect = box.current?.getBoundingClientRect();
        if (!rect) return;
        const px = event.clientX - rect.left;
        const py = event.clientY - rect.top;
        let best: Point | null = null;
        let bestD = event.pointerType === "touch" ? 44 ** 2 : 30 ** 2;
        for (const p of data) {
            const d = (X(p.cost) - px) ** 2 + (Y(p.intel) - py) ** 2;
            if (d < bestD) {
                bestD = d;
                best = p;
            }
        }
        if (best && best.key !== active.key) setActive(best);
    };

    const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
        let next: Point | undefined;
        const i = byCost.findIndex((p) => p.key === active.key);
        const j = ladder.findIndex((p) => p.key === active.key);
        if (event.key === "ArrowRight") next = byCost[Math.min(byCost.length - 1, i + 1)];
        if (event.key === "ArrowLeft") next = byCost[Math.max(0, i - 1)];
        if (event.key === "ArrowUp") next = ladder[Math.min(ladder.length - 1, j + 1)];
        if (event.key === "ArrowDown") next = ladder[Math.max(0, j - 1)];
        if (event.key === "Home") next = byCost[0];
        if (event.key === "End") next = byCost[byCost.length - 1];
        if (!next) return;
        event.preventDefault();
        setActive(next);
    };

    const beatenBy = onFrontier.has(active.key)
        ? null
        : data
              .filter((p) => p.cost <= active.cost && p.intel > active.intel)
              .sort((a, b) => b.intel - a.intel || a.cost - b.cost)[0];

    return (
        <div className="mm-mini">
            <div className="mm-readout" aria-live="polite">
                <p className="mm-name">
                    <span className="mm-dot" style={{ background: VENDOR_COLOR[active.vendor] ?? "#999" }} />
                    {shortName(active.model)}
                    {active.effort ? <span className="mm-effort">{active.effort}</span> : null}
                </p>
                <p className="mm-figures">
                    <strong>{active.intel.toFixed(1)}</strong> intel for{" "}
                    <strong>{money(active.cost)}</strong> a benchmark task ·{" "}
                    {active.tokens.toFixed(0)}k output tokens
                </p>
                <p className="mm-verdict">
                    {ladder.length > 1 ? (
                        <>
                            the same model from {lo.effort} to {hi.effort}: {money(lo.cost)} →{" "}
                            {money(hi.cost)} a task.{" "}
                        </>
                    ) : null}
                    {beatenBy ? (
                        <>
                            off the frontier: {named(beatenBy)} scores {beatenBy.intel.toFixed(1)} for{" "}
                            {money(beatenBy.cost)}.
                        </>
                    ) : (
                        <>on the frontier: nothing cheaper scores higher.</>
                    )}
                </p>
            </div>

            <div
                className="mm-chart"
                ref={box}
                style={{ height: h }}
                tabIndex={0}
                role="application"
                aria-roledescription="chart"
                aria-label="intelligence against cost per task. arrow keys walk the points: left and right by cost, up and down through the same model's efforts"
                onPointerMove={pickNearest}
                onPointerDown={pickNearest}
                onKeyDown={onKey}
            >
                <svg width={w} height={h} aria-hidden="true">
                    <g className="mm-grid">
                        {xTicks.map((t) => (
                            <line key={t} x1={X(t)} x2={X(t)} y1={PAD.t} y2={h - PAD.b} />
                        ))}
                        {yTicks.map((t) => (
                            <line key={t} x1={PAD.l} x2={w - PAD.r} y1={Y(t)} y2={Y(t)} />
                        ))}
                    </g>
                    <g className="mm-axis">
                        {xTicks.map((t) => (
                            <text key={t} x={X(t)} y={h - PAD.b + 16} textAnchor="middle">
                                {tickLabel(t)}
                            </text>
                        ))}
                        {yTicks.map((t) => (
                            <text key={t} x={PAD.l - 8} y={Y(t) + 3.5} textAnchor="end">
                                {t}
                            </text>
                        ))}
                    </g>
                    <path className="mm-frontier" d={frontierPath} />
                    <g>
                        {data.map((p) => (
                            <circle
                                key={p.key}
                                className={`mm-pt${p.model === active.model ? " is-kin" : ""}`}
                                cx={X(p.cost)}
                                cy={Y(p.intel)}
                                r={p.model === active.model ? 5 : 4}
                                fill={VENDOR_COLOR[p.vendor] ?? "#999"}
                            />
                        ))}
                    </g>
                    {ladder.length > 1 ? (
                        <path className="mm-ladder" d={ladderPath} stroke={VENDOR_COLOR[active.vendor] ?? "#999"} />
                    ) : null}
                    {labelled.map(({ p, x, y, right }) => (
                        <text
                            key={p.key}
                            className={`mm-ladder-label${p.key === active.key ? " is-active" : ""}`}
                            x={x}
                            y={y}
                            textAnchor={right ? "start" : "end"}
                        >
                            {p.effort || shortName(p.model)}
                        </text>
                    ))}
                    {/* positioned by transform rather than cx/cy so css can glide it between dots */}
                    <circle
                        className="mm-active"
                        cx={0}
                        cy={0}
                        r={8.5}
                        style={{ transform: `translate(${X(active.cost).toFixed(1)}px, ${Y(active.intel).toFixed(1)}px)` }}
                    />
                </svg>
            </div>
            <div className="mm-foot">
                <p className="mm-legend" aria-hidden="true">
                    {vendors.map((v) => (
                        <span key={v}>
                            <i style={{ background: VENDOR_COLOR[v] ?? "#999" }} />
                            {v}
                        </span>
                    ))}
                </p>
                <p className="mm-source">
                    <span className="mm-live" data-live={source.live}>
                        {source.live ? `live, refreshed ${day(source.refreshed)}` : `snapshot of ${day(source.refreshed)}`}
                    </span>{" "}
                    · x: $ per benchmark task, log · y: intelligence index v{source.version} · dashed: the frontier ·{" "}
                    {data.length} current operating points
                </p>
            </div>
        </div>
    );
}

/**
 * what the portfolio's two relays pass on, and the checks that decide it. the
 * server routes under src/routes/api run these on what the upstream sends, and the
 * windows run them again on what the route sends, so a window only ever draws data
 * of this shape. nothing here fetches: it is plain parsing, tested on its own.
 */

/* ------------------------------------------------------------------ dial */

export type DialLane = { id: string; name: string; note: string };

export type DialStation = {
    name: string;
    lane: string;
    /** who runs the stream: somafm, nightride fm, radio record */
    source: string;
    /** listeners right now, where the source tells */
    listeners: number | null;
    /** what the station says it is playing, where it says */
    now: { artist: string; title: string } | null;
    blurb: string;
};

export type DialData = {
    /** when the relay read the dial, an iso timestamp */
    readAt: string;
    lanes: DialLane[];
    stations: DialStation[];
};

/** the upstreams, fixed: the relays never fetch a url they were handed */
export const DIAL_SOURCE = "https://diskzokej.thatmike1.dev/api/radio";
export const MAP_SOURCE = "https://models.thatmike1.dev/";

/** the most an upstream body may weigh before the relay refuses it */
export const DIAL_MAX_BYTES = 256 * 1024;
export const MAP_MAX_BYTES = 3 * 1024 * 1024;

const isObj = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

/** a trimmed string no longer than max, or null when it is not a usable string */
const text = (v: unknown, max: number): string | null => {
    if (typeof v !== "string") return null;
    const t = v.replace(/\s+/g, " ").trim();
    if (!t) return null;
    return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/**
 * the dial as diskzokej's /api/radio tells it, cut down to what the window draws:
 * no stream urls, no images, nothing the window would fetch from a third party
 */
export function parseDial(raw: unknown, readAt: string): DialData | null {
    if (!isObj(raw) || !Array.isArray(raw.lanes) || !Array.isArray(raw.stations)) return null;
    if (raw.lanes.length > 24 || raw.stations.length > 400) return null;
    const lanes: DialLane[] = [];
    for (const lane of raw.lanes) {
        if (!isObj(lane)) continue;
        const id = text(lane.id, 40);
        const name = text(lane.name, 40);
        if (!id || !name || lanes.some((l) => l.id === id)) continue;
        lanes.push({ id, name, note: text(lane.note, 80) ?? "" });
    }
    const known = new Set(lanes.map((l) => l.id));
    const stations: DialStation[] = [];
    for (const s of raw.stations) {
        if (!isObj(s)) continue;
        const name = text(s.name, 60);
        const lane = text(s.lane, 40);
        if (!name || !lane || !known.has(lane)) continue;
        const listeners =
            typeof s.listeners === "number" && Number.isFinite(s.listeners) && s.listeners >= 0
                ? Math.round(s.listeners)
                : null;
        let now: DialStation["now"] = null;
        if (isObj(s.now)) {
            const artist = text(s.now.artist, 90);
            const title = text(s.now.title, 110);
            if (artist && title) now = { artist, title };
        }
        stations.push({
            name,
            lane,
            source: text(s.source, 40) ?? "",
            listeners,
            now,
            blurb: text(s.blurb, 140) ?? "",
        });
    }
    // a lane with nothing on it is not on the dial
    const used = lanes.filter((l) => stations.some((s) => s.lane === l.id));
    if (!used.length || !stations.length) return null;
    return { readAt, lanes: used, stations };
}

/* ------------------------------------------------------------ model map */

/** [model, vendor, effort, intel index, $ per task, thousand output tokens per task] */
export type MapPoint = [string, string, string, number, number, number];

export type MapData = {
    /** the day the map last refreshed its own data, yyyy-mm-dd */
    refreshed: string;
    /** which artificial analysis index version the scores come from */
    version: number;
    points: MapPoint[];
};

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * the current-tier operating points out of the map's page, the way
 * scripts/board-facts.mjs reads them: the page carries its data as `const P = {...};`
 */
export function parseMapPage(html: string): MapData | null {
    const start = html.indexOf("const P = ");
    if (start === -1) return null;
    const end = html.indexOf(";\n", start);
    if (end === -1) return null;
    let P: unknown;
    try {
        P = JSON.parse(html.slice(start + "const P = ".length, end));
    } catch {
        return null;
    }
    if (!isObj(P) || !Array.isArray(P.rows)) return null;
    const points: MapPoint[] = [];
    for (const r of P.rows) {
        if (!isObj(r) || r.tier !== "current" || !finite(r.cost) || !finite(r.ii) || !finite(r.tokens)) continue;
        const name = text(r.name, 120);
        const vendor = text(r.creator, 40);
        if (!name || !vendor) continue;
        const effort = r.effort === "none" ? "off" : typeof r.effort === "string" ? r.effort : "";
        points.push([
            name.split(" (")[0].trim(),
            vendor,
            text(effort, 12) ?? "",
            r.ii,
            r.cost,
            Math.round(r.tokens / 100) / 10,
        ]);
    }
    return checkMap({ refreshed: P.generated, version: P.version, points });
}

/** a real calendar day written yyyy-mm-dd: the 99th of the 99th month is not one */
export function isDay(s: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** the shape check the window runs on what the relay sends back */
export function checkMap(raw: unknown): MapData | null {
    if (!isObj(raw) || !Array.isArray(raw.points)) return null;
    const refreshed = typeof raw.refreshed === "string" && isDay(raw.refreshed.slice(0, 10)) ? raw.refreshed.slice(0, 10) : null;
    const version = finite(raw.version) ? raw.version : null;
    if (!refreshed || version === null) return null;
    const points: MapPoint[] = [];
    for (const p of raw.points.slice(0, 400)) {
        if (!Array.isArray(p) || p.length !== 6) continue;
        const [model, vendor, effort, intel, cost, tokens] = p;
        if (typeof model !== "string" || typeof vendor !== "string" || typeof effort !== "string") continue;
        if (!finite(intel) || !finite(cost) || !finite(tokens) || cost <= 0 || intel < 0 || intel > 100) continue;
        points.push([model.slice(0, 80), vendor.slice(0, 40), effort.slice(0, 12), intel, cost, tokens]);
    }
    // a handful of points is not the map; the snapshot says more than that
    if (points.length < 8) return null;
    points.sort((a, b) => a[4] - b[4]);
    return { refreshed, version, points };
}

/** the dial's own check on what the relay sends back */
export function checkDial(raw: unknown): DialData | null {
    if (!isObj(raw) || typeof raw.readAt !== "string" || Number.isNaN(Date.parse(raw.readAt))) return null;
    return parseDial(raw, raw.readAt);
}

/**
 * reads a body up to max bytes and gives up past it, so a relay never buffers
 * whatever an upstream decides to send
 */
export async function readCapped(res: Response, max: number): Promise<string | null> {
    const declared = Number(res.headers.get("content-length"));
    if (declared > max) return null;
    if (!res.body) return null;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > max) {
            await reader.cancel();
            return null;
        }
        chunks.push(value);
    }
    const all = new Uint8Array(size);
    let at = 0;
    for (const c of chunks) {
        all.set(c, at);
        at += c.byteLength;
    }
    return new TextDecoder().decode(all);
}

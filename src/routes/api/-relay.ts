import { readCapped } from "../../components/windows/relay";

/**
 * one relay: fetch a fixed upstream, check what comes back, pass on only the checked
 * shape. a warm function keeps its last good answer for `fresh` seconds so a burst of
 * visitors is one upstream read, and the cdn holds the response for the same time
 * (s-maxage) and serves it stale while it refreshes. a failure is never cached, so
 * the window falls back to its snapshot and the next visitor tries again.
 * (the leading dash keeps this file out of the route tree.)
 */
export function relay<T>(opts: {
    source: string;
    maxBytes: number;
    /** seconds an answer stays fresh, here and at the cdn */
    fresh: number;
    /** seconds the cdn may serve it stale while it refreshes */
    stale: number;
    parse: (body: string, readAt: string) => T | null;
}) {
    let kept: { at: number; json: string } | null = null;
    return async (): Promise<Response> => {
        const now = Date.now();
        const headers = {
            "content-type": "application/json; charset=utf-8",
            "cache-control": `public, max-age=60, s-maxage=${opts.fresh}, stale-while-revalidate=${opts.stale}`,
            "x-content-type-options": "nosniff",
        };
        if (kept && now - kept.at < opts.fresh * 1000) return new Response(kept.json, { headers });
        try {
            const res = await fetch(opts.source, {
                headers: { "user-agent": "thatmike1.dev window relay", accept: "application/json, text/html" },
                redirect: "error",
                signal: AbortSignal.timeout(6000),
            });
            if (!res.ok) throw new Error(`upstream ${res.status}`);
            const body = await readCapped(res, opts.maxBytes);
            if (body === null) throw new Error("upstream too large");
            const data = opts.parse(body, new Date(now).toISOString());
            if (!data) throw new Error("upstream shape changed");
            const json = JSON.stringify(data);
            kept = { at: now, json };
            return new Response(json, { headers });
        } catch (error) {
            // an older good answer beats none: hand it back, marked as such, briefly
            if (kept && now - kept.at < opts.stale * 1000) {
                return new Response(kept.json, { headers: { ...headers, "cache-control": "public, max-age=30, s-maxage=30" } });
            }
            return new Response(JSON.stringify({ error: (error as Error).message }), {
                status: 502,
                headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
            });
        }
    };
}

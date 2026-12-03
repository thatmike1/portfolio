import { createFileRoute } from "@tanstack/react-router";
import { DIAL_MAX_BYTES, DIAL_SOURCE, parseDial } from "../../components/windows/relay";
import { relay } from "./-relay";

/**
 * diskzokej's public dial, relayed for the window on its tile. the radio sends no
 * cors headers, so the browser on thatmike1.dev cannot read it directly; this reads
 * it on the server, keeps the lanes and stations and what each is playing, and drops
 * the stream urls and images. what is playing moves every few minutes, so two.
 */
const serve = relay({
    source: DIAL_SOURCE,
    maxBytes: DIAL_MAX_BYTES,
    fresh: 120,
    stale: 900,
    parse: (body, readAt) => {
        try {
            return parseDial(JSON.parse(body), readAt);
        } catch {
            return null;
        }
    },
});

export const Route = createFileRoute("/api/dial")({
    server: { handlers: { GET: () => serve() } },
});

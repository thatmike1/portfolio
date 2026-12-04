import { createFileRoute } from "@tanstack/react-router";
import { MAP_MAX_BYTES, MAP_SOURCE, parseMapPage } from "../../components/windows/relay";
import { relay } from "./-relay";

/**
 * the model map's current points, read out of its page the way
 * scripts/board-facts.mjs does it, for the live miniature on its tile. the map
 * refreshes once a day, so an hour fresh and a day stale is plenty.
 */
const serve = relay({
    source: MAP_SOURCE,
    maxBytes: MAP_MAX_BYTES,
    fresh: 3600,
    stale: 86400,
    parse: (body) => parseMapPage(body),
});

export const Route = createFileRoute("/api/model-map")({
    server: { handlers: { GET: () => serve() } },
});

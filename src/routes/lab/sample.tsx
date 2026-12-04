import { createFileRoute, notFound } from "@tanstack/react-router";
import { RedPen } from "../../components/red-pen/red-pen";

export const Route = createFileRoute("/lab/sample")({
    beforeLoad: () => {
        if (!import.meta.env.DEV) throw notFound();
    },
    validateSearch: (search: Record<string, unknown>) => ({ play: search.play === true }),
    component: GroundSample,
});

function GroundSample() {
    const { play } = Route.useSearch();
    return <RedPen still={!play} />;
}

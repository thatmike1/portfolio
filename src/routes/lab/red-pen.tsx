import { createFileRoute } from "@tanstack/react-router";
import { RedPen } from "../../components/red-pen/red-pen";

const TITLE = "the red pen · lab · mike pšenčík";

/** the first screen the front page had in december 2026, kept working */
export const Route = createFileRoute("/lab/red-pen")({
    component: Page,
    head: () => ({
        meta: [{ title: TITLE }, { name: "robots", content: "noindex" }],
    }),
});

function Page() {
    return (
        <main>
            <RedPen />
        </main>
    );
}

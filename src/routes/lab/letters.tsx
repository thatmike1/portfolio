import { createFileRoute } from "@tanstack/react-router";
import { LettersHero } from "../../components/letters/letters-hero";

const TITLE = "the letters · lab · mike pšenčík";

/** a headline whose letters are the projects: an idea for a first screen, not finished */
export const Route = createFileRoute("/lab/letters")({
    component: Page,
    head: () => ({
        meta: [{ title: TITLE }, { name: "robots", content: "noindex" }],
    }),
});

function Page() {
    return (
        <main>
            <LettersHero />
        </main>
    );
}

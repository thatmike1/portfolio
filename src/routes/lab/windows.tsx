import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { LazyMini } from "../../components/minis/lazy-mini";
import { WINDOWS } from "../../components/windows";
import "../../components/windows/windows-lab.css";

/**
 * the four live windows on their own, for whoever mounts them on the board and for
 * checking them in a slow browser. each sits in a tile that can be plain (the
 * page's tokens) or colour-blocked (the tile redefines the tokens locally, deep
 * ground and light ink), which is how the board will show them.
 */

const TITLE = "windows · lab · mike pšenčík";

export const Route = createFileRoute("/lab/windows")({
    component: Page,
    head: () => ({
        meta: [{ title: TITLE }, { name: "robots", content: "noindex" }],
    }),
});

const ORDER = ["diskzokej", "breakbeat", "powder-lab", "model-map"] as const;

function Page() {
    const [blocked, setBlocked] = useState(true);
    return (
        <main className="wl">
            <header className="wl-head">
                <p className="wl-crumb">
                    <Link to="/lab">← the lab</Link>
                </p>
                <h1>windows</h1>
                <p className="wl-lede">
                    four live windows for the board's tiles: the radio's dial, the loom's beat, the
                    sand, the model map. each loads only when you get near it.
                </p>
                <button type="button" className="wl-toggle" aria-pressed={blocked} onClick={() => setBlocked((b) => !b)}>
                    tiles: {blocked ? "colour-blocked" : "plain"}
                </button>
            </header>
            {ORDER.map((id) => {
                const w = WINDOWS[id];
                return (
                    <section key={id} className="wl-tile" data-tile={id} data-blocked={blocked}>
                        <p className="wl-name">{id}</p>
                        <LazyMini toy={w.toy} label={w.label} minHeight={w.minHeight} caption={w.caption} />
                    </section>
                );
            })}
        </main>
    );
}

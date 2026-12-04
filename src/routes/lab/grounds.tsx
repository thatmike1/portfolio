import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { GROUNDS, type GroundId, type LabModel } from "../../lib/grounds";
import "./-grounds.css";

export const Route = createFileRoute("/lab/grounds")({
    beforeLoad: () => {
        if (!import.meta.env.DEV) throw notFound();
    },
    head: () => ({ meta: [{ title: "grounds lab · mike pšenčík" }] }),
    component: GroundsLab,
});

const models: ReadonlyArray<LabModel> = ["Codex", "Gemini Neon"];
const shelves = [
    { model: "red-pen originals", grounds: GROUNDS.filter((ground) => !("model" in ground)) },
    ...models.map((model) => ({
        model,
        grounds: GROUNDS.filter((ground) => "model" in ground && ground.model === model),
    })),
].filter(({ grounds }) => grounds.length > 0);

function GroundsLab() {
    const [playing, setPlaying] = useState<GroundId | null>(null);
    return (
        <main className="grounds-lab">
            <header className="grounds-lab-header">
                <h1>grounds lab</h1>
                <p>Click a sample to open the full portfolio. Play one to see the pen in motion.</p>
            </header>
            {shelves.map(({ model, grounds }) => (
                <ul className="grounds-lab-grid" key={model} aria-label={model}>
                    {grounds.map((ground) => {
                        const live = playing === ground.id;
                        const query = `ground=${ground.id}`;
                        return (
                            <li className="grounds-lab-sample" key={ground.id}>
                                <a className="grounds-lab-open no-arrow" href={`/?${query}`} aria-label={`Open ${ground.label} in the portfolio`}>
                                    <div className="grounds-lab-preview" inert>
                                        <iframe
                                            title={`${ground.label} first screen`}
                                            loading="lazy"
                                            src={`/lab/sample?${query}&play=${live}`}
                                        />
                                    </div>
                                    <span className="grounds-lab-name">{ground.label}</span>
                                </a>
                                <div className="grounds-lab-tools">
                                    <span>{model}</span>
                                    <button
                                        type="button"
                                        aria-label={live ? `Hold ${ground.label} still` : `Play ${ground.label}`}
                                        onClick={() => setPlaying(live ? null : ground.id)}
                                    >
                                        {live ? "hold still" : "play"}
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            ))}
        </main>
    );
}

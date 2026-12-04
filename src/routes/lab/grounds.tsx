import { createFileRoute, notFound } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { GROUNDS, groundById, type GroundId, type LabModel } from "../../lib/grounds";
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

const shortlist = [
    { slot: "light", grounds: ["paper", "zinc", "zinc-blue", "kraft"] },
    { slot: "coloured dark", grounds: ["carbon-copy", "aubergine", "espresso", "cobalt"] },
    { slot: "night", grounds: ["obsidian", "night"] },
] as const satisfies ReadonlyArray<{ slot: string; grounds: ReadonlyArray<GroundId> }>;

const sampleUrl = (id: GroundId, play = false) => `/lab/sample?ground=${id}&play=${play}`;

function GroundPreview({
    id, label, frameRef,
}: {
    id: GroundId;
    label: string;
    frameRef?: (frame: HTMLIFrameElement | null) => void;
}) {
    return (
        <a className="grounds-lab-open no-arrow" href={`/?ground=${id}`} aria-label={`Open ${label} in the portfolio`}>
            <div className="grounds-lab-preview" inert>
                <iframe title={`${label} first screen`} loading="lazy" src={sampleUrl(id)} ref={frameRef} />
            </div>
            <span className="grounds-lab-name">{label}</span>
        </a>
    );
}

function GroundsLab() {
    const [playing, setPlaying] = useState<GroundId | null>(null);
    const previews = useRef(new Map<GroundId, HTMLIFrameElement>());

    const toggleSample = (id: GroundId) => {
        // replacing the frame's URL keeps play and hold out of the browser's back history
        if (playing) previews.current.get(playing)?.contentWindow?.location.replace(sampleUrl(playing));
        const next = playing === id ? null : id;
        if (next) previews.current.get(next)?.contentWindow?.location.replace(sampleUrl(next, true));
        setPlaying(next);
    };

    return (
        <main className="grounds-lab">
            <header className="grounds-lab-header">
                <h1>grounds lab</h1>
                <p>Click a sample to open the full portfolio. Play one to see the pen in motion.</p>
            </header>
            <div className="grounds-lab-shortlist" aria-label="shortlist">
                {shortlist.map(({ slot, grounds }) => (
                    <section key={slot} aria-label={slot}>
                        <h2>{slot}</h2>
                        <ul>
                            {grounds.map((id) => (
                                <li key={id}><GroundPreview id={id} label={groundById(id).label} /></li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
            <h2 className="grounds-lab-all-title">all grounds</h2>
            {shelves.map(({ model, grounds }) => (
                <ul className="grounds-lab-grid" key={model} aria-label={model}>
                    {grounds.map((ground) => {
                        const live = playing === ground.id;
                        return (
                            <li className="grounds-lab-sample" key={ground.id}>
                                <GroundPreview
                                    id={ground.id}
                                    label={ground.label}
                                    frameRef={(frame) => {
                                        if (frame) previews.current.set(ground.id, frame);
                                        else previews.current.delete(ground.id);
                                    }}
                                />
                                <div className="grounds-lab-tools">
                                    <span>{ground.id === "zinc-blue" ? "Zinc ink variant" : model}</span>
                                    <button
                                        type="button"
                                        aria-label={live ? `Hold ${ground.label} still` : `Play ${ground.label}`}
                                        onClick={() => toggleSample(ground.id)}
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

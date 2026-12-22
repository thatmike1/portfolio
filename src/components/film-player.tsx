import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Film } from "../lib/showcase";
import type { Shot } from "../lib/responsive-image";
import { observeVisible, stopWhenAway } from "./windows/beat-controller";
import "./film-player.css";

type FilmState = "idle" | "loading" | "playing" | "paused" | "ended" | "failed";

/** what a press does next, on the button and for a screen reader */
const WORD: Record<Exclude<FilmState, "idle">, string> = {
    loading: "one second",
    playing: "pause",
    paused: "keep playing",
    ended: "play it again",
    failed: "didn't load, try again",
};

/**
 * a short portrait film with sound. it holds the beat window's rules: nothing plays
 * and none of the video is fetched before a press, the button stays in its place the
 * whole time and says what a press will do, and leaving the tab or scrolling the film
 * away pauses it. the whole picture is the button. the still stays up until the first
 * frame is really playing, so a slow line never shows an empty box
 */
export function FilmPlayer({ film, still, sizes }: { film: Film; still: Shot; sizes: string }) {
    const frame = useRef<HTMLButtonElement>(null);
    const video = useRef<HTMLVideoElement>(null);
    const [state, setState] = useState<FilmState>("idle");
    const { image } = still;

    useEffect(() => {
        const node = frame.current;
        if (!node) return;
        return stopWhenAway(node, () => video.current?.pause(), { doc: document, observe: observeVisible });
    }, []);

    const press = () => {
        const node = video.current;
        if (!node) return;
        if (state === "playing" || state === "loading") {
            node.pause();
            setState(node.currentTime > 0 ? "paused" : "idle");
            return;
        }
        // the file is only attached here: webkit asks for it on sight even under preload="none"
        if (!node.src) node.src = film.src;
        // a failed load keeps its error until the element is told to start over
        else if (state === "failed") node.load();
        setState("loading");
        // the browser rejects a play that a pause cut short too; only a real error is a failure
        node.play().catch((error: unknown) => {
            if (!(error instanceof DOMException && error.name === "AbortError")) setState("failed");
        });
    };

    const word = state === "idle" ? film.play : WORD[state];
    const seen = state === "playing" || state === "paused" || state === "ended";
    return (
        <div className="film">
            <button
                type="button"
                className="film-frame"
                ref={frame}
                onClick={press}
                data-state={state}
                aria-label={`${word}: ${film.title}`}
                style={{ "--shot-color": image.color, "--shot-placeholder": `url("${image.placeholder}")` } as CSSProperties}
            >
                <img
                    src={image.src}
                    srcSet={image.srcSet}
                    sizes={sizes}
                    width={image.width}
                    height={image.height}
                    alt={still.alt}
                    fetchPriority="high"
                    decoding="async"
                />
                <video
                    ref={video}
                    preload="none"
                    playsInline
                    aria-hidden="true"
                    tabIndex={-1}
                    data-seen={seen}
                    onPlaying={() => setState("playing")}
                    onWaiting={() => setState("loading")}
                    onPause={(event) => {
                        // the end of the film pauses it too, and says so itself
                        if (!event.currentTarget.ended) setState((was) => (was === "playing" ? "paused" : was));
                    }}
                    onEnded={() => setState("ended")}
                    onError={() => setState("failed")}
                />
                <span className="film-press" aria-hidden="true">
                    <span className={state === "playing" ? "film-icon" : "film-icon film-icon--play"} />
                    {word}
                </span>
            </button>
            <noscript>
                <a href={film.src}>watch the film</a>
            </noscript>
        </div>
    );
}

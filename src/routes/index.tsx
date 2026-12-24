import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LightboxProvider } from "../components/lightbox";
import { Board, Tried } from "../components/board";
import { RedPen } from "../components/red-pen/red-pen";
import { Outline } from "../components/pile/outline";
import { Pile } from "../components/pile/pile";
import { Signed } from "../components/pile/signed";
import { StringEdge } from "../components/strings/string-edge";
import { DAY_JOB } from "../lib/day-job";
import { toTop } from "../lib/go-to";
import { lightsAreUp } from "../lib/season";

export const Route = createFileRoute("/")({ component: Home });

/** while the christmas lights are up, when they come down. the server doesn't know the day, so it's said once the page is */
function LightsNote() {
    const [up, setUp] = useState(false);
    useEffect(() => setUp(lightsAreUp(new Date(), window.location.search)), []);
    return up ? " the lights come down after three kings." : null;
}

/**
 * the front page: the red pen's first screen (my words, with scripted agents drafting
 * on them) and its one question for whoever is reading, then the board of everything
 * i made, a shelf at a time, and the sign-off
 */
export function Home() {
    return (
        <LightboxProvider>
            <main className="fusion">
                <RedPen />

                <div className="field">
                    <Board />

                    <footer className="signoff strung" id="say-hi">
                        <StringEdge />
                        <section className="signoff-col signoff-hi" aria-labelledby="hi-heading">
                            <h2 id="hi-heading">
                                <Tried over="say hi" ink={4} />
                                say hi
                            </h2>
                            <p className="signoff-lede">
                                no contact form, i'm one guy. email me or poke around the github.
                            </p>
                            <ul className="signoff-links">
                                <li>
                                    <a href="mailto:misa.psencik@gmail.com">misa.psencik@gmail.com</a>
                                </li>
                                <li>
                                    <a href="https://github.com/thatmike1">github.com/thatmike1</a>
                                </li>
                            </ul>
                            <p className="signoff-hire">
                                <a href="/hire">hiring? there's a page for that</a>
                            </p>
                            <Signed />
                        </section>
                        <section
                            className="signoff-col"
                            id="what-was-mine"
                            aria-labelledby="day-job-heading"
                        >
                            <h2 className="board-label" id="day-job-heading">
                                recent day job
                            </h2>
                            <p className="signoff-take">{DAY_JOB}</p>
                        </section>
                        <section className="signoff-col" aria-labelledby="colophon-heading">
                            <img
                                className="signoff-sora"
                                src="/sora/sora.webp"
                                alt="sora, a curly black and white havanese, seeing you off the end of the page"
                                width={96}
                                height={96}
                                loading="lazy"
                            />
                            <h2 className="board-label" id="colophon-heading">
                                colophon
                            </h2>
                            <p className="colophon">
                                built with tanstack start, because i lowkey hate next.js. set in
                                sora, which is also my dog's name. no cookies, anonymous pageviews.
                                the agents at the top are scripted, and none of their drafts made
                                it in. the lines are strings, in case you got this far without
                                plucking one.
                                <LightsNote />
                                <br />© 2026 michal pšenčík · czechia
                            </p>
                            <button type="button" className="signoff-top" onClick={toTop}>
                                back to the top
                            </button>
                        </section>
                    </footer>
                </div>
                <Pile />
                <Outline />
            </main>
        </LightboxProvider>
    );
}

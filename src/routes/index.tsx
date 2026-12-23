import { createFileRoute } from "@tanstack/react-router";
import { LightboxProvider } from "../components/lightbox";
import { Board } from "../components/board";
import { StringEdge } from "../components/strings/string-edge";
import { DayDial } from "../components/letters/day-dial";
import { HeroSwitch, heroOf } from "../components/letters/hero-switch";
import type { Hero } from "../components/letters/hero-switch";
import { LettersHero } from "../components/letters/letters-hero";
import { DAY_JOB } from "../lib/day-job";

export const Route = createFileRoute("/")({
    component: HomeRoute,
    // ?hero= picks another first screen, so the ideas can be compared on a preview
    validateSearch: (search: Record<string, unknown>) => {
        const hero = heroOf(search.hero);
        return hero ? { hero } : {};
    },
});

function HomeRoute() {
    const { hero } = Route.useSearch();
    return <Home hero={hero} />;
}

/**
 * the front page: a headline made of my projects, then the board of everything i
 * made, a shelf at a time, and the sign-off
 */
export function Home({ hero }: { hero?: Hero }) {
    return (
        <LightboxProvider>
            <main className="fusion">
                <HeroSwitch hero={hero} />
                {hero === "day" ? <DayDial /> : <LettersHero key={hero} asking={hero === "ask"} />}

                <div className="field">
                    <Board />

                    <footer className="signoff strung" id="say-hi">
                        <StringEdge />
                        <section className="signoff-col signoff-hi" aria-labelledby="hi-heading">
                            <h2 id="hi-heading">say hi</h2>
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
                                the letters
                                at the top are my projects and the lines are strings, in case you
                                got this far without plucking one.
                                <br />© 2026 michal pšenčík · czechia
                            </p>
                        </section>
                    </footer>
                </div>
            </main>
        </LightboxProvider>
    );
}

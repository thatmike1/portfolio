import { useEffect, useState } from "react";
import "./hero-switch.css";

/** the first screens there are besides the letters */
const OTHERS = ["ask", "day"] as const;
export type Hero = (typeof OTHERS)[number];

export const heroOf = (value: unknown): Hero | undefined => OTHERS.find((hero) => hero === value);

const CHOICES: ReadonlyArray<{ hero?: Hero; label: string }> = [
    { label: "letters" },
    { hero: "ask", label: "buzz asks" },
    { hero: "day", label: "give me a day" },
];

/**
 * flips between the first screens, for comparing them. it's for me, not for visitors:
 * the live address never shows it
 */
export function HeroSwitch({ hero }: { hero?: Hero }) {
    const [shown, setShown] = useState(false);
    useEffect(() => setShown(!/(^|\.)thatmike1\.dev$/.test(window.location.hostname)), []);
    if (!shown) return null;
    return (
        <nav className="hero-switch" aria-label="first screens to compare">
            {CHOICES.map((choice) => (
                <a
                    key={choice.label}
                    href={choice.hero ? `/?hero=${choice.hero}` : "/"}
                    aria-current={choice.hero === hero ? "page" : undefined}
                >
                    {choice.label}
                </a>
            ))}
        </nav>
    );
}

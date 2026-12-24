/**
 * the strings are christmas lights from the 24th to the 6th of january, in czechia,
 * wherever the reader is. `?lights` turns them on in june, to look at
 */
export function lightsAreUp(now: Date, search = ""): boolean {
    if (new URLSearchParams(search).has("lights")) return true;
    const [month, day] = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", timeZone: "Europe/Prague" })
        .format(now)
        .split("/")
        .map(Number);
    return (month === 12 && day >= 24) || (month === 1 && day <= 6);
}

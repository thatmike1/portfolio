// one square per percent of what was used, as the screenshot rounds it: 50, 27, 20 and 2, so 99
export const sessions = [
    { name: "cart", share: 50 },
    { name: "settings", share: 27 },
    { name: "map", share: 20 },
    { name: "notes", share: 2 },
];

const meter = [
    "1111111 0111110 011000001",
    "1100000 1100011 100100011",
    "1100000 1100011 100100110",
    "1111110 1100011 011001100",
    "0000011 0111111 000010000",
    "0000011 0000011 000110110",
    "0000011 0000011 001101001",
    "1100011 1100011 011001001",
    "0111110 0111110 100000110",
];

const pixels = meter.flatMap((line, y) =>
    [...line].flatMap((bit, x) => (bit === "1" ? [{ x: 8 + x * 16, y: 20 + y * 16, percent: x >= 16 }] : [])),
);

// fill from the middle outwards, with a higher crest at the centre of each pile
const seats = Array.from({ length: 60 }, (_, i) => {
    const column = i % 6 - 2.5;
    const row = Math.floor(i / 6);
    return { column, row, rank: row + Math.abs(column) * 1.15 };
}).sort((a, b) => a.rank - b.rank);

let next = 0;
export const grains = sessions.flatMap(({ share }, session) =>
    seats.slice(0, share).map(({ column, row }, i) => {
        // a stride coprime to 99 mixes all three glyphs into every pile
        const start = pixels[(next++ * 37) % pixels.length];
        return {
            start,
            session,
            x: 50 + session * 100 + column * 15,
            y: 153 - row * 15,
            delay: i / 220 + (1 - start.y / 160) * 0.18,
        };
    }),
);

export function flight(grain: (typeof grains)[number], pull: number) {
    const t = Math.max(0, Math.min(1, (pull - grain.delay) / 0.6));
    const { start, x, y } = grain;
    // lift the high squares less so the spray stays inside the stage
    const lift = Math.min(50, start.y - 7);
    return {
        x: start.x + (x - start.x) * (t * t * (3 - 2 * t)),
        y: start.y + (y - start.y) * t ** 1.4 - 3 * lift * t * (1 - t),
        ink: t === 0 ? (start.percent ? 0 : 1) : grain.session,
    };
}

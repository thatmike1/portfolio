// one turn passes through sixteen stations. keep a fraction until the finger lifts.
export function tune(start: number, travel: number, count: number) {
    return Math.max(0, Math.min(count - 1, start + travel / 10));
}

// an illustration of each lane, never an analysis of the stream
function sample(lane: string, t: number) {
    const wave = Math.sin(t);
    switch (lane) {
        case "drift": return Math.sin(t / 2) * 0.75;
        case "low beat": return Math.cos(t) ** 10 * 0.86 + 0.09 * Math.sin(t * 4);
        case "long mixes": return wave * Math.sin(t / 3);
        case "neon": return Math.round(wave * 3) / 4;
        case "breaks": return Math.sin(7 * t) * Math.cos(2.4 * t) + wave * 0.2;
        case "warm room": return wave * 0.56 + Math.sin(2 * t) * 0.4;
        case "songs": return wave * Math.cos(t * 4) * 0.85;
        case "loud": return (2 / Math.PI) * Math.atan(Math.tan(3 * t));
        default: return wave;
    }
}

export function signal(lane: string, position: number, ring: number) {
    const noise = Math.abs(position - Math.round(position)) * 2;
    let line = "";
    let staticDots = "";
    for (let i = 0; i <= 160; i++) {
        const x = i * 4;
        const t = i * 0.17 + position * 0.43 + ring;
        const grain = Math.sin((i + position) * 139.3) * Math.cos(43.2 * i);
        const y = 80 + 60 * sample(lane, t) * (1 - 0.4 * noise) + grain * noise * 26;
        line += `${i ? "L" : "M"}${x} ${y.toFixed(1)}`;
        if (noise > 0.2 && i % 2 === 0) staticDots += `M${x} ${Math.round(80 + grain * 72)}h4v4h-4Z`;
    }
    return { line, staticDots };
}

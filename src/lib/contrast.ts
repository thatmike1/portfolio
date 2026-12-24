/** a colour to linear srgb, then the wcag relative luminance */
function luminance(colour: string): number {
    if (colour.startsWith("#")) {
        const [r, g, b] = [1, 3, 5].map((i) => {
            const v = Number.parseInt(colour.slice(i, i + 2), 16) / 255;
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    const m = colour.match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/);
    if (!m) throw new Error(`not a plain oklch colour: ${colour}`);
    const [L, C, H] = [Number(m[1]), Number(m[2]), (Number(m[3]) * Math.PI) / 180];
    const a = C * Math.cos(H);
    const b = C * Math.sin(H);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const r = clamp(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s);
    const g = clamp(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s);
    const bl = clamp(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s);
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}
/** the wcag 2 ratio between two colours, each `oklch(l c h)` or a six-digit hex */
export const contrast = (x: string, y: string) => {
    const [hi, lo] = [luminance(x), luminance(y)].sort((p, q) => q - p);
    return (hi + 0.05) / (lo + 0.05);
};

export const signs = ["teapot", "teacup"] as const;
export type Sign = (typeof signs)[number];

// a short flick should work even on the widest stage. a nudge still counts as a tap.
export function slideNote(dx: number, track: number) {
    return {
        offset: Math.max(0, Math.min(dx, track)),
        send: dx >= Math.min(64, track * 0.35),
    };
}

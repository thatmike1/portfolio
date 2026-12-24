import { useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";

// capture keeps a sideways flick on its handle. leave taps (including keyboard
// and assistive clicks) to the button, and let the browser cancel for pan-y.
export function useSlide<T>(move: (item: T, dx: number) => void, release: (item: T, dx: number | null) => void) {
    const drag = useRef<{ id: number; x: number; moved: boolean } | null>(null);
    const skipClick = useRef(false);

    return (item: T, click: () => void) => ({
        onPointerDown(e: PointerEvent<HTMLButtonElement>) {
            if (!e.isPrimary || e.button !== 0 || drag.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { id: e.pointerId, x: e.clientX, moved: false };
            skipClick.current = false;
        },
        onPointerMove(e: PointerEvent<HTMLButtonElement>) {
            const start = drag.current;
            if (start?.id !== e.pointerId) return;
            const dx = e.clientX - start.x;
            if (Math.abs(dx) > 5) start.moved = true;
            if (start.moved) move(item, dx);
        },
        onPointerUp(e: PointerEvent<HTMLButtonElement>) {
            const start = drag.current;
            if (start?.id !== e.pointerId) return;
            drag.current = null;
            if (!start.moved) return;
            skipClick.current = true;
            release(item, e.clientX - start.x);
        },
        onLostPointerCapture(e: PointerEvent<HTMLButtonElement>) {
            if (drag.current?.id !== e.pointerId) return;
            drag.current = null;
            release(item, null);
        },
        onClick(e: MouseEvent<HTMLButtonElement>) {
            if (!skipClick.current || !e.detail) click();
            skipClick.current = false;
        },
    });
}

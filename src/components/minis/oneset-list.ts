export const doors = ["page", "chatgpt", "terminal", "api"] as const;
export type Door = (typeof doors)[number];
const groceries = ["oat milk", "lemons", "coffee", "pears"] as const;
export type Grocery = (typeof groceries)[number];

export function aim(x: number) {
    const position = Math.max(0.5, Math.min(doors.length - 0.5, x));
    return { position, door: doors[Math.floor(position)] };
}

export function nextItem(count: number) {
    return groceries[count % groceries.length];
}

export type Entry = { id: number; name: Grocery; door: Door };

export const seed: Entry[] = [
    { id: 0, name: "pears", door: "page" },
    { id: -1, name: "coffee", door: "chatgpt" },
];

// the receipt shows the last three additions, newest at the top
export function addItem(list: Entry[], door: Door): Entry[] {
    const count = list[0]?.id ?? 0;
    return [{ id: count + 1, name: nextItem(count), door }, ...list.slice(0, 2)];
}

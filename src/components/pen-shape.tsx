/** the pen itself, one drawing for mine, for the button that hands it over and for the one at the edge of the screen */
export function PenShape() {
    return (
        <svg className="rp-pen-shape" viewBox="0 0 44 44" aria-hidden="true">
            <path className="rp-pen-body" d="M3 41 8.4 26.6 29.8 5.2a5 5 0 0 1 7.1 0l1.9 1.9a5 5 0 0 1 0 7.1L17.4 35.6z" />
            <path className="rp-pen-tip" d="M3 41 8.4 26.6l9 9z" />
        </svg>
    );
}

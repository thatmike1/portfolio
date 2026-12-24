/**
 * the page is signed, like anything written by hand. it's simply there; with the pen in
 * the margin, the pen comes over and writes it (margin-driver.ts), one stroke and a dot
 */
export function Signed() {
    return (
        <svg className="signed" data-mg="signed" viewBox="0 0 270 100" aria-hidden="true" focusable="false">
            <path d="M12 84C15 66 20 48 27 46C34 45 28 66 25 84C31 62 41 45 49 46C56 48 49 68 47 84C53 62 63 45 71 46C79 48 71 66 71 77C71 87 81 84 88 72C93 64 97 54 99 48C96 60 91 74 95 81C99 88 109 80 116 69C129 49 142 24 139 13C136 5 126 18 121 41C118 57 116 72 116 84C120 68 130 54 140 54C149 55 145 67 126 69C136 71 141 85 151 84C160 83 168 74 175 69C185 63 196 57 194 50C191 43 175 50 174 66C173 81 188 87 203 79C218 71 229 62 243 65C250 67 254 71 262 66" />
            <path d="M104 29l.6.4" />
        </svg>
    );
}

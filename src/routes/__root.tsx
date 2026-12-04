import { HeadContent, Scripts, createRootRoute, useRouterState } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";

import appCss from "../styles.css?url";
import soraLatin from "@fontsource-variable/sora/files/sora-latin-wght-normal.woff2?url";
import { Analytics } from "../lib/analytics";
import { GROUND_INIT, isGround } from "../lib/grounds";

const TITLE = "mike pšenčík · i make stuff";
// the text that shows up when someone pastes the link into a chat, so it says what the
// page actually holds
const DESCRIPTION =
    "i'm mike, a full-stack product engineer in czechia. tools i built for working with ai agents, a few public apps, one small product, and a falling-sand toy you can poke. sometimes it works, sometimes it doesn't.";

export const Route = createRootRoute({
    head: () => ({
        meta: [
            { charSet: "utf-8" },
            { name: "viewport", content: "width=device-width, initial-scale=1" },
            { title: TITLE },
            { name: "description", content: DESCRIPTION },
            { property: "og:title", content: TITLE },
            { property: "og:description", content: DESCRIPTION },
            { property: "og:type", content: "website" },
            { property: "og:image", content: "https://thatmike1.dev/og.png" },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            { name: "twitter:card", content: "summary_large_image" },
        ],
        links: [
            { rel: "stylesheet", href: appCss },
            // the masthead's words wrap differently in the fallback face, so the
            // font is fetched beside the stylesheet instead of after it, and the
            // first paint already sets the lede in sora
            { rel: "preload", href: soraLatin, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
            { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        ],
        // runs before first paint so a saved ground never flashes the default first
        scripts: [{ children: GROUND_INIT }],
    }),
    shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
    const groundsLab = useRouterState({
        select: ({ location }) =>
            location.pathname === "/lab/grounds" ||
            location.pathname === "/lab/sample" ||
            (location.pathname === "/" && isGround(new URLSearchParams(location.searchStr).get("ground"))),
    });
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                {/* two media-scoped theme-colors; HeadContent dedupes by name, so they live here */}
                <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f8f3e6" />
                <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#f8f3e6" />
                <HeadContent />
            </head>
            <body>
                {children}
                {!groundsLab && <Analytics />}
                {!groundsLab && <PortfolioDevtools />}
                <Scripts />
            </body>
        </html>
    );
}

// the devtools plugin removes the panel JSX from production builds
function PortfolioDevtools() {
    return (
        <>
            <TanStackDevtools
                config={{ position: "bottom-right" }}
                plugins={[
                    {
                        name: "Tanstack Router",
                        render: <TanStackRouterDevtoolsPanel />,
                    },
                ]}
            />
        </>
    );
}

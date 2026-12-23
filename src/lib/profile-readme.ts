import { PROJECTS } from "./showcase";
import type { Project, ProfileSection } from "./showcase";
import { DAY_JOB } from "./day-job";

/*
 * the github profile readme (github.com/thatmike1), written from the same list as
 * the page. which projects it names, under which heading and in what order comes
 * from each project's `profile` field; the prose around them (who i am, the section
 * lines, before this) is not project data and lives here. `pnpm run profile` writes
 * the result to docs/github-profile-readme.md, and a test fails when that file is
 * out of date. nothing here pushes to the profile repository.
 */

const INTRO = [
    "### michal pšenčík",
    "i'm mike, a product engineer in czechia. typescript and react on top, node underneath, and i'd rather own the whole slice, api to ui, than half of it. agents write most of my code: i pick the problem, scope and direct the work, review it, test it live and own what ships.",
    "independent since september 2026. i'm the founding engineer of [nexiflow](https://nexiflow.cz), an ai customer-support chatbot saas, and i take contract and hourly project work beside it: remote, cet hours, english or czech. the [portfolio](https://thatmike1.dev) is the long version, with a red pen; [/hire](https://thatmike1.dev/hire) is the short one.",
];

/** the headings in the order the readme shows them, each with its optional line under the heading */
const SECTIONS: Array<{ id: Exclude<ProfileSection, "older">; heading: string; sub?: string }> = [
    { id: "desk", heading: "the desk", sub: "the tools i run a pile of agents with, open on my screen every day." },
    { id: "world", heading: "out in the world" },
    { id: "choosers", heading: "the choosers", sub: "three public things for making a choice, no account needed." },
    { id: "itches", heading: "different itches" },
];

/** the one-line list of smaller and older things closes the last section */
const OLDER = "smaller and older, still standing:";

const OUTRO = [
    "#### before this",
    // this repository is public: the sentence comes from day-job.ts and no employer
    // is named here. the profile adds full-stack in front, the site does not
    `full-stack ${DAY_JOB}.`,
    "reach me at misa.psencik@gmail.com or through the [portfolio](https://thatmike1.dev).",
];

type Listed = Project & { profile: NonNullable<Project["profile"]> };

function listed(section: ProfileSection, projects: Project[]): Listed[] {
    return projects
        .filter((p): p is Listed => p.profile?.section === section)
        .sort((a, b) => a.profile.order - b.profile.order);
}

function hrefOf(project: Listed): string | undefined {
    const { href } = project.profile;
    if (href === null) return undefined;
    return href ?? project.address ?? project.source;
}

/** `**[title](href)** text`, with no space before text that opens on punctuation */
function bullet(project: Listed): string {
    const title = project.profile.title ?? project.name;
    const href = hrefOf(project);
    const name = href ? `**[${title}](${href})**` : `**${title}**`;
    const text = project.profile.text;
    if (!text) return `- ${name}`;
    return `- ${name}${/^[:,.;]/.test(text) ? "" : " "}${text}`;
}

function link(project: Listed): string {
    const href = hrefOf(project);
    const title = project.profile.title ?? project.name;
    return href ? `[${title}](${href})` : title;
}

/** the readme as markdown, blocks separated by a blank line, ending in one newline */
export function profileReadme(projects: Project[] = PROJECTS): string {
    const blocks: string[] = [...INTRO];
    for (const section of SECTIONS) {
        const items = listed(section.id, projects);
        if (!items.length) continue;
        blocks.push(`#### ${section.heading}`);
        if (section.sub) blocks.push(section.sub);
        blocks.push(items.map(bullet).join("\n"));
    }
    const older = listed("older", projects);
    if (older.length) blocks.push(`${OLDER} ${older.map(link).join(", ")}.`);
    blocks.push(...OUTRO);
    return `${blocks.join("\n\n")}\n`;
}

/** where `pnpm run profile` writes it, from the repository root */
export const PROFILE_README_PATH = "docs/github-profile-readme.md";

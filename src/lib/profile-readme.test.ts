import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROFILE_README_PATH, profileReadme } from "./profile-readme";
import { PROJECTS } from "./showcase";

describe("the github profile readme", () => {
    it("is up to date with the project list (run `pnpm run profile` when this fails)", () => {
        const written = readFileSync(new URL(`../../${PROFILE_README_PATH}`, import.meta.url), "utf8");
        expect(written).toBe(profileReadme());
    });

    it("lists exactly the projects whose entry says so, and each once", () => {
        const readme = profileReadme();
        for (const project of PROJECTS.filter((p) => p.profile)) {
            const title = project.profile!.title ?? project.name;
            expect(readme, project.id).toContain(`${title}`);
        }
        expect(readme).not.toContain("canisee");
        expect(readme).not.toContain("roast arena");
    });

    it("follows the list: a project moved or dropped there moves or drops here", () => {
        const without = PROJECTS.filter((p) => p.id !== "oneset");
        expect(profileReadme(without)).not.toContain("oneset");
        const moved = PROJECTS.map((p) =>
            p.id === "tally" ? { ...p, profile: { ...p.profile!, order: 1 } } : p,
        );
        const desk = profileReadme(moved).split("#### the desk")[1];
        expect(desk.indexOf("**[tally]")).toBeLessThan(desk.indexOf("**[oneset]"));
    });
});

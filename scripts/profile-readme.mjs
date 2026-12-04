// writes the github profile readme from the project list in src/lib/showcase.ts.
// the list is typescript that imports json and files without extensions, which
// plain node will not load, so vite's own module runner loads it (no app plugins,
// just the transform), the same way on node 22 in ci and on newer nodes locally
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { module } = await runnerImport(resolve(root, "src/lib/profile-readme.ts"), {
    root,
    configFile: false,
    logLevel: "error",
});

const target = resolve(root, module.PROFILE_README_PATH);
await mkdir(dirname(target), { recursive: true });
await writeFile(target, module.profileReadme());
console.log(`wrote ${module.PROFILE_README_PATH}`);

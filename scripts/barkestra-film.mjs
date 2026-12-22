#!/usr/bin/env node
/**
 * puts a new cut of the film in barkestra's block, and its still with it:
 *
 *   pnpm run film <film.mp4> [seconds]
 *
 * the film is encoded light enough for a phone (720 wide, about 2.5 mb, ready to play
 * before it has all arrived) and the still is the frame at [seconds], both ears out by
 * default. needs ffmpeg. commit what it writes: public/video, public/showcase and the
 * image manifest
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const OUT = join(ROOT, "public/video/barkestra-sora.mp4");
const [film, at = "9.47"] = process.argv.slice(2);
if (!film) {
    console.error("usage: pnpm run film <film.mp4> [seconds]");
    process.exit(1);
}

const ffmpeg = (...args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
const dir = mkdtempSync(join(tmpdir(), "barkestra-film-"));
try {
    // the still comes from the original, before the film is squeezed
    ffmpeg("-ss", at, "-i", film, "-frames:v", "1", join(dir, "barkestra-sora.png"));
    ffmpeg(
        ...["-i", film, "-vf", "scale=720:1280:flags=lanczos"],
        ...["-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-crf", "29", "-pix_fmt", "yuv420p"],
        ...["-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", OUT],
    );
    execFileSync("node", [join(ROOT, "scripts/showcase-images.mjs"), dir, "--keep"], { stdio: "inherit" });
    console.log(`${OUT}: ${(statSync(OUT).size / 1e6).toFixed(1)} mb`);
} finally {
    rmSync(dir, { recursive: true, force: true });
}

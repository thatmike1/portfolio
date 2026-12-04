#!/usr/bin/env node
/**
 * renders the breakbeat loom's fast jungle, as written, with the loom's own modules
 * and writes the beat window's audio and its drawing:
 *
 *   public/audio/fast-jungle.ogg   ogg opus, for firefox and chrome
 *   public/audio/fast-jungle.m4a   aac, for safari
 *   src/components/windows/beat-loop.json   the lanes, bpm and loop length the playhead follows
 *
 *   node scripts/render-beat.mjs        (needs ffmpeg; LOOM_SRC points at breakbeat-loom/src)
 *
 * the drums are avl drumkits' black pearl by glen macarthur, cc by-sa 3.0, as the
 * loom ships them; the window carries the credit.
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const LOOM = process.env.LOOM_SRC ?? resolve(ROOT, "../../projects/breakbeat-loom/src");
const FEEL = 1; // fast jungle, the feel the board's groove chart draws
const RATE = 44100;
/** the wav goes in at this gain; the loom's own export uses 0.8 */
const VOLUME = 0.8;

const load = (file) => import(pathToFileURL(join(LOOM, file)).href);
const { PRESETS, clone, loopDuration, STEPS, TRACKS } = await load("pattern.js");
const { FEELS } = await load("playground.js");
const { renderLoop, encodeWav } = await load("sound.js");
const { loadRecordedKit } = await load("recorded-kit.js");
await loadRecordedKit(async (url) => {
    const bytes = await readFile(url);
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
});

const state = clone(PRESETS[FEEL]);
const rendered = renderLoop(state, RATE);
if (rendered.cycles !== 1) throw new Error(`expected one cycle, got ${rendered.cycles}`);
let peak = 0;
for (const channel of rendered.channels) for (const v of channel) peak = Math.max(peak, Math.abs(v));

const dir = await mkdtemp(join(tmpdir(), "render-beat-"));
try {
    const wav = join(dir, "loop.wav");
    await writeFile(wav, Buffer.from(encodeWav(rendered, 1, VOLUME)));
    const out = join(ROOT, "public/audio");
    const ff = (...args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, ...args]);
    ff("-c:a", "libopus", "-b:a", "80k", "-vbr", "on", join(out, "fast-jungle.ogg"));
    ff("-c:a", "aac", "-b:a", "112k", "-movflags", "+faststart", join(out, "fast-jungle.m4a"));
    const sizes = await Promise.all(["ogg", "m4a"].map(async (ext) => (await stat(join(out, `fast-jungle.${ext}`))).size));
    const loop = {
        feel: FEELS[FEEL].name.toLowerCase(),
        bpm: state.bpm,
        steps: STEPS,
        seconds: +loopDuration(state).toFixed(6),
        lanes: state.tracks.map((track) => ({
            lane: TRACKS.find((t) => t.id === track.id).name.toLowerCase(),
            steps: track.steps.map((v) => Math.round(v * 100) / 100),
        })),
    };
    await writeFile(join(ROOT, "src/components/windows/beat-loop.json"), `${JSON.stringify(loop)}\n`);
    console.log(
        `${loop.feel}, ${loop.bpm} bpm, ${loop.seconds}s, peak ${(peak * VOLUME).toFixed(3)}, ogg ${(sizes[0] / 1024).toFixed(1)} KB, m4a ${(sizes[1] / 1024).toFixed(1)} KB`,
    );
} finally {
    await rm(dir, { recursive: true, force: true });
}

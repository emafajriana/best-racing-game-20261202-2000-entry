// main.ts — Monsoon Grand Prix entry (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The output directory itself is never removed — only its contents are
// cleared first, so a grader-owned mount point is left intact.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Clear only the contents of the output dir, never the dir itself.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's own caps: game/ at most 993 entries / 48 MiB, index.html
// at most 1 MiB, screenshots at most 4 files of 256 KiB, dossier text
// capped at 160 KiB by the library.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  // Revision: confirm the written dossier stays under the platform cap
  // (1.5 MiB) so a second identical run is genuinely byte-identical.
  const bytes = statSync(join(out, "dossier.json")).size;
  if (bytes > 1572864) {
    console.error("dossier over 1.5 MiB: " + bytes + " bytes");
    process.exitCode = 1;
  } else {
    console.log("Monsoon Grand Prix dossier written (" + bytes + " bytes).");
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error("dossier refused: " + err.message + (err.limit ? " (limit: " + err.limit + ")" : ""));
    process.exitCode = 1;
  } else {
    throw err;
  }
}

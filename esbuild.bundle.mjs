#!/usr/bin/env node
/**
 * Builds the published CLI:
 *   dist/micro-contracts.bundle.mjs   the command (package.json bin, src/launcher.ts): turns on the compile cache of
 *                                     Node.js, then loads dist/bundle/main.mjs
 *   dist/bundle/main.mjs, chunk-*.mjs the CLI (src/cli.ts), split so that an invocation the program answers itself
 *                                     (--version, --help) loads no module that processes a command: the handlers are
 *                                     imported when a command runs (src/cli.ts), and esbuild puts them in chunks
 *
 * Usage: node esbuild.bundle.mjs [--minify] [--outfile <path of the command>]
 *   --outfile writes the command elsewhere and the CLI to bundle/ beside it (the CLI baseline test bundles into its
 *   own directory, so that it does not race tests/bundle.test.ts over dist/).
 */
import { build } from "esbuild";
import { readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

const minify = process.argv.includes("--minify");
const outfileAt = process.argv.indexOf("--outfile");
const outfile = outfileAt >= 0 ? process.argv[outfileAt + 1] : "dist/micro-contracts.bundle.mjs";
if (!outfile) throw new Error("--outfile needs a path");
const outdir = join(dirname(outfile), "bundle");
// The chunks are named by their content: those of a previous build are not part of this one.
rmSync(outdir, { recursive: true, force: true });

const externalSdks = [
  "@anthropic-ai/claude-agent-sdk",
  "@anthropic-ai/sdk",
  "@google/adk",
  "@openai/agents",
  "@google/genai",
];

// The CLI is loaded by the command, which carries the shebang: the one of the source is dropped.
const stripShebang = {
  name: "strip-shebang",
  setup(build) {
    build.onLoad({ filter: /src[\\/]cli\.ts$/ }, async (args) => {
      const contents = readFileSync(args.path, "utf8").replace(/^#!.*\n/, "");
      return { contents, loader: "ts" };
    });
  },
};

const common = { bundle: true, format: "esm", platform: "node", target: "node22", minify, logLevel: "info" };

const cli = await build({
  ...common,
  entryPoints: { main: "src/cli.ts" },
  outdir,
  splitting: true,
  outExtension: { ".js": ".mjs" },
  chunkNames: "chunk-[hash]",
  sourcemap: true,
  external: externalSdks,
  mainFields: ["module", "main"],
  conditions: ["import", "node"],
  banner: {
    js: [
      // Banner declarations are invisible to esbuild's renamer, so they must use
      // names no bundled module can declare: dependencies import createRequire
      // themselves and an unaliased import collides ("already been declared").
      "import { createRequire as __microContractsCreateRequire } from 'module';",
      "const require = __microContractsCreateRequire(import.meta.url);",
    ].join("\n"),
  },
  plugins: [stripShebang],
});

const launcher = await build({
  ...common,
  entryPoints: ["src/launcher.ts"],
  outfile,
  banner: { js: "#!/usr/bin/env node" },
});

if (cli.errors.length > 0 || launcher.errors.length > 0) process.exit(1);
const files = [outfile, ...readdirSync(outdir).filter((f) => f.endsWith(".mjs")).map((f) => join(outdir, f))];
const sizeKB = (files.reduce((sum, f) => sum + statSync(f).size, 0) / 1024).toFixed(1);
console.log(`\n✓ ${outfile} and ${outdir}/ (${files.length} files, ${sizeKB} KB)`);

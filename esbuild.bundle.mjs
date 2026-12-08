#!/usr/bin/env node
import { build } from "esbuild";
import { readFileSync, statSync } from "node:fs";

const minify = process.argv.includes("--minify");
// --outfile <path>: write the bundle elsewhere (the CLI baseline test bundles into its own
// directory, so that it does not race tests/bundle.test.ts over dist/).
const outfileAt = process.argv.indexOf("--outfile");
const outfile = outfileAt >= 0 ? process.argv[outfileAt + 1] : "dist/micro-contracts.bundle.mjs";
if (!outfile) throw new Error("--outfile needs a path");

const externalSdks = [
  "@anthropic-ai/claude-agent-sdk",
  "@anthropic-ai/sdk",
  "@google/adk",
  "@openai/agents",
  "@google/genai",
];

const stripShebang = {
  name: "strip-shebang",
  setup(build) {
    build.onLoad({ filter: /src[\\/]cli\.ts$/ }, async (args) => {
      const contents = readFileSync(args.path, "utf8").replace(/^#!.*\n/, "");
      return { contents, loader: "ts" };
    });
  },
};

const result = await build({
  entryPoints: ["src/cli.ts"],
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node20",
  outfile,
  minify,
  sourcemap: true,
  external: externalSdks,
  mainFields: ["module", "main"],
  conditions: ["import", "node"],
  banner: {
    js: [
      "#!/usr/bin/env node",
      // Banner declarations are invisible to esbuild's renamer, so they must use
      // names no bundled module can declare: dependencies import createRequire
      // themselves and an unaliased import collides ("already been declared").
      "import { createRequire as __microContractsCreateRequire } from 'module';",
      "const require = __microContractsCreateRequire(import.meta.url);",
    ].join("\n"),
  },
  plugins: [stripShebang],
  logLevel: "info",
});

if (result.errors.length > 0) process.exit(1);
const stat = statSync(outfile);
const sizeKB = (stat.size / 1024).toFixed(1);
const sizeMB = (stat.size / 1024 / 1024).toFixed(2);
console.log(`\n✓ ${outfile}  ${sizeKB} KB (${sizeMB} MB)`);

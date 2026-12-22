#!/usr/bin/env node
import { build } from "esbuild";
import { readFileSync, statSync, writeFileSync } from "node:fs";

const minify = process.argv.includes("--minify");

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
    build.onResolve({ filter: /^ssot-contracts$/ }, args => args.kind === "dynamic-import" ? { path: args.path, external: true } : undefined);
    build.onLoad({ filter: /src[\\/]cli\.ts$/ }, async (args) => {
      const contents = readFileSync(args.path, "utf8").replace(/^#!.*\n/, "");
      return { contents, loader: "ts" };
    });
  },
};

const result = await build({
  entryPoints: ["src/cli.ts"],
  bundle: true,
  metafile: true,
  format: "esm",
  platform: "node",
  target: "node22.5",
  outfile: "dist/micro-contracts.bundle.mjs",
  minify,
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
const stat = statSync("dist/micro-contracts.bundle.mjs");
const sizeKB = (stat.size / 1024).toFixed(1);
const sizeMB = (stat.size / 1024 / 1024).toFixed(2);
console.log(`\n✓ dist/micro-contracts.bundle.mjs  ${sizeKB} KB (${sizeMB} MB)`);

// 実際に出力へ寄与したパッケージを、入れ子の依存も含めて列挙する。
const packages = new Set();
for (const output of Object.values(result.metafile.outputs)) {
  for (const [file, { bytesInOutput }] of Object.entries(output.inputs)) {
    const dir = file.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0];
    if (dir && bytesInOutput) packages.add(dir);
  }
}
// contracts/input/generate.mjs が単体化する TS の入力変換も npm に含む。
packages.add("node_modules/behavior-contracts");
const notices = new Map();
for (const dir of [...packages].sort()) {
  const { name, version } = JSON.parse(readFileSync(dir + "/package.json", "utf8"));
  // ssot-contracts 0.21.29 は同じ著作権者の MIT ライセンスを別途収録する。
  const file = name === "ssot-contracts" && version === "0.21.29"
    ? "node_modules/agent-contracts-runtime/LICENSE" : dir + "/LICENSE";
  notices.set(name + "@" + version, readFileSync(file, "utf8"));
}
writeFileSync("dist/THIRD_PARTY_NOTICES.txt",
  [...notices].map(([name, text]) => name + "\n\n" + text).join("\n"));

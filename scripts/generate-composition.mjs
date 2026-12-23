// リポジトリ直下で実行する。--check は書き込まずに差分だけを報告する。
import fs from 'node:fs';
import { compileBehaviors, contractTypes, memorySource, parseYaml, resolve } from 'ssot-contracts';
import { compositionBindings, compositionTables } from '../contracts/composition/bindings.mjs';

const out = 'src/generated/composition';
const files = Object.fromEntries(Array.from(fs.globSync('contracts/{common,api,screen,config,composition}/**/*.yaml'), file => [file, fs.readFileSync(file, 'utf8')]));
const common = 'contracts/common/context.yaml';
const methods = parseYaml(files[common], common)[0].$defs.MethodV1.enum;
const source = memorySource({ files, config: { contracts: ['contracts'], instances: compositionBindings(methods) } });
const report = await compileBehaviors(source, { out, validators: true });
const outputs = new Map(report.files.map(({ path }) => [path, source.readText(path)]));
outputs.set(out + '/types.ts', contractTypes(source, {}));
outputs.set(out + '/tables.ts', compositionTables(methods,
  resolve(source, { contract: 'micro.config' }).schema, resolve(source, { contract: 'micro.apiInput' }).schema,
  resolve(source, { contract: 'micro.publication' }).schema));

const check = process.argv.includes('--check');
if (!check) fs.mkdirSync(out, { recursive: true });
for (const [path, content] of outputs) {
  if (fs.existsSync(path) && fs.readFileSync(path, 'utf8') === content) continue;
  console.log(path);
  if (check) process.exitCode = 1;
  else fs.writeFileSync(path, content);
}

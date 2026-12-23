// CLI だけが使う名前と経路の規則を生成する。
import fs from 'node:fs';
import { compileBehaviors, memorySource } from 'ssot-contracts';

const root = 'contracts/routing';
const out = process.argv[2] === '--out' ? process.argv[3] : 'src/generated/routing';
const files = Object.fromEntries(Array.from(fs.globSync(root + '/*.contract.yaml'), p => [p, fs.readFileSync(p, 'utf8')]));
const source = memorySource({ files, config: { contracts: [root], instances: [] } });
const report = await compileBehaviors(source, { out, lang: 'javascript' });
for (const { path } of report.files) {
  if (!/\/micro\..*\.(js|d\.ts)$/.test(path)) continue;
  const text = source.readText(path);
  if (fs.existsSync(path) && fs.readFileSync(path, 'utf8') === text) continue;
  if (process.argv.includes('--check')) {
    console.error(path);
    process.exitCode = 1;
  } else {
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path, text);
  }
}

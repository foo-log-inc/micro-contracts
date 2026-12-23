// リポジトリ直下で実行。利用者の schema に依存しない入力変換だけを事前生成する。
import Handlebars from 'handlebars';
import fs from 'node:fs';
import { dirname } from 'node:path';
import { build } from 'esbuild';
import { compileBehaviors, memorySource } from 'ssot-contracts';

const out = process.argv[2] === '--out' ? process.argv[3] : 'src/generated/input';
const check = process.argv.includes('--check');
const partials = {
  numeric: fs.readFileSync('contracts/input/numeric.hbs', 'utf8'),
  signed: String.raw`/^\s*-/.test(text) ? -n : n`,
  truth: 'text === "true"',
  falsity: 'text === "false"',
};
const files = {};
for (const name of ['coercion', 'text']) {
  const path = 'contracts/input/' + name + '.contract.yaml';
  const render = Handlebars.compile(fs.readFileSync(path + '.hbs', 'utf8'), { strict: true });
  files[path] = render({ typed: name === 'text' }, { partials });
}
const packages = { go: 'input', rust: 'crate::input', php: 'MicroContracts' };
const modules = {
  go: { 'textinput/gen.go': 'textinput/gen.go', 'inputvalue/gen.go': 'inputvalue/gen.go', 'ssotcheck/wire.go': 'ssotcheck/wire.go' },
  rust: { 'text.rs': 'text_input/gen.rs', 'gen.rs': 'input_value/gen.rs', 'ssotcheck.rs': 'ssotcheck/wire.rs' },
  python: { 'text_input.py': 'text_input/gen.py', 'gen.py': 'input_value/gen.py' },
  php: { 'TextInput.php': 'TextInput/gen.php', 'gen.php': 'InputValue/gen.php' },
};
const adapters = { go: 'input.go', rust: 'mod.rs', python: 'input.py', php: 'Input.php' };

function emit(path, text) {
  const file = out + '/' + path;
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return;
  if (check) {
    console.error(file);
    process.exitCode = 1;
  } else {
    fs.mkdirSync(dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
}

for (const lang of ['javascript', ...Object.keys(modules)]) {
  const source = memorySource({ files, config: { contracts: ['contracts/input'], instances: [] } });
  await compileBehaviors(source, { out: 'out', lang, package: packages[lang] });
  if (lang === 'javascript') {
    // Wire を含めて単体化し、生成アプリに生成器の依存を残さない。
    const result = await build({
      entryPoints: ['contracts/input/adapters/input.js'], bundle: true, format: 'esm', write: false,
      plugins: [{ name: 'input', setup(ctx) {
        ctx.onResolve({ filter: /micro\.(input|text)@/ }, args => ({ path: args.path, namespace: 'input' }));
        ctx.onLoad({ filter: /.*/, namespace: 'input' }, args => ({
          contents: source.readText('out/' + args.path.slice(2)), resolveDir: process.cwd(),
        }));
      } }],
    });
    emit('ts/input.js', result.outputFiles[0].text);
    continue;
  }
  // 検査ランタイムは利用者の型生成側の責務。入力変換が参照するモジュールだけを配置する。
  for (const [dest, src] of Object.entries(modules[lang])) emit(lang + '/' + dest, source.readText('out/' + src));
  const adapter = adapters[lang];
  if (lang === 'rust') {
    // 単体の入力変換には全操作を含める。静的サーバーは同じテンプレートで必要分だけを出す。
    const render = Handlebars.compile(fs.readFileSync('templates/rust/input.hbs', 'utf8'), { noEscape: true });
    emit('rust/mod.rs', render({ full: true, text: true, number: true, boolean: true }));
  } else {
    emit(lang + '/' + adapter, fs.readFileSync('contracts/input/adapters/' + adapter, 'utf8'));
  }
}

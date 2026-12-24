import { join } from 'node:path';
import { expect, it } from 'vitest';
import { projectApi } from '../../src/composition/api.js';
import { loadOpenAPISpec, processOverlays } from '../../src/index.js';
import { renderPreset } from '../../src/generator/preset.js';
import { resolveModuleConfig } from '../../src/types.js';

const root = join(import.meta.dirname, '../fixtures/context/preset');
const doc = loadOpenAPISpec(join(root, 'api.yaml'));
const applied = processOverlays(doc, { files: ['ov.yaml'] }, root);
const context = projectApi(applied.spec, 'example', applied.extensionInfo);

it.each(['python', 'php'] as const)('%s の本文とフックの型を標準の経路に出力する', async preset => {
  const { outputs } = resolveModuleConfig('example', { openapi: 'api.yaml', outputs: {
    backend: { preset, output: 'gen' },
  } });
  const files = new Map<string, string>();
  const plans = new Map();
  for (const output of outputs) {
    if (output.part !== 'validators') await renderPreset(output, context, root, (file, code) => files.set(file, code), plans);
  }
  if (preset === 'python') {
    const routes = files.get('gen/routes.py')!;
    const body = /def postSecure\(self, id: str, body: (\w+) \| None\)/.exec(routes)?.[1];
    expect(body).toBeDefined();
    const module = new RegExp('from \\.types\\.(\\w+)\\.gen import Self as ' + body + '\\b').exec(routes)?.[1];
    // 単位の module は、全部の型を宣言する 1 つの module（types）から取り込む。
    expect(files.get('gen/types/' + module + '/gen.py')).toBe('from ..types.gen import ' + body + ' as Self\n');
    const types = files.get('gen/types/types/gen.py')!;
    expect(types).toContain('TypedDict');
    expect(types).not.toMatch(/BehaviorError|EXPECTED_SPEC_VERSIONS|COMPONENT_NAMES_NATIVE|def /);
    expect(routes).not.toMatch(/isinstance\((?:id|x_key), str\)/);
    expect(files.get('gen/overlay.py')).toContain('request: Request, x_key: str');
    expect(routes).toContain('if media != "application/json":');
  } else {
    const routes = files.get('gen/routes.php')!;
    expect(routes).toMatch(/@param object\{.*title: string.*\}\|null \$body/);
    expect(routes).toContain('postSecure(string $id, object|null $body)');
    expect(routes).toContain('getExtra(string $id, int|float|null $injected');
    expect(files.get('gen/overlay.php')).toContain('first(string $xKey)');
    expect(routes).not.toContain('is_string($xKey)');
    expect(routes).toContain("if ($media !== 'application/json')");
  }
});

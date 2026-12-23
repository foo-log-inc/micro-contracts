import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { projectApi } from '../../src/composition/api.js';
import { planInputValidation } from '../../src/generator/preset.js';
import { paramIndex } from '../../src/generator/presetHelpers.js';
import { loadOpenAPISpec } from '../../src/generator/specLoader.js';

it('引数と再帰する本文を別々に解決し、型が確定した値だけ型情報を渡す', () => {
  const api = loadOpenAPISpec(join(import.meta.dirname, '../fixtures/context/preset/api.yaml'));
  const context = projectApi(api, 'test');
  const limit = context.routes.find(r => r.operationId === 'q')!.parameters.find(p => p.name === 'lim')!;
  const emit = vi.fn(() => 'condition');
  const { fieldChecks, requests } = planInputValidation(context, 'ts', emit);
  const id = paramIndex(limit, context);
  expect(fieldChecks[id].emit('lim', 'throw invalid()', 'integer')).toBe('condition');
  expect(emit).toHaveBeenCalledWith(
    expect.objectContaining({ $defs: { Limit: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER } } }),
    { lang: 'javascript', value: 'lim', invalid: 'throw invalid()', prefix: 'field' + id, knownType: 'integer', limit: expect.any(Function) },
  );
  const body = requests.find(r => r.op === 'postSecure')!.bodies[0];
  expect(body.media).toBe('application/json');
  body.emit('body', 'throw invalid()');
  expect(emit).toHaveBeenLastCalledWith(
    expect.objectContaining({ $ref: '#/$defs/Post', $defs: expect.objectContaining({ Post: expect.any(Object) }) }),
    { lang: 'javascript', value: 'body', invalid: 'throw invalid()', prefix: 'body0', limit: expect.any(Function) },
  );
});

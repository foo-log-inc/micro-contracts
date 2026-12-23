/**
 * Reading OpenAPI documents from disk.
 *
 * A spec may reference components held in another file, such as
 * `../../_shared/openapi/problem-details.yaml#/components/responses/NotFound`.
 * Every generator reads a component by its local name, so each component reached
 * through such a reference is brought into the spec's own `components` here, and
 * the reference rewritten to `#/components/<section>/<name>`. After loading, a
 * spec references nothing outside itself.
 *
 * Reading only the name off the end of the reference instead binds it to
 * whatever the spec happens to define under that name, or to nothing at all.
 */

import fs from 'fs';
import path from 'path';
import { composeDocuments, type CompositionSource } from '../generated/composition/bindings.js';
import yaml from 'js-yaml';
import type { OpenAPISpec, PathItem } from '../types.js';
import { collectReachableComponents, isReference, resolveComponent } from '../types.js';

/**
 * How the contract's YAML is read: as js-yaml reads YAML by default, except
 * that a value written like a date is the string it is written as. An OpenAPI
 * document holds JSON values, and JSON has no dates.
 */
const CONTRACT_SCHEMA = yaml.DEFAULT_SCHEMA.extend({
  implicit: [new yaml.Type('tag:yaml.org,2002:timestamp', { kind: 'scalar', resolve: () => false })],
});

/** Parse the YAML of a spec or an overlay. */
export function parseYaml(content: string): unknown {
  return yaml.load(content, { schema: CONTRACT_SCHEMA });
}

/** Parse a YAML or JSON document. */
function readDocument(filePath: string): unknown {
  const content = fs.readFileSync(filePath, 'utf-8');

  if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
    return parseYaml(content);
  } else if (filePath.endsWith('.json')) {
    return JSON.parse(content);
  }
  throw new Error(`Unsupported file format: ${filePath}`);
}

/** generate 中は入力文書とファイル属性だけを共有し、合成結果は操作ごとに作る。 */
export function documentSource() {
  const documents = new Map<string, unknown>();
  const realPaths = new Map<string, string>();
  const kinds = new Map<string, string>();
  const source: CompositionSource = {
    readDocuments(file) {
      if (!documents.has(file)) documents.set(file, readDocument(file));
      return [documents.get(file)];
    },
    resolve: (base, relative) => path.resolve(base, relative),
    realPath(file) {
      if (!realPaths.has(file)) realPaths.set(file, fs.realpathSync.native(file));
      return realPaths.get(file)!;
    },
    stat(file) {
      if (!kinds.has(file)) kinds.set(file, fs.statSync(file).isDirectory() ? 'directory' : 'file');
      return kinds.get(file)!;
    },
    list: directory => fs.readdirSync(directory, { withFileTypes: true }),
  };
  return {
    ...source,
    readOverlay(file: string, name: string) {
      if (!documents.has(file)) {
        if (!fs.existsSync(file)) throw new Error(`Overlay file not found: ${name} (resolved to ${file})`);
        documents.set(file, parseYaml(fs.readFileSync(file, 'utf-8')));
      }
      return documents.get(file);
    },
  };
}

// @implements FR-208, FR-209
export function composed(result: ReturnType<typeof composeDocuments>) {
  if ('errors' in result) {
    const { code, message, path: location } = result.errors[0];
    const component = code === 'ref-conflict' && message.match(/#?\/components\/([^/]+)\/([^\s/]+)/);
    const subject = component ? `components.${component[1]}.${component[2]}: ` : '';
    throw new Error(`${location}: ${code}: ${subject}${message}`);
  }
  const { value, findings } = result.documents[0];
  return { spec: value as unknown as OpenAPISpec, findings };
}

/**
 * Replace every path item that is a reference with the path item it stands
 * for, together with what is declared beside the reference, so that every
 * reader finds a path's operations under the path. The path items brought in
 * leave `components`: an operation, with its operationId, is held once.
 */
function resolvePathItems(spec: OpenAPISpec): void {
  const { pathItems, ...components } = spec.components ?? {};
  const reachedBefore = pathItems && collectReachableComponents([spec.paths, spec.webhooks], spec);

  for (const items of [spec.paths, spec.webhooks]) {
    for (const [apiPath, declared] of Object.entries(items ?? {})) {
      if (!isReference(declared)) continue;
      const { $ref, ...beside } = declared as { $ref: string } & PathItem;
      const target = resolveComponent<PathItem>({ $ref }, 'pathItems', spec, apiPath);
      const twice = Object.keys(beside).filter(key => key in target);
      if (twice.length > 0) {
        throw new Error(
          `${apiPath} declares ${twice.join(', ')} beside its $ref '${$ref}', which declares ` +
          `${twice.length === 1 ? 'it' : 'them'} too. Keep one of the declarations.`
        );
      }
      items![apiPath] = { ...structuredClone(target), ...beside };
    }
  }

  if (!reachedBefore) return;
  const reachedAfter = collectReachableComponents([{ ...spec, components: undefined }, components], spec);
  for (const name of Object.keys(pathItems ?? {})) {
    const pointer = `pathItems/${name}`;
    if (reachedBefore.has(pointer) && !reachedAfter.has(pointer)) delete pathItems![name];
  }
  if (pathItems && Object.keys(pathItems).length === 0) delete spec.components!.pathItems;
}

/**
 * Load an OpenAPI spec, with every component it references in another file
 * brought into its own `components`, and every path item in place under its path.
 */
export function loadOpenAPISpec(filePath: string): OpenAPISpec {
  return readSpec(filePath, documentSource());
}

export function readSpec(filePath: string, source: ReturnType<typeof documentSource>): OpenAPISpec {
  const file = path.resolve(filePath);
  if (!fs.existsSync(file)) throw new Error(`OpenAPI spec not found: ${file}`);
  const { spec } = composed(composeDocuments([0], file, source.readDocuments(file), source));
  if (spec.paths === undefined && spec.webhooks && spec.openapi?.startsWith('3.1.')) spec.paths = {};
  resolvePathItems(spec);
  return spec;
}

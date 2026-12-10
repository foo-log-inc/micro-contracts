/**
 * What the parts of an OpenAPI document reach through $ref, as the operation reached of foo.log.contracts.micro.reach gives it: the
 * closure of the Relation reaches of foo.log.contracts.micro.component (contracts/micro-component.contract.yaml), the one following of
 * $ref of micro-contracts; and the published document, made from what its published operations reach.
 */
import { generate } from 'ssot-contracts';
import { compiledBehaviors } from '../generated/behaviors/index.js';
import { publicSource, reachSource } from './source.js';

/** The components reached by each part and component of a document, by its position (the JSON Pointer tokens). */
interface Reached {
  /**
   * The components (as `<section>/<name>`) that the parts at `positions` reach through $ref, at any depth: a part is a
   * component, an operation, a parameter of a path item or of an operation, a request body or a response. A position
   * of no such part reaches nothing.
   */
  from(positions: readonly (readonly string[])[]): Set<string>;
}

/** What the parts of the OpenAPI document `spec` (a document already composed) reach through $ref. */
export async function reachedComponents(spec: unknown): Promise<Reached> {
  const report = await generate(reachSource(spec), { content: true }, { behaviors: compiledBehaviors });
  const [parts] = JSON.parse(report.files[0]!.content!) as { at: string; reached: string[] }[][];
  const byPosition = new Map(parts!.map((part) => [part.at, part.reached]));
  return {
    from(positions) {
      const reached = new Set<string>();
      for (const position of positions) {
        for (const at of byPosition.get(position.join('\n')) ?? []) {
          // A component is at components/<section>/<name>.
          const [, section, name] = at.split('\n');
          reached.add(`${section}/${name}`);
        }
      }
      return reached;
    },
  };
}

/**
 * The published document of the OpenAPI document `spec` (a document already composed), as the operation
 * publicDocument of foo.log.contracts.micro.reach makes it: its published operations, the tags they name and the components they reach,
 * every other member of the document kept in its place.
 */
export async function publicDocument<T>(spec: T): Promise<T> {
  const report = await generate(publicSource(spec), { content: true }, { behaviors: compiledBehaviors });
  const [output] = JSON.parse(report.files[0]!.content!) as { spec: T }[];
  return output!.spec;
}

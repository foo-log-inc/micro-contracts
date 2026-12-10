/**
 * What the templates of a module read of the operations of its OpenAPI document: the output of the operation
 * templateContext of foo.log.contracts.micro.template (contracts/micro-template.contract.yaml), run on the document with the overlays
 * laid over it placed at x-micro-contracts-template.
 */
import { generate } from 'ssot-contracts';
import { compiledBehaviors } from '../generated/behaviors/index.js';
import { KeptByText } from './kept.js';
import { templateSource, jsonValue } from './source.js';

/** An overlay laid over the document, as templateContext reads it. */
export interface TemplateOverlay {
  name: string;
  marker?: string;
  /** The operations it was laid over */
  appliesTo: Array<{ path: string; method: string }>;
  /** The parameters it injects, as they resolve, each with the TypeScript type of its value */
  parameters: Array<{ name?: unknown; in?: unknown; tsType: string; required: boolean }>;
}

/**
 * The output of templateContext (its JSON text) for the documents read last, by the JSON text of the document: the
 * templates of the outputs of a module and its service interfaces read the same document in turn. The text is parsed
 * for each caller, so that a caller that changes the value it is given changes no other.
 */
const contents = new KeptByText<Promise<string>>(8);

/**
 * What the templates read of the operations of the OpenAPI document `spec` (already composed), with the overlays
 * `overlays` laid over it, and its screens for the document of a screen module (`screen`): the output of
 * templateContext, with the service interfaces of the published operations only (`publicOnly`). Throws the error of
 * the first route (then screen) that cannot be read.
 */
export async function templateOperations<T>(spec: unknown, overlays: TemplateOverlay[], screen: boolean, publicOnly: boolean): Promise<T> {
  const document = { ...(jsonValue(spec) as object), 'x-micro-contracts-template': { overlays, screen, publicOnly } };
  const text = JSON.stringify(document);
  const content = await contents.of(text, () =>
    generate(templateSource(JSON.parse(text)), { content: true }, { behaviors: compiledBehaviors }).then((report) => report.files[0]!.content!),
  );
  const [{ error, ...output }] = JSON.parse(content) as ({ error: string } & T)[];
  if (error !== '') throw new Error(error);
  return output as T;
}

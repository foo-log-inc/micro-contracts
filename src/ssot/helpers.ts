/**
 * The helpers of the templates of micro-contracts (the templates a project configures, and those of templates/), given
 * to every run of generate (src/ssot/write.ts) besides the standard helpers of ssot-contracts. They are the helpers of
 * the template API of micro-contracts that ssot-contracts does not have, and the names micro-contracts has always given
 * to a standard helper. A helper of micro-contracts whose meaning differs from the standard helper of its name
 * (camelCase, pascalCase, snakeCase, capitalize, join) is the standard helper.
 */
import type { Helper } from 'ssot-contracts/render';
import { standardHelpers } from 'ssot-contracts/render';
import { getRefName } from '../types.js';
import { commentText, overlayTypeName } from './naming.js';

/** An event as the template context gives it (screenEvent, and the event of a link, an action or an interaction). */
interface ContextEvent {
  event?: unknown;
}

/** A screen as the template context gives it: what hasEvent reads. */
interface ContextScreen {
  screenEvent?: unknown;
  links?: ContextEvent[];
  actions?: ContextEvent[];
  interactions?: ContextEvent[];
}

export const TEMPLATE_HELPERS: Readonly<Record<string, Helper>> = {
  // The names micro-contracts has always given to a standard helper.
  length: standardHelpers.size!,
  includes: standardHelpers.contains!,
  uppercase: standardHelpers.upper!,
  lowercase: standardHelpers.lower!,
  // Text from the spec inside a generated comment: {{comment summary}}
  comment: (text: unknown) => (typeof text === 'string' ? commentText(text) : text),
  // The stem of the type names generated for an overlay ({{overlayTypeName name}}OverlayInput)
  overlayTypeName: (name: unknown) => overlayTypeName(name as string),
  // The component name of a reference; no reference, no name
  refName: (ref: unknown) => (typeof ref === 'string' && ref ? getRefName(ref) : ''),
  // Whether a screen fires an event: on view, or on a link, an action or an interaction
  hasEvent: (screen: unknown) => {
    const s = screen as ContextScreen | undefined;
    return !!(s?.screenEvent || s?.links?.some((l) => l.event) || s?.actions?.some((a) => a.event) || s?.interactions?.some((i) => i.event));
  },
  // The parameters of an event as a TypeScript signature: an integer is a number
  eventParamsSignature: (params: unknown) => {
    if (!params) return '';
    return Object.entries(params as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${v === 'integer' ? 'number' : v}`)
      .join(', ');
  },
};

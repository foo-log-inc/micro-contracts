/**
 * The one place that turns violations of a Contract (src/ssot/index.ts) into the errors micro-contracts reports.
 * The messages are those of the loaders the Contracts replaced: the Contracts carry the migration hints and the
 * explanations (`x-ssot-violation` messages), and this module adds the subject the message is about.
 */
import { ResolveError, type ValidateReport } from 'ssot-contracts';
import type { CheckViolation } from 'ssot-contracts/check';
import type { LintError } from '../types.js';

/** The member names of a JSON Pointer (RFC 6901), unescaped (`/paths/~1users/get` → `/users`, `get`). */
export function pointerTokens(pointer: string): string[] {
  return pointer
    .split('/')
    .slice(1)
    .map((token) => token.replace(/~1/g, '/').replace(/~0/g, '~'));
}

/** The member names of a JSON Pointer, joined by `.` (`/modules/bff/server` → `modules.bff.server`). */
function dotted(pointer: string): string {
  return pointerTokens(pointer).join('.');
}

/** A member name as a token of a JSON Pointer (RFC 6901). */
function escape(name: string): string {
  return name.replace(/~/g, '~0').replace(/\//g, '~1');
}

const KEY_CODES = new Set(['unknown-key', 'removed-key']);

function errors(violations: CheckViolation[]): CheckViolation[] {
  return violations.filter((v) => v.severity === 'error');
}

function list(items: string[]): string {
  return items.map((item) => `  - ${item}`).join('\n');
}

/**
 * The error for the violations of a project configuration (foo.log.contracts.micro.config), or undefined when it has none: the keys
 * the format does not have (a removed key with what to use instead), then any other value the format rejects.
 */
export function configError(violations: CheckViolation[]): Error | undefined {
  const found = errors(violations);
  const keys = found.filter((v) => v.code !== undefined && KEY_CODES.has(v.code));
  const values = found.filter((v) => !keys.includes(v));
  const sections: string[] = [];
  if (keys.length > 0) {
    const items = keys.map((v) => (v.code === 'removed-key' ? `${dotted(v.path ?? '')} (${v.reason})` : dotted(v.path ?? '')));
    sections.push(`Unknown configuration ${keys.length === 1 ? 'key' : 'keys'}:\n${list(items)}`);
  }
  if (values.length > 0) {
    const items = values.map((v) => `${dotted(v.path ?? '') || '(the configuration)'}: ${v.reason}`);
    sections.push(`Invalid configuration ${values.length === 1 ? 'value' : 'values'}:\n${list(items)}`);
  }
  return sections.length > 0 ? new Error(sections.join('\n')) : undefined;
}

/**
 * The error for the violations of the guardrails configuration at `file` (foo.log.contracts.micro.guardrails), or undefined when it has
 * none. A configuration that is not a mapping is the whole message; a violation inside one is listed under it.
 */
export function guardrailsError(file: string, violations: CheckViolation[]): Error | undefined {
  const found = errors(violations);
  if (found.length === 0) return undefined;
  const inside = found.filter((v) => v.path);
  return new Error(
    `Invalid guardrails config: ${file}` + (inside.length > 0 ? `\n${list(inside.map((v) => `${dotted(v.path!)}: ${v.reason}`))}` : ''),
  );
}

/**
 * The error for the violations of the action `index` of the overlay `file` (foo.log.contracts.micro.overlay), or undefined when it has
 * none: the action keys nothing reads (in the order of the action), then the first x-micro-contracts-* extension it
 * injects that nothing reads (in the order of its update).
 */
export function overlayActionError(
  file: string,
  index: number,
  action: Record<string, unknown>,
  violations: CheckViolation[],
): Error | undefined {
  const at = `/actions/${index}`;
  const own = errors(violations).filter((v) => v.path?.startsWith(`${at}/`));
  const reported = (code: string, pointer: string) => own.find((v) => v.code === code && v.path === pointer);

  const keys = Object.keys(action).filter((key) => reported('unsupported-action-key', `${at}/${escape(key)}`));
  if (keys.length > 0) {
    const { reason } = reported('unsupported-action-key', `${at}/${escape(keys[0])}`)!;
    return new Error(`Overlay '${file}' has unsupported action ${keys.length === 1 ? 'key' : 'keys'}: ${keys.join(', ')}. ${reason}`);
  }
  const update = action.update !== null && typeof action.update === 'object' ? Object.keys(action.update) : [];
  const key = update.find((name) => reported('unsupported-extension', `${at}/update/${escape(name)}`));
  if (key !== undefined) {
    const { reason } = reported('unsupported-extension', `${at}/update/${escape(key)}`)!;
    return new Error(`Overlay '${file}' injects '${key}', which nothing reads. ${reason}`);
  }
  const other = own[0];
  return other ? new Error(`Overlay '${file}' is invalid at ${other.path}: ${other.reason}`) : undefined;
}

/**
 * The error for the violations of the overlay `file` outside its actions (the document itself, its info and the list
 * of actions), or undefined when it has none.
 */
export function overlayError(file: string, violations: CheckViolation[]): Error | undefined {
  const other = errors(violations).find((v) => !/^\/actions\/\d+\//.test(v.path ?? ''));
  return other ? new Error(`Overlay '${file}' is invalid at ${other.path || '(the document)'}: ${other.reason}`) : undefined;
}

/**
 * The error for the violations of the module `name` (foo.log.contracts.micro.module), composed with the defaults it inherits, or
 * undefined when it has none: an output that names no file or no template, the first in the order of `outputs`
 * (the order the module declares them in).
 */
export function moduleError(name: string, outputs: string[], violations: CheckViolation[]): Error | undefined {
  const found = errors(violations);
  if (found.length === 0) return undefined;
  const at = (v: CheckViolation) => outputs.findIndex((id) => v.path === `/outputs/${escape(id)}`);
  const output = found
    .filter((v) => v.kind === 'invariant' && at(v) >= 0)
    .sort((a, b) => at(a) - at(b))[0];
  if (output) {
    const id = outputs[at(output)];
    return new Error(
      `outputs.${id} for module '${name}' is ${output.reason}. ` +
        `Set it under defaults.outputs.${id} or modules.${name}.outputs.${id}, or disable it with enabled: false.`,
    );
  }
  const [first] = found;
  return new Error(`Module '${name}' is invalid at ${first.path || '(the module)'}: ${first.reason}`);
}

/** The message of a collision of two overlays (the reason ssot-contracts gives: where, and which overlays). */
export function overlayCollision(reason: string): string {
  return `Overlay collision: ${reason}`;
}

/**
 * The error for `error`, thrown while the overlays were laid over an OpenAPI document: a collision of two overlays
 * under the policy error, as an overlay collision; any other error (a $ref of an overlay that cannot be brought in)
 * as it is.
 */
export function overlayLayError(error: unknown): unknown {
  if (error instanceof ResolveError && error.errors.every((e) => e.code === 'overlay-collision')) {
    return new Error(error.errors.map((e) => overlayCollision(e.message)).join('\n'));
  }
  return error;
}

/** The Contracts of the lint: the codes of their invariants are the codes a lint reports. */
const LINT_CONTRACTS = new Set(['foo.log.contracts.micro.lint@1.0.0', 'foo.log.contracts.micro.service-lint@1.0.0']);

/** Where the lint places the object its Contract describes, in the document it checks (src/ssot/lint.ts). */
const LINT_AT = '/x-micro-contracts-lint';

/**
 * Where a finding of the lint is, by its position (the position of the operation, of the element of its
 * x-interactions or of the link whose x-event it is about, or of the entry of required of a component schema): the
 * location shown to the reader (`GET /users`, `components/schemas/User`) and the path of the lint error
 * (`/users`, `/users.x-interactions[0]`, `/users.responses.200.links.next`).
 */
function lintPlace(pointer: string): { location: string; path?: string } {
  const [section, name, method, ...rest] = pointerTokens(pointer.slice(LINT_AT.length));
  if (section === 'components') return { location: `components/${name}/${method}` };
  const location = `${method!.toUpperCase()} ${name}`;
  if (rest.length === 0) return { location, path: name };
  if (rest[0] === 'x-interactions') return { location, path: `${name}.x-interactions[${rest[1]}]` };
  return { location, path: [name, ...rest].join('.') };
}

/**
 * The result of the lint for the violations `violations` of its Contracts (foo.log.contracts.micro.lint, foo.log.contracts.micro.service-lint) and
 * whether they make it valid (`valid`: no error, and no warning under --strict). Each violation of an invariant is a
 * lint error or warning with the code of the invariant; any other violation means the lint did not run as its
 * Contracts declare, and is an error.
 */
export function lintResult(violations: ValidateReport['violations'], valid: boolean): { errors: LintError[]; warnings: LintError[]; valid: boolean } {
  const other = violations.filter((v) => !(v.kind === 'invariant' && v.code !== undefined && LINT_CONTRACTS.has(v.contract ?? '')));
  if (other.length > 0) {
    throw new Error(`The lint could not check the OpenAPI document:\n${list(other.map((v) => `${v.path || '(the document)'}: ${v.reason}`))}`);
  }
  const found = violations.map((v) => ({
    type: v.severity === 'warning' ? ('warning' as const) : ('error' as const),
    code: v.code!,
    message: v.reason,
    ...lintPlace(v.path ?? ''),
  }));
  return { errors: found.filter((e) => e.type === 'error'), warnings: found.filter((e) => e.type === 'warning'), valid };
}

/**
 * The dependencies the modules name but their OpenAPI documents do not declare, for the violations of
 * foo.log.contracts.micro.module-dependencies (its invariant dependsOnDeclared: each at /modules/<name>/dependsOn/<index>, the
 * dependency as the reason). Any other violation means the dependencies could not be read, and is an error.
 */
export function undeclaredDependencies(violations: ValidateReport['violations']): { module: string; dependency: string }[] {
  const other = violations.filter((v) => v.code !== 'DEPENDS_ON_UNDECLARED');
  if (other.length > 0) {
    throw new Error(`The dependencies of the modules could not be read:\n${list(other.map((v) => `${v.path || '(the configuration)'}: ${v.reason}`))}`);
  }
  return violations.map((v) => ({ module: pointerTokens(v.path ?? '')[1]!, dependency: v.reason }));
}

/** The messages of the failures of a template a project configures: no file to read at `file`, or the error `message` of Handlebars. */
export interface TemplateWording {
  missing(file: string): string;
  failed(message: string): string;
}

/** The prefix ssot-contracts gives the error of a rendering by the Handlebars Engine, before the error itself. */
const HANDLEBARS_FAILED = "RENDER_FAILED: the Engine 'handlebars' failed: ";

/**
 * The error for `error`, thrown by generate while it rendered the template at `file` (an absolute path), in the words
 * of `wording`: the file that cannot be read, or the error of Handlebars (a template that cannot be parsed, a helper
 * that is not registered, a helper that throws). Any other error is not a failure of the template, and is as it is.
 */
export function templateError(file: string, error: unknown, wording: TemplateWording): unknown {
  if (!(error instanceof ResolveError) || error.errors.length !== 1) return error;
  const [{ code, message }] = error.errors;
  if (code === 'render-resource-not-found') return new Error(wording.missing(file));
  if (code === 'render-render-failed' && message.startsWith(HANDLEBARS_FAILED)) return new Error(wording.failed(message.slice(HANDLEBARS_FAILED.length)));
  return error;
}

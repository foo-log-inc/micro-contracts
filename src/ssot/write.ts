/**
 * The writing of the files of a run: every file micro-contracts writes (generate and init) is the output of a generate
 * binding of ssot-contracts, with a Renderer Contract of renderers/ (and its template of templates/), and what became
 * of each file is the state the report of generate gives. This is the one place that writes a file of a project.
 */
import { generate } from 'ssot-contracts';
import { compiledBehaviors } from '../generated/behaviors/index.js';
import { templates } from '../generated/behaviors/documents.js';
import path from 'path';
import { EMBEDDED, PROJECT_RENDERER, projectRenderer, sourcePath, type OutputPlan } from './config.js';
import { templateError, type TemplateWording } from './diagnostics.js';
import { TEMPLATE_HELPERS } from './helpers.js';
import { outputsSource } from './source.js';

export { templateText } from './source.js';

/**
 * What a run of generate is given: the compiled Behaviors, the helpers of the templates (src/ssot/helpers.ts) and the
 * templates of the embedded Renderer Contracts precompiled at build time (documents.js).
 */
const RUNTIME = { behaviors: compiledBehaviors, helpers: TEMPLATE_HELPERS, templates };

/** A file a run writes: where, its Renderer Contract (a file of renderers/) and its input, and whether a file that exists is kept. */
interface OutputFile extends OutputPlan {
  input: unknown;
}

/** What became of a file: written (made, or its content changed), or unchanged (the same content, or a file kept). */
type OutputState = 'written' | 'unchanged';

/**
 * Write the files `files`, each rendered by its Renderer Contract. Every file is rendered before any is written: a file
 * that cannot be rendered writes none. A file of the same content is not written again, and with `keep` a file that
 * exists is left as it is. Returns what became of each file, in the order of `files`.
 */
async function writeOutputs(files: OutputFile[]): Promise<OutputState[]> {
  if (files.length === 0) return [];
  const report = await generate(outputsSource(files), {}, RUNTIME);
  const states = new Map(report.files.map((file) => [file.path, file.status]));
  return files.map((file) => states.get(sourcePath(file.file)) as OutputState);
}

/**
 * The content of each of `inputs` rendered by the Renderer Contract `renderer` (a file of renderers/, or of `renderers`,
 * the Renderer Contracts placed by the run), nothing written: a value a Renderer Contract makes that another one writes
 * (the YAML of an OpenAPI document under its header), and the content of a template a project configures.
 */
export async function renderOutputs(renderer: string, inputs: unknown[], renderers: Record<string, unknown> = {}): Promise<string[]> {
  if (inputs.length === 0) return [];
  const files = inputs.map((input, index) => ({ file: `${RENDERED}/${index}`, renderer, input }));
  const report = await generate(outputsSource(files, renderers), { content: true }, RUNTIME);
  const contents = new Map(report.files.map((file) => [file.path, file.content]));
  return files.map((file) => contents.get(sourcePath(file.file))!);
}

/**
 * The contents of the template `template` that a project configures (absolute, or relative to the working directory),
 * rendered from each of `inputs` by its Renderer Contract (projectRenderer: its values escaped as HTML, or not). Throws what
 * the template failed with, in the words of `wording` (templateError): its file that cannot be read, or the error of
 * Handlebars.
 */
export async function renderTemplateFile(template: string, inputs: unknown[], escape: boolean, wording: TemplateWording): Promise<string[]> {
  try {
    return await renderOutputs(PROJECT_RENDERER, inputs, { [PROJECT_RENDERER]: projectRenderer(template, escape) });
  } catch (error) {
    throw templateError(path.resolve(template), error, wording);
  }
}

/** Where renderOutputs places what it renders (no file of the disk is there, and nothing is written). */
const RENDERED = `${EMBEDDED}/rendered`;

/** A step of a run: a line it prints, or a file it writes with the lines what became of it prints. */
type Step = { line: string } | { file: OutputFile; print: (state: OutputState) => string[] };

/**
 * The lines a run prints and the files it writes, in their order: a file is printed by what became of it. The files
 * are written together (writeOutputs) when the run has made them all; a run that fails before prints its lines and
 * writes no file.
 */
export class WritePlan {
  private readonly steps: Step[] = [];

  /** Print `text` (a line of standard output) at this step. */
  line(text: string): void {
    this.steps.push({ line: text });
  }

  /** Write `file` at this step, printing the lines `print` gives for what became of it. */
  file(file: OutputFile, print: (state: OutputState) => string[]): void {
    this.steps.push({ file, print });
  }

  /** Write the files, then print every line in order. A file that cannot be written prints the lines and writes none. */
  async write(): Promise<void> {
    const files = this.steps.flatMap((step) => ('file' in step ? [step.file] : []));
    let states: OutputState[];
    try {
      states = await writeOutputs(files);
    } catch (error) {
      this.printLines();
      throw error;
    }
    let next = 0;
    for (const step of this.steps) {
      if ('line' in step) console.log(step.line);
      else for (const line of step.print(states[next++]!)) console.log(line);
    }
  }

  /** Print the lines of the steps so far, no file written: the run failed before it wrote. */
  printLines(): void {
    for (const step of this.steps) if ('line' in step) console.log(step.line);
  }
}

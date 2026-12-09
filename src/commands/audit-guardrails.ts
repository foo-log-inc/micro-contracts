import { buildAuditGuardrailsContext } from "../agents/context-builder.js";
import {
  runAgentTask,
  TASK_IDS,
  computeExitCode,
  formatResult,
  writeOutput,
} from "../agents/index.js";
import type { AuditConfig, AuditOptions, ReportFormat } from "../agents/index.js";

interface CommandAuditGuardrailsOptions {
  config?: string;
  guardrails?: string;
  adapter?: string;
  model?: string;
  showPrompt?: boolean;
  failOn?: "warning" | "error" | "critical";
  output?: string;
  reportFormat?: ReportFormat;
  logFile?: string;
}

export async function commandAuditGuardrails(opts: CommandAuditGuardrailsOptions): Promise<void | string> {
  const context = await buildAuditGuardrailsContext(opts.config, opts.guardrails);

  if (opts.showPrompt) return context;

  const auditConfig: AuditConfig = {
    // The contract requires --adapter unless --show-prompt is given (constraints.requiredOneOf).
    adapter: opts.adapter!,
    model: opts.model,
  };

  const auditOpts: AuditOptions = {
    failOn: opts.failOn,
    logFile: opts.logFile,
  };

  const result = await runAgentTask(
    context,
    TASK_IDS.auditGuardrails,
    auditConfig,
    auditOpts,
  );

  const content = formatResult(result, opts.reportFormat ?? "text");
  await writeOutput(content, opts.output);

  const exitCode = computeExitCode(result, auditOpts);
  if (exitCode !== 0) process.exit(exitCode);
}

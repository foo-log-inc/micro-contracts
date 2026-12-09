import { describe, it, expect, vi, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { commandAuditOpenapi } from "../../src/commands/audit-openapi.js";
import { commandReviewPublished } from "../../src/commands/review-published.js";
import { commandProposeOverlays } from "../../src/commands/propose-overlays.js";
import { commandAuditGuardrails } from "../../src/commands/audit-guardrails.js";
import { handlers } from "../../src/cli/handlers.js";
import { createProgram } from "../../src/generated/program.js";
import { VERSION } from "../../src/version.js";

const examplesDir = resolve(import.meta.dirname, "../../examples");
const configPath = resolve(examplesDir, "micro-contracts.config.yaml");
const guardrailsPath = resolve(examplesDir, "micro-contracts.guardrails.yaml");

describe("commandAuditOpenapi --show-prompt", () => {
  it("returns context string without calling LLM", async () => {
    const result = await commandAuditOpenapi({
      config: configPath,
      showPrompt: true,
    });

    expect(typeof result).toBe("string");
    expect(result).toContain("# OpenAPI Design Audit Request");
    expect(result).toContain("## Module:");
  });

  it("filters by module when specified", async () => {
    const result = await commandAuditOpenapi({
      config: configPath,
      module: "core",
      showPrompt: true,
    });

    expect(result).toContain("## Module: core");
    expect(result).not.toContain("## Module: billing");
  });
});

describe("commandReviewPublished --show-prompt", () => {
  it("returns context string without calling LLM", async () => {
    const result = await commandReviewPublished({
      config: configPath,
      showPrompt: true,
    });

    expect(typeof result).toBe("string");
    expect(result).toContain("# Published API Review Request");
  });
});

describe("commandProposeOverlays --show-prompt", () => {
  it("returns context string without calling LLM", async () => {
    const result = await commandProposeOverlays({
      config: configPath,
      showPrompt: true,
    });

    expect(typeof result).toBe("string");
    expect(result).toContain("# Overlay Proposal Request");
    expect(result).toContain("## Existing Overlays");
  });
});

describe("commandAuditGuardrails --show-prompt", () => {
  it("returns context string without calling LLM", async () => {
    const result = await commandAuditGuardrails({
      config: configPath,
      guardrails: guardrailsPath,
      showPrompt: true,
    });

    expect(typeof result).toBe("string");
    expect(result).toContain("# Guardrails Coverage Audit Request");
  });
});

// cli-contract.yaml declares exit code 3 for the LLM commands as "Input validation failed (config not found,
// spec invalid)", with the reason on stderr, and 1 as an unexpected error.
describe("the LLM command handlers end an invalid input with exit code 3", () => {
  class Exit extends Error {
    constructor(readonly code: number | string | null | undefined) {
      super(`process.exit(${code})`);
    }
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Runs a handler: the exit code it ends with, and what it writes to stderr. */
  async function run(handler: () => Promise<unknown>): Promise<{ exitCode: unknown; stderr: string }> {
    vi.spyOn(process, "exit").mockImplementation((code) => {
      throw new Exit(code);
    });
    const stderr: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      stderr.push(args.join(" "));
    });
    try {
      await handler();
      return { exitCode: undefined, stderr: stderr.join("\n") };
    } catch (err) {
      if (err instanceof Exit) return { exitCode: err.code, stderr: stderr.join("\n") };
      throw err;
    }
  }

  const options = { failOn: "error", reportFormat: "text", showPrompt: false };
  const llmHandlers: [string, (config: string) => Promise<unknown>][] = [
    ["audit-openapi", (config) => handlers.auditOpenapi({ ...options, config }, { ...options, config })],
    ["review-published", (config) => handlers.reviewPublished({ ...options, config }, { ...options, config })],
    ["propose-overlays", (config) => handlers.proposeOverlays({ ...options, config }, { ...options, config })],
    ["audit-guardrails", (config) => handlers.auditGuardrails({ ...options, config }, { ...options, config })],
  ];

  it.each(llmHandlers)("%s: a config that does not exist", async (_name, handler) => {
    const missing = resolve(examplesDir, "nosuch.config.yaml");
    const { exitCode, stderr } = await run(() => handler(missing));
    expect(exitCode).toBe(3);
    expect(stderr).toBe(`Config file not found: ${missing}`);
  });

  // audit-guardrails reads the config without the modules.
  it.each(llmHandlers.filter(([name]) => name !== "audit-guardrails"))(
    "%s: a config without modules",
    async (_name, handler) => {
      const dir = mkdtempSync(join(tmpdir(), "llm-command-config-"));
      try {
        const config = join(dir, "micro-contracts.config.yaml");
        writeFileSync(config, "openapi: spec/openapi.yaml\n");
        const { exitCode, stderr } = await run(() => handler(config));
        expect(exitCode).toBe(3);
        expect(stderr).toBe("Config must be a multi-module config with modules defined.");
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );

  it.each(llmHandlers)("%s: a config that is not valid YAML", async (_name, handler) => {
    const dir = mkdtempSync(join(tmpdir(), "llm-command-config-"));
    try {
      const config = join(dir, "micro-contracts.config.yaml");
      writeFileSync(config, "modules: [unclosed\n");
      const { exitCode, stderr } = await run(() => handler(config));
      expect(exitCode).toBe(3);
      expect(stderr).toMatch(new RegExp(`^Cannot read config ${config.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: \\S`));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("audit-guardrails: a guardrails config given that does not exist", async () => {
    const missing = resolve(examplesDir, "nosuch.guardrails.yaml");
    const { exitCode, stderr } = await run(() =>
      handlers.auditGuardrails(
        { ...options, config: configPath, guardrails: missing },
        { ...options, config: configPath, guardrails: missing },
      ),
    );
    expect(exitCode).toBe(3);
    expect(stderr).toBe(`Cannot read guardrails config: Guardrails config not found: ${missing}`);
  });

  // audit-guardrails does not read the specs.
  it.each(llmHandlers.filter(([name]) => name !== "audit-guardrails"))(
    "%s: a spec that is not valid YAML",
    async (_name, handler) => {
      const dir = mkdtempSync(join(tmpdir(), "llm-command-config-"));
      try {
        const config = join(dir, "micro-contracts.config.yaml");
        const spec = join(dir, "core.yaml");
        writeFileSync(config, "modules:\n  core:\n    openapi: core.yaml\n");
        writeFileSync(spec, "openapi: 3.0.3\npaths: {a: [\n");
        const { exitCode, stderr } = await run(() => handler(config));
        expect(exitCode).toBe(3);
        expect(stderr).toMatch(new RegExp(`^Cannot read OpenAPI spec ${spec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: \\S`));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );
});

// foo-log-inc/micro-contracts#215 (the default adapter mock failed with exit code 1 whatever the input) and #216
// (--adapter gemini, which the contract offered, always ended with exit code 12): an LLM command names its adapter,
// claude or openai, or asks for its prompt (--show-prompt); the contract refuses any other invocation.
describe("the LLM commands take --adapter claude or openai, or --show-prompt", () => {
  class Exit extends Error {
    constructor(readonly code: number | string | null | undefined) {
      super(`process.exit(${code})`);
    }
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Runs the CLI as bin/micro-contracts does: the exit code it ends with, and what it writes to stderr. */
  async function cli(args: string[]): Promise<{ exitCode: unknown; stderr: string }> {
    vi.spyOn(process, "exit").mockImplementation((code) => {
      throw new Exit(code);
    });
    const stderr: string[] = [];
    vi.spyOn(process.stderr, "write").mockImplementation((chunk: string | Uint8Array) => {
      stderr.push(String(chunk));
      return true;
    });
    vi.spyOn(console, "error").mockImplementation((...messages: unknown[]) => {
      stderr.push(messages.join(" "));
    });
    vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    try {
      await createProgram(handlers, VERSION).parse(["node", "micro-contracts", ...args]);
      return { exitCode: undefined, stderr: stderr.join("") };
    } catch (err) {
      if (err instanceof Exit) return { exitCode: err.code, stderr: stderr.join("") };
      throw err;
    }
  }

  const commands = ["audit-openapi", "review-published", "propose-overlays", "audit-guardrails"];

  it.each(commands)("%s without --adapter or --show-prompt is refused before the handler", async (command) => {
    const { exitCode, stderr } = await cli([command, "-c", configPath]);
    expect(exitCode).toBe(1);
    expect(stderr).toContain("--adapter");
  });

  it.each(commands.flatMap((command) => [[command, "mock"], [command, "gemini"]]))(
    "%s --adapter %s is refused before the handler",
    async (command, adapter) => {
      const { exitCode, stderr } = await cli([command, "-c", configPath, "--adapter", adapter]);
      expect(exitCode).toBe(1);
      expect(stderr).toContain("--adapter");
      expect(stderr).not.toContain("Unknown adapter");
    },
  );

  it.each(commands)("%s --show-prompt writes the prompt without an adapter", async (command) => {
    const { exitCode } = await cli([command, "-c", configPath, "--show-prompt"]);
    expect(exitCode).toBeUndefined();
  });
});

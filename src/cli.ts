#!/usr/bin/env node

import { createProgram, type CommandHandlers } from './generated/program.js';
import { VERSION } from './version.js';

/**
 * The handlers of the commands (src/cli/handlers.ts), loaded when the program runs a command: an invocation the
 * program answers itself (--version, --help, an error of the arguments) loads none of the modules that process a
 * command (ssot-contracts, the Behaviors of the Contracts, the templates, the agents).
 */
const handlers = new Proxy({} as CommandHandlers, {
  get: (_target, name) => async (...args: unknown[]) => {
    const loaded = (await import('./cli/handlers.js')).handlers as unknown as Record<PropertyKey, (...a: unknown[]) => unknown>;
    return loaded[name]!(...args);
  },
});

await createProgram(handlers, VERSION).parse(process.argv);

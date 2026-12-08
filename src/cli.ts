#!/usr/bin/env node

import { createProgram } from './generated/program.js';
import { handlers } from './cli/handlers.js';
import { VERSION } from './version.js';

await createProgram(handlers, VERSION).parse(process.argv);

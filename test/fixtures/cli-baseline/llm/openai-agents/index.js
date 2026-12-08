// Stand-in for the OpenAI Agents SDK, used by the CLI baseline (scripts/cli-baseline.ts).
// The openai adapter of agent-contracts-runtime constructs an `Agent` and calls `run`; every run
// answers with the content of the file CLI_BASELINE_LLM_RESPONSE names.
import { readFileSync } from 'node:fs';

export class Agent {
  constructor(options) {
    this.options = options;
  }
}

let turn = 0;

export async function run() {
  turn += 1;
  return {
    finalOutput: readFileSync(process.env.CLI_BASELINE_LLM_RESPONSE, 'utf8'),
    lastResponseId: `cli-baseline-${turn}`,
  };
}

import type { ExternalInsight, InsightQuery, InsightProvider } from "agent-contracts-analyzer";
import type * as Public from "../src/generated/insight.js";
import type { MicroContractsInsightProvider } from "../src/external/insight-provider.js";

type Conforms<Base, Actual extends Base> = Actual;
export type ProviderContract = [
  Conforms<ExternalInsight, Public.ExternalInsight>,
  Conforms<Public.ExternalInsight, ExternalInsight>,
  Conforms<InsightQuery, Public.InsightQuery>,
  Conforms<Public.InsightQuery, InsightQuery>,
  Conforms<InsightProvider, MicroContractsInsightProvider>,
];

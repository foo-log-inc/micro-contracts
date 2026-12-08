/**
 * Stats Service API Interface
 * Auto-generated from OpenAPI specification
 * DO NOT EDIT MANUALLY
 */

import type {
  Stats_getStatsInput,
  Stats_getStatsResponse,
} from '../schemas/types.js';

export interface StatsServiceApi {
  /**
   * GET /stats
   * @internal Not included in public contract
   */
  getStats(input: Stats_getStatsInput): Promise<Stats_getStatsResponse>;

}
/**
 * Health Service API Interface
 * Auto-generated from OpenAPI specification
 * DO NOT EDIT MANUALLY
 */

import type {
  Health_getHealthInput,
  Health_getHealthResponse,
} from '../schemas/types.js';

export interface HealthServiceApi {
  /**
   * GET /health
   * @internal Not included in public contract
   */
  getHealth(input: Health_getHealthInput): Promise<Health_getHealthResponse>;

}
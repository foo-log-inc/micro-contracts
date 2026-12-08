/**
 * A Service API Interface
 * Auto-generated from OpenAPI specification
 * DO NOT EDIT MANUALLY
 */

import type {
  A_getInput,
} from '../schemas/types.js';

export interface AServiceApi {
  /**
   * GET /a
   * @internal Not included in public contract
   */
  get(input: A_getInput): Promise<void>;

}
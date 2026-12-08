/**
 * Item Service API Interface
 * Auto-generated from OpenAPI specification
 * DO NOT EDIT MANUALLY
 */

import type {
  Item_getItemsInput,
} from '../schemas/types.js';

export interface ItemServiceApi {
  /**
   * GET /items
   * @internal Not included in public contract
   */
  getItems(input: Item_getItemsInput): Promise<void>;

}
/**
 * Order Service API Interface
 * Auto-generated from OpenAPI specification
 * DO NOT EDIT MANUALLY
 */

import type {
  Order_getOrdersInput,
} from '../schemas/types.js';

export interface OrderServiceApi {
  /**
   * GET /orders
   * @internal Not included in public contract
   */
  getOrders(input: Order_getOrdersInput): Promise<void>;

}
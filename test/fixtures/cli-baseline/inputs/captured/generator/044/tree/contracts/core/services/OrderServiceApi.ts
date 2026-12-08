/**
 * Order Service API Interface
 * Auto-generated from OpenAPI specification
 * DO NOT EDIT MANUALLY
 */

import type {
  Order,
  Order_createOrderInput,
  Order_getOrderInput,
} from '../schemas/types.js';

export interface OrderServiceApi {
  /**
   * POST /orders
   * @internal Not included in public contract
   */
  createOrder(input: Order_createOrderInput): Promise<Order>;

  /**
   * GET /orders/{orderId}
   * @internal Not included in public contract
   */
  getOrder(input: Order_getOrderInput): Promise<Order>;

}
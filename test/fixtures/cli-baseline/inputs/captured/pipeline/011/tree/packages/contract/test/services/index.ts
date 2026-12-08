/**
 * Service API Interfaces
 * Auto-generated from OpenAPI specification
 * DO NOT EDIT MANUALLY
 */

import type { HealthServiceApi } from './HealthServiceApi.js';

export type { HealthServiceApi };

/**
 * Service Registry for Dependency Injection
 * Use this interface for DI container type definitions
 */
export interface ServiceRegistry {
  health: HealthServiceApi;
}
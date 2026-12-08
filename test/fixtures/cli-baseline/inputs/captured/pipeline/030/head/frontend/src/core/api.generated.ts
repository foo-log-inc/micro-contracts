/**
 * Auto-generated HTTP Client from OpenAPI specification
 * Generated from: T v1.0.0
 * 
 * DO NOT EDIT MANUALLY
 * 
 * Client API matches Service API signature (single input object).
 * Internally maps input to HTTP request (path params, query params, body).
 * Cookie parameters are optional: the browser sends cookies, the client does not.
 */

import type {
  AServiceApi,
} from '@project/contract/core/services';
import type {
  A_getInput,
  ProblemDetails,
} from '@project/contract/core/schemas';
import { ApiError } from '@project/contract/core/errors';

// BASE_URL derived from OpenAPI servers[0].url: 
// Can be overridden via environment variable (Vite: VITE_API_BASE_URL)
const BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '';

/**
 * Handle HTTP response with typed error handling
 */
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const problem = await res.json() as ProblemDetails;
    throw new ApiError(
      res.status,
      problem,
      res.headers.get('x-request-id') ?? undefined
    );
  }
  // Handle 204 No Content and empty responses
  if (res.status === 204 || res.headers.get('content-length') === '0') {
    return undefined as T;
  }
  return res.json();
}

// ==========================================================================
// A API Client
// ==========================================================================
export const aApi = {
  /**
   * GET /a
   
   
   */
  async get(input: A_getInput): Promise<void> {
    const url = `${BASE_URL}/a`;
    const res = await fetch(url);
    await handleResponse<void>(res);
  },

} satisfies AServiceApi;


/**
 * Auto-generated TypeScript types from OpenAPI specification
 * Generated from: T v1.0.0
 * DO NOT EDIT MANUALLY
 */

/**
 * RFC 9457 Problem Details for HTTP APIs
 * @see https://www.rfc-editor.org/rfc/rfc9457.html
 */
export interface ProblemDetails {
  /** A URI reference that identifies the problem type */
  type: string;
  /** A short, human-readable summary */
  title: string;
  /** The HTTP status code */
  status: number;
  /** A human-readable explanation specific to this occurrence */
  detail?: string;
  /** A URI reference to the specific occurrence */
  instance?: string;
  /** Application-specific error code (SCREAMING_SNAKE_CASE) */
  code?: string;
  /** Request trace ID for debugging */
  traceId?: string;
  /** Detailed validation errors */
  errors?: ValidationError[];
  /** Additional properties */
  [key: string]: unknown;
}

/**
 * Validation error detail
 */
export interface ValidationError {
  /** JSON Pointer to the invalid field */
  pointer: string;
  /** Error message for this field */
  detail: string;
}

export interface PhotoUpload {
  jan: string;
  rating?: number;
  photo: string;
  scans?: string[];
  tags?: Tag[];
}

export type Tag = ('front' | 'back');

export interface Stored {
  storedAt: string;
}

// Operation-specific types
export interface Photo_uploadForm {
  jan: string;
  rating?: number;
  photo: Uint8Array;
  scans?: Uint8Array[];
  tags?: Tag[];
}

export type Photo_uploadInput = { data: Photo_uploadForm };

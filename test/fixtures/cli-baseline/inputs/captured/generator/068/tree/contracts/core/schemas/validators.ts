/**
 * Auto-generated JSON Schemas from OpenAPI specification
 * Generated from: T v1.0.0
 * DO NOT EDIT MANUALLY
 */

export const PhotoUpload = {
    "$id": "PhotoUpload",
    "type": "object",
    "required": [
      "jan",
      "photo"
    ],
    "additionalProperties": false,
    "properties": {
      "jan": {
        "type": "string",
        "pattern": "^[0-9]{13}$"
      },
      "rating": {
        "type": "integer"
      },
      "photo": {
        "type": "string",
        "contentEncoding": "binary",
        "contentMediaType": "image/jpeg",
        "maxLength": 2097152
      },
      "scans": {
        "type": "array",
        "items": {
          "type": "string",
          "format": "binary"
        }
      },
      "tags": {
        "type": "array",
        "items": {
          "$ref": "Tag#"
        }
      }
    }
  } as const;

export const Tag = {
    "$id": "Tag",
    "type": "string",
    "enum": [
      "front",
      "back"
    ]
  } as const;

export const Stored = {
    "$id": "Stored",
    "type": "object",
    "required": [
      "storedAt"
    ],
    "properties": {
      "storedAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  } as const;

// Operation parameter, request body and response schemas
export const Photo_uploadBody = {
    "$id": "Photo_uploadBody",
    "type": "object",
    "required": [
      "jan"
    ],
    "properties": {
      "jan": {
        "type": "string"
      }
    }
  } as const;


// All schemas for registration
export const allSchemas = [
  PhotoUpload,
  Tag,
  Stored,
  Photo_uploadBody,
] as const;
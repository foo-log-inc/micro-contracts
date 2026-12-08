/**
 * Auto-generated JSON Schemas from OpenAPI specification
 * Generated from: T v1.0.0
 * DO NOT EDIT MANUALLY
 */

export const ChatRequest = {
    "$id": "ChatRequest",
    "type": "object",
    "required": [
      "prompt"
    ],
    "properties": {
      "prompt": {
        "type": "string"
      }
    }
  } as const;

export const TextDelta = {
    "$id": "TextDelta",
    "type": "object",
    "required": [
      "type",
      "text"
    ],
    "properties": {
      "type": {
        "type": "string",
        "enum": [
          "text"
        ]
      },
      "text": {
        "type": "string"
      }
    }
  } as const;

export const StreamEnd = {
    "$id": "StreamEnd",
    "type": "object",
    "required": [
      "type"
    ],
    "properties": {
      "type": {
        "type": "string",
        "enum": [
          "end"
        ]
      }
    }
  } as const;

export const ChatEvent = {
    "$id": "ChatEvent",
    "oneOf": [
      {
        "$ref": "TextDelta#"
      },
      {
        "$ref": "StreamEnd#"
      }
    ]
  } as const;

// Operation parameter, request body and response schemas
export const Chat_chatEvent = {
    "$id": "Chat_chatEvent",
    "oneOf": [
      {
        "$ref": "TextDelta#"
      },
      {
        "$ref": "StreamEnd#"
      }
    ]
  } as const;


// All schemas for registration
export const allSchemas = [
  ChatRequest,
  TextDelta,
  StreamEnd,
  ChatEvent,
  Chat_chatEvent,
] as const;
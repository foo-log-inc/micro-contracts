# Lint rules and their Contract rules

`micro-contracts lint` (and `generate`, before it generates) checks the OpenAPI document of a module against the
Contract of its lint: `foo.log.contracts.micro.lint` (contracts/micro-lint.contract.yaml) for every module, and `foo.log.contracts.micro.service-lint`
(contracts/micro-service-lint.contract.yaml, which extends it) for a module of services. A screen module
(`modules.<name>.screen: true`) is checked against `foo.log.contracts.micro.lint`, so the rules of `foo.log.contracts.micro.service-lint` do not apply to it.

Each rule is an invariant of the Contract. Its `code` is the code the lint reports, its `severity` decides whether the
finding is an error or a warning (`--strict` fails on warnings too), and the finding is reported at the operation (or
at `components/schemas/<name>` for a component schema). The invariants read the findings of the operation `findings`
of `foo.log.contracts.micro.lint`, which reads every operation as the operation `resolvedOperations` of `foo.log.contracts.micro.openapi` resolves it.

The table lists every place a code is reported, with the message the lint prints.

| Code | Message | Contract | Invariant | Severity |
| --- | --- | --- | --- | --- |
| MISSING_X_SERVICE | Missing x-micro-contracts-service extension (operation would be dropped from routes and services) | foo.log.contracts.micro.service-lint | missingService | error |
| INVALID_X_SERVICE | x-micro-contracts-service '&lt;value&gt;' is not a valid TypeScript identifier (used verbatim in generated type and interface names) | foo.log.contracts.micro.service-lint | invalidService | error |
| MISSING_X_METHOD | Missing x-micro-contracts-method extension (operation would be dropped from routes and services) | foo.log.contracts.micro.service-lint | missingMethod | error |
| INVALID_X_METHOD | x-micro-contracts-method '&lt;value&gt;' is not a valid TypeScript identifier (used verbatim in generated method and type names) | foo.log.contracts.micro.service-lint | invalidMethod | error |
| SCREEN_MISSING_CONST | Operation has x-screen-id but missing x-screen-const | foo.log.contracts.micro.lint | screenMissingConst | error |
| SCREEN_MISSING_NAME | Operation has x-screen-id but missing x-screen-name | foo.log.contracts.micro.lint | screenMissingName | error |
| SCREEN_MISSING_OPERATION_ID | Screen operation requires operationId | foo.log.contracts.micro.lint | screenMissingOperationId | error |
| SCREEN_DEPRECATED_X_EVENTS | x-events (flat list) is deprecated. Use inline x-event instead. | foo.log.contracts.micro.lint | screenDeprecatedEvents | warning |
| SCREEN_INVALID_EVENTS | x-events must be an array | foo.log.contracts.micro.lint | screenInvalidEvents | error |
| SCREEN_INVALID_EVENT | x-events[&lt;index&gt;] must have name and type | foo.log.contracts.micro.lint | screenInvalidEvent | error |
| SCREEN_CONFLICTING_EVENT_DEFS | x-events and x-event cannot coexist on the same operation | foo.log.contracts.micro.lint | screenConflictingEventDefs | error |
| SCREEN_INVALID_INTERACTIONS | x-interactions must be an array | foo.log.contracts.micro.lint | screenInvalidInteractions | error |
| SCREEN_INVALID_INTERACTION | x-interactions[&lt;index&gt;] must have a name | foo.log.contracts.micro.lint | screenInvalidInteraction | error |
| PUBLIC_ENDPOINT_PRIVATE_REQUEST | Public endpoint references request schema "&lt;name&gt;" with x-private properties | foo.log.contracts.micro.lint | publicEndpointPrivateRequest | error |
| PUBLIC_ENDPOINT_PRIVATE_RESPONSE | Public endpoint references response schema "&lt;name&gt;" with x-private properties | foo.log.contracts.micro.lint | publicEndpointPrivateResponse | error |
| PUBLIC_ENDPOINT_PRIVATE_PARAMETER | Public endpoint references parameter schema "&lt;name&gt;" with x-private properties | foo.log.contracts.micro.lint | publicEndpointPrivateParameter | error |
| PUBLIC_ENDPOINT_NON_EXPORTABLE | Operation is x-micro-contracts-published and x-micro-contracts-non-exportable | foo.log.contracts.micro.lint | publicEndpointNonExportable | error |
| PUBLIC_ENDPOINT_NON_EXPORTABLE | Public endpoint references request schema "&lt;name&gt;" marked x-micro-contracts-non-exportable | foo.log.contracts.micro.lint | publicEndpointNonExportable | error |
| PUBLIC_ENDPOINT_COMPOSITION | Public endpoint uses schema "&lt;name&gt;" with allOf/oneOf/anyOf (may complicate compatibility) | foo.log.contracts.micro.lint | publicEndpointComposition | warning |
| PRIVATE_IN_REQUIRED | Schema "&lt;name&gt;" has x-private property "&lt;property&gt;" in required array (cannot be used in public endpoints) | foo.log.contracts.micro.lint | privateInRequired | warning |
| SCREEN_INVALID_X_EVENT | x-event must be a string, object with {name}, or {$ref} | foo.log.contracts.micro.lint | screenInvalidXEvent | error |
| SCREEN_INVALID_X_EVENT | x-event object must have either $ref or name | foo.log.contracts.micro.lint | screenInvalidXEvent | error |
| SCREEN_UNKNOWN_EVENT_REF | x-event references '&lt;$ref&gt;' but components.x-event-defs has no '&lt;name&gt;' (defined: &lt;names&gt;) | foo.log.contracts.micro.lint | screenUnknownEventRef | error |

## What a rule reads

- An operation is a value of `get`, `post`, `put`, `patch` or `delete` of a path item that is an object. A member is
  set when its value is not `false`, `0`, `""`, `null` or absent. x-micro-contracts-service and x-micro-contracts-method
  must match `^[A-Za-z_$][A-Za-z0-9_$]*$` (a value that is not a string is read as its JSON text).
- x-interactions, and the x-event of the links of the `200` response (the response as `resolvedOperations` resolves
  it), are read for a `GET` operation only. An x-event that references `#/components/x-event-defs` must name an entry
  of `components.x-event-defs` (an own member of it).
- A schema has x-private properties when it, or a schema it reaches through `properties`, `items`,
  `additionalProperties` (an object), `allOf`, `oneOf` and `anyOf` and through the `$ref` of each into
  `components.schemas`, sets `x-private` (a schema with `$ref` is the schema it references, not itself; a `$ref` that
  names no component of the document is not followed). A schema is marked non-exportable when it sets
  `x-micro-contracts-non-exportable: true` itself.
- What a published operation (`x-micro-contracts-published: true`) reaches is, for its request body, its responses and
  its parameters as `resolvedOperations` resolves them, every component of `components.schemas` that a `$ref` at any
  depth reaches (following each component it reaches in turn, in every section), and every inline schema below them:
  the `schema` and `x-stream-event` of the media types of a response, the `schema` of the media types of a request
  body, of a header and of a parameter, and the `schema` of a header and of a parameter.
- An operation that `resolvedOperations` cannot read (an unresolvable `$ref`, a body generated code cannot carry, no
  success response, …) fails the lint with that error, as generating it would.

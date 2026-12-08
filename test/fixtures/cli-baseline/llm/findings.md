The review found one blocking problem.

```json
{
  "summary": "One operation exposes an internal schema.",
  "riskLevel": "high",
  "findings": [
    {
      "severity": "error",
      "category": "exposure",
      "message": "GET /users returns UserInternal, which is not published.",
      "recommendation": "Return a published schema."
    },
    {
      "severity": "warning",
      "category": "naming",
      "message": "Operation listItems has no summary."
    }
  ],
  "publishedEndpoints": [{ "operationId": "getUsers", "path": "/users", "method": "get" }],
  "leakedInternalTypes": [{ "schemaName": "UserInternal", "referencedBy": "getUsers", "reason": "x-micro-contracts-non-exportable" }],
  "overlayCandidates": [{ "endpoint": "GET /users", "overlayType": "auth", "rationale": "Lists users." }],
  "coveredPaths": ["spec/**"],
  "uncoveredPaths": ["scripts/**"]
}
```

# API Documentation

## Base URL

```
http://localhost:8000
```

## Authentication

Currently no authentication (open API for hackathon). Production deployment should use JWT/OAuth2.

## Endpoints

### Workflows

#### List All Workflows

```
GET /workflows
```

**Response (200 OK):**

```json
[
  {
    "id": "workflow-1",
    "name": "My Workflow",
    "description": "A test workflow",
    "steps": [...],
    "created_at": "2026-02-05T10:00:00Z",
    "updated_at": "2026-02-05T10:00:00Z"
  }
]
```

---

#### Create Workflow

```
POST /workflows
Content-Type: application/json
```

**Request Body:**

```json
{
  "id": "workflow-1",
  "name": "My Workflow",
  "description": "A test workflow",
  "steps": [
    {
      "id": "step-1",
      "name": "First Step",
      "model": "kimi-k2p5",
      "prompt": "Your prompt here",
      "completion_criteria": {
        "type": "contains",
        "value": "success",
        "max_retries": 3
      },
      "order": 0,
      "max_retries": 3,
      "temperature": 0.7,
      "max_tokens": 2000,
      "include_previous_output": true
    }
  ]
}
```

**Response (200 OK):**

```json
{
  "id": "workflow-1",
  "name": "My Workflow",
  "description": "A test workflow",
  "steps": [...],
  "created_at": "2026-02-05T10:00:00Z",
  "updated_at": "2026-02-05T10:00:00Z"
}
```

---

#### Get Workflow by ID

```
GET /workflows/{workflow_id}
```

**Parameters:**

- `workflow_id` (string, required): The workflow ID

**Response (200 OK):**

```json
{
  "id": "workflow-1",
  "name": "My Workflow",
  "description": "A test workflow",
  "steps": [...],
  "created_at": "2026-02-05T10:00:00Z",
  "updated_at": "2026-02-05T10:00:00Z"
}
```

**Error Response (404 Not Found):**

```json
{
  "detail": "Workflow not found"
}
```

---

#### Update Workflow

```
PUT /workflows/{workflow_id}
Content-Type: application/json
```

**Parameters:**

- `workflow_id` (string, required): The workflow ID

**Request Body:** (same as Create)

**Response (200 OK):** (same as Create)

---

#### Delete Workflow

```
DELETE /workflows/{workflow_id}
```

**Parameters:**

- `workflow_id` (string, required): The workflow ID

**Response (200 OK):**

```json
{
  "message": "Workflow deleted successfully"
}
```

---

### Workflow Execution

#### Execute Workflow

```
POST /workflows/{workflow_id}/execute
```

**Parameters:**

- `workflow_id` (string, required): The workflow ID to execute

**Response (200 OK):**

```json
{
  "workflow_run_id": "run-uuid-here"
}
```

**Error Response (404):**

```json
{
  "detail": "Workflow not found"
}
```

---

### Workflow Runs

#### Get Workflow Run Status

```
GET /workflow-runs/{workflow_run_id}
```

**Parameters:**

- `workflow_run_id` (string, required): The workflow run ID returned from execute

**Response (200 OK):**

```json
{
  "id": "run-uuid",
  "workflow_id": "workflow-1",
  "status": "running",
  "current_step": 0,
  "results": [
    {
      "step_id": "step-1",
      "step_name": "First Step",
      "status": "completed",
      "attempts": 1,
      "output": "The LLM response here",
      "error": null,
      "model_used": "kimi-k2p5",
      "started_at": "2026-02-05T10:00:00Z"
    }
  ],
  "error": null,
  "started_at": "2026-02-05T10:00:00Z",
  "completed_at": null
}
```

**Error Response (404):**

```json
{
  "detail": "Workflow run not found"
}
```

---

#### List All Workflow Runs

```
GET /workflow-runs
```

**Response (200 OK):**

```json
[
  {
    "id": "run-uuid-1",
    "workflow_id": "workflow-1",
    "status": "completed",
    "current_step": 1,
    "results": [...],
    "error": null,
    "started_at": "2026-02-05T10:00:00Z",
    "completed_at": "2026-02-05T10:05:00Z"
  }
]
```

---

### WebSocket

#### Real-time Updates

```
WS ws://localhost:8000/ws/{workflow_run_id}
```

**Parameters:**

- `workflow_run_id` (string, required): The workflow run ID

**Message Types:**

##### step_started

```json
{
  "type": "step_started",
  "workflow_run_id": "run-uuid",
  "step_index": 0,
  "step_id": "step-1",
  "step_name": "First Step"
}
```

##### step_completed

```json
{
  "type": "step_completed",
  "workflow_run_id": "run-uuid",
  "step_index": 0,
  "result": {
    "step_id": "step-1",
    "step_name": "First Step",
    "status": "completed",
    "attempts": 1,
    "output": "LLM response",
    "error": null,
    "model_used": "kimi-k2p5",
    "started_at": "2026-02-05T10:00:00Z"
  }
}
```

##### step_attempt_failed

```json
{
  "type": "step_attempt_failed",
  "workflow_run_id": "run-uuid",
  "step_index": 0,
  "attempt": 1,
  "error": "Completion criteria not met"
}
```

##### step_error

```json
{
  "type": "step_error",
  "workflow_run_id": "run-uuid",
  "step_index": 0,
  "attempt": 1,
  "error": "API error message"
}
```

##### workflow_completed

```json
{
  "type": "workflow_completed",
  "workflow_run_id": "run-uuid",
  "status": "completed",
  "results": [...]
}
```

##### workflow_failed

```json
{
  "type": "workflow_failed",
  "workflow_run_id": "run-uuid",
  "error": "Error description"
}
```

---

## Data Models

### Workflow

```json
{
  "id": "string (uuid)",
  "name": "string (1-255 chars)",
  "description": "string (optional)",
  "steps": "array of Step objects",
  "created_at": "ISO8601 timestamp",
  "updated_at": "ISO8601 timestamp"
}
```

### Step

```json
{
  "id": "string (uuid)",
  "name": "string (1-255 chars)",
  "model": "kimi-k2p5 | kimi-k2-instruct-0905",
  "prompt": "string (1-10000 chars)",
  "completion_criteria": {
    "type": "none | contains | regex | json | custom",
    "value": "string (optional, depends on type)",
    "max_retries": "integer (0-10)"
  },
  "order": "integer (0-based index)",
  "max_retries": "integer (0-10)",
  "temperature": "float (0.0-2.0)",
  "max_tokens": "integer (100-4000)",
  "include_previous_output": "boolean"
}
```

### WorkflowRun

```json
{
  "id": "string (uuid)",
  "workflow_id": "string (uuid)",
  "status": "pending | running | completed | failed",
  "current_step": "integer (index)",
  "results": "array of StepResult objects",
  "error": "string (optional)",
  "started_at": "ISO8601 timestamp",
  "completed_at": "ISO8601 timestamp (optional)"
}
```

### StepResult

```json
{
  "step_id": "string",
  "step_name": "string",
  "status": "pending | running | completed | failed",
  "attempts": "integer",
  "output": "string (LLM response)",
  "error": "string (optional)",
  "model_used": "string",
  "started_at": "ISO8601 timestamp"
}
```

---

## Status Codes

| Code | Meaning      |
| ---- | ------------ |
| 200  | Success      |
| 400  | Bad Request  |
| 404  | Not Found    |
| 500  | Server Error |

---

## Completion Criteria Types

### none

Always passes. Use when no validation needed.

### contains

Check if output contains specific text.

```json
{
  "type": "contains",
  "value": "SUCCESS"
}
```

### regex

Check if output matches regex pattern.

```json
{
  "type": "regex",
  "value": "^def \\w+\\(.*\\):"
}
```

### json

Check if output is valid JSON.

```json
{
  "type": "json"
}
```

### custom

For future custom validation logic.

---

## Error Handling

### HTTP Errors

```json
{
  "detail": "Error message describing what went wrong"
}
```

### Workflow Run Errors

Check the `error` field in WorkflowRun response for step-specific errors.

---

## Rate Limiting

Currently no rate limiting (open API).

---

## CORS

CORS is enabled for all origins in development. Update in production.

---

## Example Usage

### cURL

**Create a workflow:**

```bash
curl -X POST http://localhost:8000/workflows \
  -H "Content-Type: application/json" \
  -d '{
    "id": "my-workflow",
    "name": "My Workflow",
    "description": "Test",
    "steps": [
      {
        "id": "step-1",
        "name": "Test",
        "model": "kimi-k2p5",
        "prompt": "Say hello",
        "completion_criteria": {
          "type": "contains",
          "value": "hello",
          "max_retries": 3
        },
        "order": 0,
        "max_retries": 3,
        "temperature": 0.7,
        "max_tokens": 2000,
        "include_previous_output": false
      }
    ]
  }'
```

**Execute a workflow:**

```bash
curl -X POST http://localhost:8000/workflows/my-workflow/execute
```

**Check status:**

```bash
curl http://localhost:8000/workflow-runs/{run_id}
```

### JavaScript

```javascript
// Create workflow
const response = await fetch("http://localhost:8000/workflows", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(workflowData),
});

// Execute workflow
const runResponse = await fetch(
  `http://localhost:8000/workflows/${workflowId}/execute`,
  {
    method: "POST",
  },
);
const { workflow_run_id } = await runResponse.json();

// WebSocket for real-time updates
const ws = new WebSocket(`ws://localhost:8000/ws/${workflow_run_id}`);
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log("Update:", message);
};
```

---

## Swagger UI

Access interactive API documentation:

```
http://localhost:8000/docs
```

## ReDoc

Alternative documentation viewer:

```
http://localhost:8000/redoc
```

# Agentic Workflow Builder

A powerful, intuitive system for creating and executing multi-step AI workflows. Chain LLM tasks together with automatic context passing, retry logic, and real-time progress tracking.

## 🚀 Features

- **Workflow Builder**: Create complex multi-step workflows with an intuitive UI
- **LLM Integration**: Powered by Unbound AI API with support for multiple models
- **Smart Context Passing**: Automatically inject previous step outputs as context for the next step
- **Completion Criteria**: Define validation rules (string matching, regex, JSON validation, custom)
- **Retry Logic**: Automatic retries with configurable limits when completion criteria aren't met
- **Real-time Monitoring**: Live progress tracking with WebSocket updates
- **Comprehensive History**: View detailed execution logs with step outputs and errors
- **Model Selection**: Choose between different LLM models for each step

## 📋 Prerequisites

- **Node.js** 16+ (for frontend)
- **Python** 3.8+ (for backend)
- **pip** or conda for Python package management

## 🔧 Installation & Setup

### 1. Backend Setup

```bash
cd backend/app

# Install Python dependencies
pip install -r requirements.txt

# Set environment variables (or they'll use defaults)
export UNBOUND_API_KEY="c87829d8a0dd941e60fa2a2e265728f039534d4061b36f6a572159678eab3bca8829550ada87bc4f496d150dc4d0420a"

# Run the backend server
python main.py
```

The backend will start on `http://localhost:8000`

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend will start on `http://localhost:5173`

## 🎯 How to Use

### Creating a Workflow

1. Click **"New Workflow"** on the home page
2. Enter workflow name and description
3. Switch to the **"Steps"** tab
4. Click **"Add Step"** to create your first step
5. Configure each step:
   - **Step Name**: Descriptive name (e.g., "Generate Code")
   - **Model**: Choose between `kimi-k2p5` (advanced) or `kimi-k2-instruct-0905` (instructional)
   - **Prompt**: Write your LLM prompt (context from previous steps will be injected automatically)
   - **Completion Criteria**: Define how to validate the output
   - **Temperature**: Control creativity (0 = deterministic, 2 = very creative)
   - **Max Tokens**: Limit response length
   - **Max Retries**: How many times to retry if criteria aren't met

### Completion Criteria Types

- **No validation**: Always passes (default)
- **Contains text**: Output must contain specific text (e.g., "SUCCESS")
- **Regex pattern**: Output must match regex (e.g., `^def \w+.*:` for Python functions)
- **Valid JSON**: Output must be valid JSON
- **Custom**: For future custom validations

### Example Workflows

#### 1. Code Generation Pipeline

```
Step 1: Generate Code
├─ Model: kimi-k2p5
├─ Prompt: "Write a Python function to calculate factorial"
├─ Criteria: Regex matching ^def factorial

Step 2: Add Documentation
├─ Model: kimi-k2p5
├─ Prompt: "Add docstring and type hints to the function: [previous output]"
├─ Criteria: Contains "Args:" and "Returns:"

Step 3: Create Unit Tests
├─ Model: kimi-k2-instruct-0905
├─ Prompt: "Write pytest tests for: [previous output]"
├─ Criteria: Contains "def test_"
```

#### 2. Data Validation Pipeline

```
Step 1: Generate Test Data
├─ Model: kimi-k2p5
├─ Prompt: "Generate 5 JSON objects with fields: name, age, email"
├─ Criteria: Valid JSON

Step 2: Validate & Format
├─ Model: kimi-k2-instruct-0905
├─ Prompt: "Validate and format this data: [previous output]"
├─ Criteria: Valid JSON
```

### Running a Workflow

1. Go to the home page
2. Find your workflow
3. Click the **"Run"** button
4. Watch real-time progress on the execution page
5. View detailed step outputs and any errors

## 🔌 API Documentation

### Base URL

```
http://localhost:8000
```

### Endpoints

#### Workflows

```
GET    /workflows              # List all workflows
POST   /workflows              # Create a new workflow
GET    /workflows/{id}         # Get a specific workflow
PUT    /workflows/{id}         # Update a workflow
DELETE /workflows/{id}         # Delete a workflow
```

#### Workflow Execution

```
POST   /workflows/{id}/execute # Start executing a workflow
GET    /workflow-runs/{id}     # Get execution status and results
GET    /workflow-runs          # List all executions
```

#### WebSocket

```
WS     /ws/{workflow_run_id}   # Real-time updates during execution
```

### Example Requests

**Create a Workflow:**

```bash
curl -X POST http://localhost:8000/workflows \
  -H "Content-Type: application/json" \
  -d '{
    "id": "workflow-1",
    "name": "My First Workflow",
    "description": "A test workflow",
    "steps": [
      {
        "id": "step-1",
        "name": "Generate Code",
        "model": "kimi-k2p5",
        "prompt": "Write a hello world function in Python",
        "completion_criteria": {
          "type": "contains",
          "value": "def ",
          "max_retries": 3
        },
        "order": 0,
        "max_retries": 3,
        "temperature": 0.7,
        "max_tokens": 2000,
        "include_previous_output": true
      }
    ]
  }'
```

**Execute a Workflow:**

```bash
curl -X POST http://localhost:8000/workflows/workflow-1/execute
```

**Check Execution Status:**

```bash
curl http://localhost:8000/workflow-runs/{run_id}
```

## 🏗️ Architecture

### Frontend (React + TypeScript)

- **Pages**:
  - `WorkflowList`: Browse and manage all workflows
  - `WorkflowEditor`: Create and edit workflows with step configuration
  - `WorkflowRun`: Monitor live execution and view results
- **API Client**: Centralized API communication with proper error handling

### Backend (FastAPI + Python)

- **Models**: Pydantic models for type-safe data validation
- **Endpoints**: REST API for CRUD operations and workflow execution
- **WebSocket Manager**: Real-time updates during workflow execution
- **Execution Engine**: Orchestrates step execution with retry logic and context passing
- **Unbound Client**: Wrapper around Unbound AI API

## 🔄 Workflow Execution Flow

```
1. User clicks "Run"
   ↓
2. Backend creates new WorkflowRun
   ↓
3. For each step in order:
   a. Prepare prompt (inject previous output if enabled)
   b. Call Unbound API
   c. Evaluate completion criteria
   d. If failed: retry (up to max_retries)
   e. If passed: save output, continue to next step
   ↓
4. Update execution status
   ↓
5. Send real-time updates via WebSocket
   ↓
6. Return final results
```

## 🎨 UI Components

The frontend uses **Mantine UI** for a polished, responsive interface:

- Cards for displaying workflows
- Modals for step configuration
- Accordions for detailed step execution results
- Progress bars for visual feedback
- Real-time status badges and notifications

## 🔐 Security Notes

- The API key is hardcoded in the example (only for hackathon). In production:
  - Store in environment variables
  - Use a secure vault (AWS Secrets Manager, HashiCorp Vault)
  - Implement proper authentication/authorization

## 🐛 Troubleshooting

### WebSocket Connection Issues

If real-time updates aren't working:

1. Check browser console for connection errors
2. Ensure backend is running on port 8000
3. Check CORS configuration (should allow all origins in dev)

### API Errors

1. Verify backend is running: `curl http://localhost:8000/`
2. Check Unbound API key is correct
3. Review backend logs for detailed error messages

### Workflow Not Executing

1. Ensure all steps have required fields (name, prompt)
2. Check completion criteria configuration
3. Monitor backend logs during execution

## 📊 Performance Tips

- **Large Outputs**: If previous step output is very large, limit context with max token constraints
- **Parallel Execution**: Current version executes steps sequentially; consider async execution for independent steps
- **Model Selection**: Use faster models for validation steps, advanced models for complex tasks

## 🚀 Future Enhancements

- [ ] Database persistence (PostgreSQL/MongoDB)
- [ ] Parallel step execution
- [ ] Branching workflows with conditional logic
- [ ] Approval gates for human-in-the-loop workflows
- [ ] Cost tracking and budget limits
- [ ] Workflow export/import (JSON, YAML)
- [ ] Advanced scheduling and cron triggers
- [ ] Integration with external services (Slack, Discord webhooks)
- [ ] Custom validation functions
- [ ] Audit logging and workflow history

## 📝 Example Workflow JSON

```json
{
  "id": "calc-workflow",
  "name": "Calculator Creator",
  "description": "Create a calculator app with tests",
  "steps": [
    {
      "id": "step-1",
      "name": "Generate Calculator Code",
      "model": "kimi-k2p5",
      "prompt": "Create a Python calculator class with add, subtract, multiply, divide methods",
      "completion_criteria": {
        "type": "contains",
        "value": "class Calculator",
        "max_retries": 3
      },
      "order": 0,
      "max_retries": 3,
      "temperature": 0.5,
      "max_tokens": 1500,
      "include_previous_output": false
    },
    {
      "id": "step-2",
      "name": "Add Tests",
      "model": "kimi-k2-instruct-0905",
      "prompt": "Write pytest tests for this calculator:\n\n[Previous output]",
      "completion_criteria": {
        "type": "contains",
        "value": "def test_",
        "max_retries": 2
      },
      "order": 1,
      "max_retries": 2,
      "temperature": 0.3,
      "max_tokens": 2000,
      "include_previous_output": true
    }
  ]
}
```

## 🤝 Contributing

Feel free to extend this project! Some ideas:

- Add more completion criteria types
- Implement persistent storage
- Create workflow templates
- Add more LLM providers

## 📄 License

This project is built for the Unbound Hackathon 2026.

---

**Built with ❤️ for the Unbound Hackathon**

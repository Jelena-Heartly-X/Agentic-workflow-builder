# Quick Reference Guide

## 🚀 Getting Started (60 seconds)

### Windows

```bash
cd d:\Hackathon\Unbound\code
start.bat
```

### Linux/Mac

```bash
cd /path/to/Hackathon/Unbound/code
bash start.sh
```

Then open:

- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:8000

## 📋 Quick Workflows to Try

### 1. Hello World (30 seconds)

- Create workflow named "Hello World"
- Add 1 step: "Generate Greeting"
- Model: `kimi-k2p5`
- Prompt: "Say hello to the user"
- Criteria: `contains` "hello"
- Click "Save" → "Run"

### 2. Code Generation (2 minutes)

- Create workflow named "Python Function"
- Step 1: "Generate Function"
  - Prompt: "Write a Python function to reverse a string"
  - Criteria: `contains` "def "
- Step 2: "Add Docstring"
  - Prompt: "[Previous output] Add a detailed docstring with examples"
  - Criteria: `contains` ">>>"

### 3. Data Validation (2 minutes)

- Create workflow named "JSON Creator"
- Step 1: "Generate JSON"
  - Prompt: "Create JSON with 3 users (name, email, age)"
  - Criteria: `json` (valid JSON)

- Step 2: "Format Output"
  - Prompt: "[Previous output] Pretty print with 2-space indentation"
  - Criteria: `json`

## 🎯 Completion Criteria Patterns

```
Contains:  "def "         → checks for Python function
Regex:     "^[a-zA-Z]"   → starts with letter
JSON:      (any string)  → must be valid JSON
```

## 🔧 Troubleshooting

| Problem                     | Solution                             |
| --------------------------- | ------------------------------------ |
| Port already in use         | Change port in start.bat/start.sh    |
| WebSocket connection failed | Ensure backend is running on :8000   |
| API errors                  | Check UNBOUND_API_KEY in environment |
| Workflows not saving        | Check browser console for errors     |

## 📊 Workflow Limits

| Setting       | Limit | Notes                          |
| ------------- | ----- | ------------------------------ |
| Max tokens    | 4000  | Per step response              |
| Context limit | 1000  | Previous output chars injected |
| Max retries   | 10    | Per step                       |
| Temperature   | 0-2   | Creativity control             |

## 🌟 Pro Tips

1. **Use regex for code**: `^def \w+\(.*\):` for Python functions
2. **Limit context**: Disable "include_previous_output" if next step doesn't need it
3. **Lower temperature**: Use 0.3 for validation tasks
4. **Higher temperature**: Use 1.5 for creative tasks
5. **Keep prompts specific**: More detailed prompts = better results

## 📡 API Examples

### Create & Run Workflow

```bash
# 1. Create
curl -X POST http://localhost:8000/workflows \
  -H "Content-Type: application/json" \
  -d @EXAMPLE_WORKFLOW.json

# 2. Run
curl -X POST http://localhost:8000/workflows/{workflow_id}/execute

# 3. Check Status
curl http://localhost:8000/workflow-runs/{run_id}
```

## 🎮 Keyboard Shortcuts

| Action          | Shortcut                  |
| --------------- | ------------------------- |
| Create Workflow | Cmd/Ctrl + K (future)     |
| Run Workflow    | Cmd/Ctrl + Enter (future) |
| Copy Output     | Click copy icon           |

## 📞 Support

- **Backend Logs**: Check terminal running `python main.py`
- **Frontend Logs**: Browser DevTools console
- **API Docs**: http://localhost:8000/docs (Swagger UI)
- **Alternative Docs**: http://localhost:8000/redoc

## 🔑 API Key

Default API Key (Hackathon):

```
c87829d8a0dd941e60fa2a2e265728f039534d4061b36f6a572159678eab3bca8829550ada87bc4f496d150dc4d0420a
```

Change in `.env` file or set environment variable:

```bash
export UNBOUND_API_KEY=your_key_here
```

## 📦 Available Models

1. **kimi-k2p5** - Advanced, better quality, slower
   - Use for: Complex analysis, code generation
   - Temperature: 0.5-1.0
2. **kimi-k2-instruct-0905** - Instruction-following, faster
   - Use for: Instructions, formatting, validation
   - Temperature: 0.3-0.7

## 🎨 UI Tips

- **Tabs**: Switch between "Workflow Details" and "Steps" tabs
- **Modals**: Click "Add Step" or edit icon to configure
- **Drag**: (Future feature) Reorder steps visually
- **Dark Mode**: (Future feature) Toggle in settings

## 📈 Metrics Tracked

Per workflow run:

- Total duration
- Step duration
- Attempts per step
- Success/failure count
- Token usage (future)
- Cost (future)

## 🚀 Future Features

- Parallel step execution
- Branching logic (if/else)
- Loop iterations
- Human approval gates
- Scheduled execution
- Webhook triggers
- Custom integrations

---

**Happy workflow building! 🎉**

# Testing & Validation Guide

## 🧪 Pre-Launch Checklist

### Backend Validation

- [ ] **API Server Starts**

  ```bash
  cd backend/app && python main.py
  # Should show: "Uvicorn running on http://0.0.0.0:8000"
  ```

- [ ] **Health Check**

  ```bash
  curl http://localhost:8000/
  # Response: {"message": "Agentic Workflow Builder API", "version": "1.0"}
  ```

- [ ] **Swagger Docs Available**

  ```
  http://localhost:8000/docs
  # Should show interactive API documentation
  ```

- [ ] **CORS Configured**
  - [ ] Requests from `http://localhost:5173` succeed
  - [ ] No CORS errors in browser console

### Frontend Validation

- [ ] **Dev Server Starts**

  ```bash
  cd frontend && npm run dev
  # Should show: "Local: http://localhost:5173"
  ```

- [ ] **Pages Load**
  - [ ] Workflow List page loads
  - [ ] Create Workflow page loads
  - [ ] Workflow Editor loads
  - [ ] Workflow Run page loads

- [ ] **No Console Errors**
  - [ ] Browser DevTools shows no error messages
  - [ ] React warnings minimal/addressed

## 🎯 Functional Testing

### Test 1: Create Workflow

**Steps:**

1. Click "New Workflow"
2. Enter name: "Test Workflow"
3. Enter description: "A test workflow"
4. Click "Save Workflow"

**Expected:**

- ✅ Success notification appears
- ✅ Redirects to Workflow List
- ✅ New workflow appears in list

**Test Result:** [ ] Pass [ ] Fail

---

### Test 2: Add Steps to Workflow

**Steps:**

1. Create workflow (Test 1)
2. Switch to "Steps" tab
3. Click "Add Step"
4. Fill in step details:
   - Name: "Step 1"
   - Model: "kimi-k2p5"
   - Prompt: "Say hello"
   - Criteria: "contains" with value "hello"
5. Click "Save Step"
6. Verify step appears in list

**Expected:**

- ✅ Modal opens for step creation
- ✅ All fields are validated
- ✅ Step appears in list after saving
- ✅ Can edit step by clicking edit icon
- ✅ Can delete step by clicking delete icon

**Test Result:** [ ] Pass [ ] Fail

---

### Test 3: Reorder Steps

**Steps:**

1. Create workflow with 2+ steps
2. Click up/down arrows to reorder
3. Check order updates in list

**Expected:**

- ✅ Steps reorder visually
- ✅ Order is preserved when saving

**Test Result:** [ ] Pass [ ] Fail

---

### Test 4: Save and Load Workflow

**Steps:**

1. Create workflow with multiple steps
2. Save workflow
3. Refresh page (Ctrl+R)
4. Navigate back to workflow

**Expected:**

- ✅ Workflow and steps are preserved
- ✅ No data loss on refresh

**Test Result:** [ ] Pass [ ] Fail

---

### Test 5: Execute Workflow

**Steps:**

1. Create simple workflow:
   - Step 1: "Say hello" prompt
   - Criteria: "contains" "hello"
2. Click "Run" on workflow list
3. Watch execution page

**Expected:**

- ✅ Redirects to execution page
- ✅ Progress bar shows
- ✅ WebSocket updates appear
- ✅ Step status updates to "completed"
- ✅ Output appears in accordion

**Test Result:** [ ] Pass [ ] Fail

---

### Test 6: Multi-Step Workflow with Context

**Steps:**

1. Create 2-step workflow:
   - Step 1: "Write Python function to add two numbers"
     - Criteria: "contains" "def "
   - Step 2: "Add docstring to this function: [previous]"
     - Criteria: "contains" '"""'
2. Execute workflow

**Expected:**

- ✅ Step 2 receives Step 1 output in prompt
- ✅ Both steps complete successfully
- ✅ Context injection works properly

**Test Result:** [ ] Pass [ ] Fail

---

### Test 7: Completion Criteria Validation

**Test Cases:**

#### Contains

```
Prompt: "Output the word: SUCCESS"
Criteria: "contains" → "SUCCESS"
Expected: ✅ Pass on completion
```

#### Regex

```
Prompt: "Write a Python function"
Criteria: "regex" → "^def \w+\("
Expected: ✅ Pass if matches
```

#### JSON

```
Prompt: "Output JSON: {\"name\": \"test\"}"
Criteria: "json"
Expected: ✅ Pass if valid JSON
```

#### None

```
Prompt: "Any response"
Criteria: "none"
Expected: ✅ Always pass
```

**Test Result:** [ ] Pass [ ] Fail

---

### Test 8: Retry Logic

**Steps:**

1. Create step with impossible criteria:
   - Prompt: "Say yes"
   - Criteria: "contains" "IMPOSSIBLE_STRING_THAT_WONT_MATCH"
   - Max retries: 2
2. Execute workflow

**Expected:**

- ✅ Step retries up to max_retries times
- ✅ Shows attempt count increasing
- ✅ Eventually marks as failed
- ✅ Shows error message

**Test Result:** [ ] Pass [ ] Fail

---

### Test 9: Delete Workflow

**Steps:**

1. Create workflow
2. Click delete icon
3. Confirm deletion

**Expected:**

- ✅ Confirmation modal appears
- ✅ Workflow is removed from list
- ✅ Success notification shown

**Test Result:** [ ] Pass [ ] Fail

---

### Test 10: Error Handling

**Test Cases:**

#### Missing Required Fields

```
Try to save step with empty name
Expected: ✅ Error notification
```

#### Invalid Temperature

```
Set temperature to 5 (max is 2)
Expected: ✅ Input rejected or clamped
```

#### No Steps in Workflow

```
Try to save workflow with no steps
Expected: ✅ Error notification
```

#### Backend Connection Lost

```
Stop backend server, try API call
Expected: ✅ Graceful error handling
```

**Test Result:** [ ] Pass [ ] Fail

---

## 🔌 API Integration Testing

### Test 11: Create Workflow via API

```bash
curl -X POST http://localhost:8000/workflows \
  -H "Content-Type: application/json" \
  -d '{
    "id": "test-api-workflow",
    "name": "API Test",
    "description": "Created via API",
    "steps": [{
      "id": "step-1",
      "name": "Step 1",
      "model": "kimi-k2p5",
      "prompt": "Say hello",
      "completion_criteria": {"type": "contains", "value": "hello", "max_retries": 3},
      "order": 0,
      "max_retries": 3,
      "temperature": 0.7,
      "max_tokens": 2000,
      "include_previous_output": false
    }]
  }'
```

**Expected:**

- ✅ 200 OK response
- ✅ Workflow appears in list
- ✅ Can execute via API

**Test Result:** [ ] Pass [ ] Fail

---

### Test 12: Execute via API

```bash
curl -X POST http://localhost:8000/workflows/test-api-workflow/execute
# Returns: {"workflow_run_id": "..."}

curl http://localhost:8000/workflow-runs/{workflow_run_id}
```

**Expected:**

- ✅ Execution starts
- ✅ Status updates correctly
- ✅ Results are populated

**Test Result:** [ ] Pass [ ] Fail

---

### Test 13: WebSocket Connection

```javascript
// In browser console
const ws = new WebSocket("ws://localhost:8000/ws/{workflow_run_id}");
ws.onopen = () => console.log("Connected");
ws.onmessage = (e) => console.log(JSON.parse(e.data));
```

**Expected:**

- ✅ WebSocket connects
- ✅ Messages arrive in real-time
- ✅ No errors in console

**Test Result:** [ ] Pass [ ] Fail

---

## 📊 Performance Testing

### Test 14: Large Output Handling

**Steps:**

1. Create step with prompt that generates large output (2000+ tokens)
2. Verify context passing still works
3. Check no truncation issues

**Expected:**

- ✅ Output is limited to 1000 chars for context
- ✅ Full output available in results
- ✅ No crashes or freezes

**Test Result:** [ ] Pass [ ] Fail

---

### Test 15: Multiple Concurrent Executions

**Steps:**

1. Create workflow
2. Click "Run" multiple times rapidly
3. Watch execution pages

**Expected:**

- ✅ Each execution tracked separately
- ✅ No cross-contamination of results
- ✅ Backend handles concurrency

**Test Result:** [ ] Pass [ ] Fail

---

## 🐛 Edge Cases

### Test 16: Empty Strings

```
Step with empty prompt
Expected: ✅ Validation error
```

### Test 17: Special Characters

```
Workflow name with emoji/symbols: "🎯 Test → Workflow"
Expected: ✅ Handled properly
```

### Test 18: Very Long Names

```
Step name with 500+ characters
Expected: ✅ Truncated/handled in UI
```

### Test 19: Rapid Submissions

```
Click Save button multiple times quickly
Expected: ✅ Only one submission, no duplicates
```

### Test 20: Browser Back Button

```
Create workflow → Press back button
Expected: ✅ Returns to list without errors
```

**Test Result:** [ ] Pass [ ] Fail

---

## ✅ Acceptance Criteria

All of the following must be true:

- [ ] All 20 tests pass
- [ ] No console errors (warnings OK)
- [ ] WebSocket updates work in real-time
- [ ] Backend recovers gracefully from errors
- [ ] Frontend validates all inputs
- [ ] No data loss on refresh
- [ ] Works on Chrome, Firefox, Safari (if possible)
- [ ] Mobile responsive (check on phone/tablet)
- [ ] API documentation is complete
- [ ] README is comprehensive

---

## 🚀 Launch Readiness

- [ ] Code is committed to git
- [ ] All dependencies documented
- [ ] Setup scripts tested and working
- [ ] README updated with all info
- [ ] API docs generated/verified
- [ ] Error messages are user-friendly
- [ ] No sensitive data in code
- [ ] Performance is acceptable

---

## 📝 Known Issues / Limitations

### Current

1. In-memory storage (lost on restart)
2. No authentication
3. No rate limiting
4. Single backend instance only

### Workarounds for Hackathon

- Use example.json to quickly import workflows
- Keep backend running (don't restart)
- All users share same database (trusted environment)

---

## 🔧 Debugging Tips

### Backend Won't Start

```bash
# Check if port is in use
lsof -i :8000  # Mac/Linux
netstat -ano | findstr :8000  # Windows

# Try different port
python main.py --port 8001
```

### Frontend Won't Connect to Backend

```
1. Check backend is running: curl http://localhost:8000/
2. Check CORS errors in browser console
3. Check API_BASE_URL in frontend/src/api/workflowApi.ts
```

### WebSocket Not Connecting

```
1. Ensure backend is running
2. Check WebSocket URL in browser Network tab
3. Check for proxy/firewall blocking WebSocket
```

### Workflow Hangs

```
1. Check backend logs for errors
2. Ensure Unbound API key is valid
3. Check network connectivity
```

---

## 📞 Support

If issues arise:

1. Check browser console for errors
2. Check backend terminal for error messages
3. Verify all environment variables are set
4. Try restarting both frontend and backend
5. Clear browser cache (Ctrl+Shift+Del)

---

**Once all tests pass, you're ready to launch! 🚀**

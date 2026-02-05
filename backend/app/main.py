from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Union
import uvicorn
import json
import uuid
import asyncio
import re
from enum import Enum
from datetime import datetime
from services.unbound_client import UnboundClient

app = FastAPI(title="Agentic Workflow Builder API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage (replace with database in production)
workflows_db = {}
workflow_runs = {}
workflow_run_locks = {}

# WebSocket for real-time updates
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, run_id: str):
        await websocket.accept()
        if run_id not in self.active_connections:
            self.active_connections[run_id] = []
        self.active_connections[run_id].append(websocket)

    def disconnect(self, websocket: WebSocket, run_id: str):
        if run_id in self.active_connections:
            self.active_connections[run_id].remove(websocket)

    async def broadcast(self, message: dict, run_id: str):
        if run_id in self.active_connections:
            connections = self.active_connections[run_id].copy()
            for connection in connections:
                try:
                    await connection.send_json(message)
                except:
                    try:
                        self.active_connections[run_id].remove(connection)
                    except:
                        pass

manager = ConnectionManager()

# Models
class StepStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"

class CompletionCriteria(BaseModel):
    type: str  # "contains", "regex", "json", "custom", "function", "none"
    value: Optional[str] = None
    max_retries: int = 3

class Step(BaseModel):
    id: str
    name: str
    model: str
    prompt: str
    completion_criteria: CompletionCriteria
    order: int
    max_retries: int = 3
    temperature: float = 0.7
    max_tokens: int = 2000
    include_previous_output: bool = True

class Workflow(BaseModel):
    id: str
    name: str
    description: str
    steps: List[Step]
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class WorkflowRunResponse(BaseModel):
    id: str
    workflow_id: str
    status: str  # 'pending', 'running', 'completed', 'failed'
    current_step: int
    results: List[Dict[str, Any]]
    error: Optional[str] = None
    started_at: Optional[str] = None
    completed_at: Optional[str] = None

# API Endpoints
@app.get("/")
async def root():
    return {"message": "Agentic Workflow Builder API", "version": "1.0"}

@app.get("/workflows")
async def list_workflows():
    return list(workflows_db.values())

@app.post("/workflows")
async def create_workflow(workflow: Workflow):
    if not workflow.id:
        workflow.id = str(uuid.uuid4())
    workflow.created_at = datetime.now().isoformat()
    workflow.updated_at = datetime.now().isoformat()
    workflows_db[workflow.id] = workflow.dict()
    return workflow

@app.put("/workflows/{workflow_id}")
async def update_workflow(workflow_id: str, workflow: Workflow):
    if workflow_id not in workflows_db:
        raise HTTPException(status_code=404, detail="Workflow not found")
    workflow.updated_at = datetime.now().isoformat()
    workflows_db[workflow_id] = workflow.dict()
    return workflow

@app.get("/workflows/{workflow_id}")
async def get_workflow(workflow_id: str):
    if workflow_id not in workflows_db:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflows_db[workflow_id]

@app.delete("/workflows/{workflow_id}")
async def delete_workflow(workflow_id: str):
    if workflow_id not in workflows_db:
        raise HTTPException(status_code=404, detail="Workflow not found")
    del workflows_db[workflow_id]
    return {"message": "Workflow deleted successfully"}

@app.post("/workflows/{workflow_id}/execute")
async def execute_workflow(workflow_id: str, background_tasks: BackgroundTasks):
    if workflow_id not in workflows_db:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    workflow = workflows_db[workflow_id]
    workflow_run_id = str(uuid.uuid4())
    
    workflow_run = {
        "id": workflow_run_id,
        "workflow_id": workflow_id,
        "status": "pending",
        "current_step": 0,
        "results": [],
        "error": None,
        "started_at": datetime.now().isoformat(),
        "completed_at": None
    }
    workflow_runs[workflow_run_id] = workflow_run
    workflow_run_locks[workflow_run_id] = asyncio.Lock()
    
    background_tasks.add_task(run_workflow, workflow_run_id, workflow)
    
    return {"workflow_run_id": workflow_run_id}

@app.get("/workflow-runs")
async def list_workflow_runs():
    return list(workflow_runs.values())

@app.get("/workflow-runs/{workflow_run_id}")
async def get_workflow_run(workflow_run_id: str):
    if workflow_run_id not in workflow_runs:
        raise HTTPException(status_code=404, detail="Workflow run not found")
    return workflow_runs[workflow_run_id]

# WebSocket endpoint for real-time updates
@app.websocket("/ws/{workflow_run_id}")
async def websocket_endpoint(websocket: WebSocket, workflow_run_id: str):
    await manager.connect(websocket, workflow_run_id)
    try:
        while True:
            # Keep connection alive
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, workflow_run_id)
    except Exception as e:
        print(f"WebSocket error: {e}")
        manager.disconnect(websocket, workflow_run_id)

# Workflow execution logic
async def run_workflow(workflow_run_id: str, workflow: dict):
    unbound_client = None
    try:
        unbound_client = UnboundClient()
        workflow_run = workflow_runs[workflow_run_id]
        workflow_run["status"] = "running"
        
        # Sort steps by order
        steps = sorted(workflow["steps"], key=lambda x: x["order"])
        
        previous_outputs = {}  # Store outputs from previous steps
        
        for i, step_data in enumerate(steps):
            step = Step(**step_data)
            workflow_run["current_step"] = i
            step_result = {
                "step_id": step.id,
                "step_name": step.name,
                "status": StepStatus.RUNNING,
                "attempts": 0,
                "output": None,
                "error": None,
                "model_used": step.model,
                "started_at": datetime.now().isoformat()
            }
            
            # Notify clients - step started
            await manager.broadcast({
                "type": "step_started",
                "workflow_run_id": workflow_run_id,
                "step_index": i,
                "step_id": step.id,
                "step_name": step.name,
            }, workflow_run_id)
            
            # Execute step with retries
            success = False
            last_error = None
            
            for attempt in range(step.max_retries + 1):
                try:
                    # Prepare prompt with context from previous steps
                    prompt = step.prompt
                    
                    if step.include_previous_output and i > 0 and previous_outputs:
                        # Inject context from previous step
                        prev_step_idx = i - 1
                        prev_output = previous_outputs.get(prev_step_idx, "")
                        # Limit context to avoid token overflow
                        prev_output_limited = prev_output[:1000] if len(prev_output) > 1000 else prev_output
                        prompt = f"{prompt}\n\n[Previous step output for context]:\n{prev_output_limited}"
                    
                    messages = [{"role": "user", "content": prompt}]
                    
                    # Call Unbound API
                    response = await unbound_client.generate(
                        model=step.model,
                        messages=messages,
                        temperature=step.temperature,
                        max_tokens=step.max_tokens
                    )
                    
                    # Extract content
                    content = response['choices'][0]['message']['content']
                    step_result['output'] = content
                    step_result['attempts'] = attempt + 1
                    
                    # Check completion criteria
                    if check_completion(step.completion_criteria, content):
                        step_result['status'] = StepStatus.COMPLETED
                        success = True
                        previous_outputs[i] = content  # Store for next step
                        break
                    else:
                        last_error = "Completion criteria not met"
                        step_result['error'] = last_error
                        
                        # Notify about failed attempt
                        await manager.broadcast({
                            "type": "step_attempt_failed",
                            "workflow_run_id": workflow_run_id,
                            "step_index": i,
                            "attempt": attempt + 1,
                            "error": last_error,
                        }, workflow_run_id)
                        
                        if attempt < step.max_retries:
                            await asyncio.sleep(2)  # Delay before retry
                            
                except Exception as e:
                    last_error = str(e)
                    step_result['error'] = last_error
                    
                    # Notify about error
                    await manager.broadcast({
                        "type": "step_error",
                        "workflow_run_id": workflow_run_id,
                        "step_index": i,
                        "attempt": attempt + 1,
                        "error": last_error,
                    }, workflow_run_id)
                    
                    if attempt < step.max_retries:
                        await asyncio.sleep(2)  # Delay before retry
            
            # Mark step as failed if all retries exhausted
            if not success:
                step_result['status'] = StepStatus.FAILED
                step_result['completed_at'] = datetime.now().isoformat()
                workflow_run["results"].append(step_result)
                workflow_run["status"] = "failed"
                workflow_run["error"] = f"Step {i+1} ({step.name}) failed after {step.max_retries + 1} attempts: {last_error}"
                
                await manager.broadcast({
                    "type": "step_completed",
                    "workflow_run_id": workflow_run_id,
                    "step_index": i,
                    "result": step_result
                }, workflow_run_id)
                
                break
            else:
                step_result['completed_at'] = datetime.now().isoformat()
                workflow_run["results"].append(step_result)
                
                await manager.broadcast({
                    "type": "step_completed",
                    "workflow_run_id": workflow_run_id,
                    "step_index": i,
                    "result": step_result
                }, workflow_run_id)
                
                await asyncio.sleep(0.5)  # Small delay between steps
        
        # Mark as completed if all steps succeeded
        if workflow_run["status"] != "failed":
            workflow_run["status"] = "completed"
            
        workflow_run["completed_at"] = datetime.now().isoformat()
        
        await manager.broadcast({
            "type": "workflow_completed",
            "workflow_run_id": workflow_run_id,
            "status": workflow_run["status"],
            "results": workflow_run["results"]
        }, workflow_run_id)
        
    except Exception as e:
        print(f"Error in run_workflow: {str(e)}")
        if workflow_run_id in workflow_runs:
            workflow_runs[workflow_run_id]["status"] = "failed"
            workflow_runs[workflow_run_id]["error"] = str(e)
            workflow_runs[workflow_run_id]["completed_at"] = datetime.now().isoformat()
            
            await manager.broadcast({
                "type": "workflow_failed",
                "workflow_run_id": workflow_run_id,
                "error": str(e)
            }, workflow_run_id)
    finally:
        if unbound_client:
            await unbound_client.close()

def check_completion(criteria: CompletionCriteria, content: str) -> bool:
    """Check if the output meets completion criteria"""
    try:
        text = content or ""
        if criteria.type == "none":
            return True
        elif criteria.type == "contains":
            if criteria.value:
                return criteria.value in text
            return True
        elif criteria.type == "regex":
            if not criteria.value:
                return True
            # fullmatch if anchored, otherwise search
            if criteria.value.startswith("^") or criteria.value.endswith("$"):
                return bool(re.fullmatch(criteria.value, text))
            return bool(re.search(criteria.value, text))
        elif criteria.type == "json":
            try:
                json.loads(text)
                return True
            except:
                return False
        elif criteria.type == "custom":
            # Treat custom as regex for now
            if not criteria.value:
                return True
            if criteria.value.startswith("^") or criteria.value.endswith("$"):
                return bool(re.fullmatch(criteria.value, text))
            return bool(re.search(criteria.value, text))
        return True
    except Exception as e:
        print(f"Error checking completion: {e}")
        return False
    
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
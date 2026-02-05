import axios from 'axios'

const API_BASE_URL = 'http://localhost:8000'

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const workflowApi = {
  // Workflows
  listWorkflows: async () => {
    return apiClient.get('/workflows')
  },

  getWorkflow: async (id: string) => {
    return apiClient.get(`/workflows/${id}`)
  },

  createWorkflow: async (data: any) => {
    return apiClient.post('/workflows', data)
  },

  updateWorkflow: async (id: string, data: any) => {
    return apiClient.put(`/workflows/${id}`, data)
  },

  deleteWorkflow: async (id: string) => {
    return apiClient.delete(`/workflows/${id}`)
  },

  // Workflow Execution
  executeWorkflow: async (id: string) => {
    return apiClient.post(`/workflows/${id}/execute`)
  },

  // Workflow Runs
  getWorkflowRun: async (id: string) => {
    return apiClient.get(`/workflow-runs/${id}`)
  },

  listWorkflowRuns: async () => {
    return apiClient.get('/workflow-runs')
  },
}
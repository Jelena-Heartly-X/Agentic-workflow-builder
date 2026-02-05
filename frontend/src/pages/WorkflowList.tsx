import { useQuery, useQueryClient } from '@tanstack/react-query'
import { workflowApi } from '../api/workflowApi'
import {
  Button,
  Card,
  Container,
  Group,
  Title,
  Text,
  ActionIcon,
  Badge,
  Grid,
  Stack,
  Modal,
  Alert,
} from '@mantine/core'
import { Link } from 'react-router-dom'
import {
  IconPlus,
  IconPlayerPlay,
  IconEdit,
  IconTrash,
  IconHistory,
  IconAlertCircle,
} from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'
import { useState } from 'react'

interface Workflow {
  id: string
  name: string
  description: string
  steps: any[]
  created_at?: string
  updated_at?: string
}

export default function WorkflowList() {
  const queryClient = useQueryClient()
  const [isRunning, setIsRunning] = useState<Record<string, boolean>>({})
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  const { data: workflows, isLoading } = useQuery({
    queryKey: ['workflows'],
    queryFn: () =>
      workflowApi.listWorkflows().then((res: any) => {
        const data = res.data || res
        return Array.isArray(data) ? data : []
      }),
    refetchInterval: 2000, // Refetch every 2 seconds
  })

  const handleExecuteWorkflow = async (workflowId: string, workflowName: string) => {
    setIsRunning((prev) => ({ ...prev, [workflowId]: true }))
    try {
      const result = await workflowApi.executeWorkflow(workflowId)
      const runId = result.data?.workflow_run_id || result.workflow_run_id
      
      if (runId) {
        notifications.show({
          title: 'Success',
          message: 'Workflow execution started',
          color: 'green',
        })
        
        // Navigate to run page after a short delay
        setTimeout(() => {
          window.location.href = `/runs/${runId}`
        }, 500)
      }
    } catch (error: any) {
      console.error('Error executing workflow:', error)
      notifications.show({
        title: 'Error',
        message: 'Failed to execute workflow',
        color: 'red',
      })
    } finally {
      setIsRunning((prev) => ({ ...prev, [workflowId]: false }))
    }
  }

  const handleDeleteWorkflow = async (workflowId: string) => {
    try {
      await workflowApi.deleteWorkflow(workflowId)
      notifications.show({
        title: 'Success',
        message: 'Workflow deleted successfully',
        color: 'green',
      })
      queryClient.invalidateQueries({ queryKey: ['workflows'] })
      setDeleteConfirmId(null)
    } catch (error) {
      console.error('Error deleting workflow:', error)
      notifications.show({
        title: 'Error',
        message: 'Failed to delete workflow',
        color: 'red',
      })
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <Container size="lg" py="xl">
      <Group justify="space-between" mb="xl">
        <div>
          <Title>Workflows</Title>
          <Text size="sm" c="dimmed">
            Create and manage your AI workflows
          </Text>
        </div>
        <Button
          component={Link}
          to="/workflows/new"
          leftSection={<IconPlus size={16} />}
          size="md"
        >
          New Workflow
        </Button>
      </Group>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <Text c="dimmed">Loading workflows...</Text>
        </div>
      ) : !workflows || workflows.length === 0 ? (
        <Alert icon={<IconAlertCircle size={16} />} color="blue" mb="lg">
          No workflows yet. Create your first workflow to get started!
        </Alert>
      ) : (
        <Grid>
          {workflows.map((workflow: Workflow) => (
            <Grid.Col key={workflow.id} span={{ base: 12, sm: 6, md: 4 }}>
              <Card shadow="sm" padding="lg" radius="md" withBorder h="100%">
                <Stack gap="md" h="100%">
                  <div>
                    <Title order={4} lineClamp={2}>
                      {workflow.name}
                    </Title>
                    <Text size="sm" c="dimmed" lineClamp={2} mt="xs">
                      {workflow.description || 'No description'}
                    </Text>
                  </div>

                  <div>
                    <Badge size="sm" variant="light">
                      {workflow.steps?.length || 0} steps
                    </Badge>
                    {workflow.created_at && (
                      <Text size="xs" c="dimmed" mt="xs">
                        Created: {formatDate(workflow.created_at)}
                      </Text>
                    )}
                  </div>

                  <Group grow mt="auto">
                    <Button
                      size="sm"
                      variant="light"
                      leftSection={<IconPlayerPlay size={14} />}
                      onClick={() => handleExecuteWorkflow(workflow.id, workflow.name)}
                      loading={isRunning[workflow.id]}
                    >
                      Run
                    </Button>
                    <ActionIcon
                      component={Link}
                      to={`/workflows/${workflow.id}`}
                      color="blue"
                      title="Edit workflow"
                      variant="light"
                    >
                      <IconEdit size={16} />
                    </ActionIcon>
                    <ActionIcon
                      color="red"
                      title="Delete workflow"
                      variant="light"
                      onClick={() => setDeleteConfirmId(workflow.id)}
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Group>
                </Stack>
              </Card>
            </Grid.Col>
          ))}
        </Grid>
      )}

      {/* Delete confirmation modal */}
      <Modal
        opened={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="Delete Workflow"
        centered
      >
        <Stack gap="md">
          <Text>Are you sure you want to delete this workflow? This action cannot be undone.</Text>
          <Group grow>
            <Button variant="default" onClick={() => setDeleteConfirmId(null)}>
              Cancel
            </Button>
            <Button
              color="red"
              onClick={() => {
                if (deleteConfirmId) {
                  handleDeleteWorkflow(deleteConfirmId)
                }
              }}
            >
              Delete
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  )
}
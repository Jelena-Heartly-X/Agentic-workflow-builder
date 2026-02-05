import { useParams, useNavigate } from 'react-router-dom'
import {
  Container,
  Title,
  Text,
  Card,
  Group,
  Badge,
  Stack,
  Button,
  Progress,
  Loader,
  ThemeIcon,
  Accordion,
  CopyButton,
  ActionIcon,
  Alert,
  Grid,
  Paper,
} from '@mantine/core'
import { useQuery } from '@tanstack/react-query'
import { workflowApi } from '../api/workflowApi'
import { useEffect, useState, useRef } from 'react'
import {
  IconCheck,
  IconX,
  IconClock,
  IconAlertCircle,
  IconCopy,
  IconCheck as IconCheckmark,
  IconArrowRight,
  IconRefresh,
} from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'

interface StepResult {
  step_id: string
  step_name: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  attempts: number
  output: string
  error?: string
  model_used: string
  started_at: string
}

interface WorkflowRunData {
  id: string
  workflow_id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  current_step: number
  results: StepResult[]
  error?: string
  started_at?: string
  completed_at?: string
}

export default function WorkflowRun() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [run, setRun] = useState<WorkflowRunData | null>(null)
  const [ws, setWs] = useState<WebSocket | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const wsRef = useRef<WebSocket | null>(null)

  // Initial fetch
  const { data: initialRun, isLoading, refetch } = useQuery({
    queryKey: ['workflow-run', id],
    queryFn: () =>
      workflowApi.getWorkflowRun(id!).then((res: any) => {
        const data = res.data || res
        setRun(data)
        return data
      }),
    enabled: !!id,
    refetchInterval: autoRefresh && run?.status === 'running' ? 2000 : false,
  })

  // WebSocket connection
  useEffect(() => {
    if (!id) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//localhost:8000/ws/${id}`

    try {
      const socket = new WebSocket(wsUrl)

      socket.onopen = () => {
        console.log('WebSocket connected')
        wsRef.current = socket
      }

      socket.onmessage = (event) => {
        const message = JSON.parse(event.data)
        console.log('WebSocket message:', message)

        setRun((prevRun) => {
          if (!prevRun) return prevRun

          switch (message.type) {
            case 'step_started':
              return {
                ...prevRun,
                current_step: message.step_index,
              }

            case 'step_completed':
              const updatedResults = [...prevRun.results]
              updatedResults[message.step_index] = message.result
              return {
                ...prevRun,
                results: updatedResults,
              }

            case 'step_attempt_failed':
            case 'step_error':
              // Update the current step with error info
              return prevRun

            case 'workflow_completed':
              return {
                ...prevRun,
                status: message.status,
                results: message.results || prevRun.results,
              }

            case 'workflow_failed':
              return {
                ...prevRun,
                status: 'failed',
                error: message.error,
              }

            default:
              return prevRun
          }
        })
      }

      socket.onerror = (error) => {
        console.error('WebSocket error:', error)
      }

      socket.onclose = () => {
        console.log('WebSocket disconnected')
        wsRef.current = null
      }

      return () => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.close()
        }
      }
    } catch (error) {
      console.error('Error creating WebSocket:', error)
    }
  }, [id])

  if (isLoading && !run) {
    return (
      <Container size="lg" py="xl">
        <Group justify="center" mt="xl">
          <Loader />
          <Text>Loading workflow run...</Text>
        </Group>
      </Container>
    )
  }

  if (!run) {
    return (
      <Container size="lg" py="xl">
        <Alert icon={<IconAlertCircle size={16} />} color="red">
          Workflow run not found
        </Alert>
        <Button onClick={() => navigate('/')} mt="md">
          Back to Workflows
        </Button>
      </Container>
    )
  }

  const isCompleted = run.status === 'completed' || run.status === 'failed'
  const successCount = run.results.filter((r) => r.status === 'completed').length
  const failureCount = run.results.filter((r) => r.status === 'failed').length
  const progress = run.results.length > 0 ? (successCount / run.results.length) * 100 : 0

  const formatDate = (dateString?: string) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleTimeString()
  }

  const formatDuration = (start?: string, end?: string) => {
    if (!start) return ''
    const startTime = new Date(start).getTime()
    const endTime = end ? new Date(end).getTime() : Date.now()
    const seconds = Math.floor((endTime - startTime) / 1000)
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    return `${minutes}m ${seconds % 60}s`
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <IconCheck size={16} />
      case 'failed':
        return <IconX size={16} />
      case 'running':
        return <Loader size={16} />
      default:
        return <IconClock size={16} />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'green'
      case 'failed':
        return 'red'
      case 'running':
        return 'blue'
      default:
        return 'gray'
    }
  }

  return (
    <Container size="xl" py="xl">
      <Group justify="space-between" mb="xl">
        <div>
          <Group gap="xs">
            <Title order={2}>Workflow Execution</Title>
            <Badge size="lg" color={getStatusColor(run.status)} variant="dot">
              {run.status.toUpperCase()}
            </Badge>
          </Group>
          <Text size="sm" c="dimmed" mt="xs">
            Run ID: {id}
          </Text>
        </div>
        <Button variant="default" onClick={() => navigate('/')}>
          Back
        </Button>
      </Group>

      <Grid mb="xl">
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <Paper p="md" radius="md" withBorder>
            <Group gap="xs" mb="xs">
              <Title order={4}>Progress</Title>
              {run.status === 'running' && (
                <Loader size="xs" />
              )}
            </Group>
            <Text size="sm" c="dimmed" mb="md">
              {successCount} completed, {failureCount} failed of {run.results.length} steps
            </Text>
            <Progress value={progress} color={failureCount > 0 ? 'red' : 'green'} />
            {run.started_at && (
              <Text size="xs" c="dimmed" mt="md">
                Duration: {formatDuration(run.started_at, run.completed_at)}
              </Text>
            )}
          </Paper>
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <Paper p="md" radius="md" withBorder>
            <Group gap="xs" mb="xs">
              <Title order={4}>Summary</Title>
            </Group>
            <Stack gap="xs" size="sm">
              <Group justify="space-between">
                <Text size="sm">Total Steps:</Text>
                <Badge>{run.results.length}</Badge>
              </Group>
              <Group justify="space-between">
                <Text size="sm">Completed:</Text>
                <Badge color="green">{successCount}</Badge>
              </Group>
              <Group justify="space-between">
                <Text size="sm">Failed:</Text>
                <Badge color="red">{failureCount}</Badge>
              </Group>
            </Stack>
          </Paper>
        </Grid.Col>
      </Grid>

      {run.error && (
        <Alert icon={<IconAlertCircle size={16} />} color="red" mb="xl">
          <Text fw={500}>Workflow Error</Text>
          <Text size="sm">{run.error}</Text>
        </Alert>
      )}

      <Stack gap="md">
        <Title order={3}>Steps</Title>

        {run.results.length === 0 ? (
          <Paper p="md" ta="center" bg="gray.0">
            <Text c="dimmed">Waiting for steps to execute...</Text>
          </Paper>
        ) : (
          <Accordion>
            {run.results.map((result, index) => (
              <Accordion.Item key={result.step_id} value={result.step_id}>
                <Accordion.Control
                  icon={
                    <ThemeIcon
                      color={getStatusColor(result.status)}
                      variant="light"
                      radius="md"
                    >
                      {getStatusIcon(result.status)}
                    </ThemeIcon>
                  }
                >
                  <Group justify="space-between" grow>
                    <div>
                      <Text fw={500}>
                        Step {index + 1}: {result.step_name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {result.model_used} • {result.attempts} attempt(s)
                      </Text>
                    </div>
                    <Badge
                      size="sm"
                      color={getStatusColor(result.status)}
                      variant="dot"
                      rightSection={
                        result.status === 'running' && <Loader size={12} />
                      }
                    >
                      {result.status}
                    </Badge>
                  </Group>
                </Accordion.Control>

                <Accordion.Panel>
                  <Stack gap="md">
                    <div>
                      <Text fw={500} size="sm" mb="xs">
                        Details
                      </Text>
                      <Group gap="lg">
                        <div>
                          <Text size="xs" c="dimmed">
                            Model
                          </Text>
                          <Text size="sm">{result.model_used}</Text>
                        </div>
                        <div>
                          <Text size="xs" c="dimmed">
                            Attempts
                          </Text>
                          <Text size="sm">{result.attempts}</Text>
                        </div>
                        <div>
                          <Text size="xs" c="dimmed">
                            Started
                          </Text>
                          <Text size="sm">{formatDate(result.started_at)}</Text>
                        </div>
                      </Group>
                    </div>

                    {result.error && (
                      <Alert icon={<IconAlertCircle size={16} />} color="red">
                        <Text size="sm" fw={500}>
                          Error
                        </Text>
                        <Text size="sm">{result.error}</Text>
                      </Alert>
                    )}

                    {result.output && (
                      <div>
                        <Group justify="space-between" mb="xs">
                          <Text fw={500} size="sm">
                            Output
                          </Text>
                          <CopyButton value={result.output}>
                            {({ copied, copy }) => (
                              <ActionIcon
                                color={copied ? 'teal' : 'gray'}
                                onClick={copy}
                                size="xs"
                                variant="light"
                              >
                                {copied ? (
                                  <IconCheckmark size={14} />
                                ) : (
                                  <IconCopy size={14} />
                                )}
                              </ActionIcon>
                            )}
                          </CopyButton>
                        </Group>
                        <Paper
                          p="md"
                          radius="md"
                          bg="gray.0"
                          style={{ maxHeight: '300px', overflowY: 'auto' }}
                        >
                          <Text
                            size="xs"
                            style={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}
                          >
                            {result.output}
                          </Text>
                        </Paper>
                      </div>
                    )}
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>
        )}
      </Stack>

      {isCompleted && (
        <Group justify="center" mt="xl">
          <Button onClick={() => navigate('/')}>Back to Workflows</Button>
        </Group>
      )}
    </Container>
  )
}
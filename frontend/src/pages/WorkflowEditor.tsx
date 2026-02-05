import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Button,
  Container,
  TextInput,
  Textarea,
  Stack,
  Title,
  Text,
  Card,
  Group,
  Badge,
  Select,
  NumberInput,
  Slider,
  Grid,
  ActionIcon,
  Modal,
  Paper,
  Tabs,
  Divider,
  Checkbox,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { workflowApi } from '../api/workflowApi'
import { v4 as uuidv4 } from 'uuid'
import { notifications } from '@mantine/notifications'
import { IconPlus, IconTrash, IconEdit, IconArrowUp, IconArrowDown } from '@tabler/icons-react'

const MODELS = [
  { value: 'kimi-k2p5', label: 'Kimi K2 Plus (Advanced)' },
  { value: 'kimi-k2-instruct-0905', label: 'Kimi K2 Instruct' },
]

const CRITERIA_TYPES = [
  { value: 'none', label: 'No validation (always passes)' },
  { value: 'contains', label: 'Contains text' },
  { value: 'regex', label: 'Matches regex pattern' },
  { value: 'json', label: 'Valid JSON' },
  { value: 'custom', label: 'Custom validation' },
]

interface Step {
  id: string
  name: string
  model: string
  prompt: string
  completion_criteria: {
    type: string
    value?: string
    max_retries: number
  }
  order: number
  max_retries: number
  temperature: number
  max_tokens: number
  include_previous_output: boolean
}

interface WorkflowData {
  id: string
  name: string
  description: string
  steps: Step[]
}

export default function WorkflowEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [steps, setSteps] = useState<Step[]>([])
  const [editingStep, setEditingStep] = useState<Step | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'workflow' | 'steps'>('workflow')

  const form = useForm<WorkflowData>({
    initialValues: {
      id: '',
      name: '',
      description: '',
      steps: [],
    },
    validate: {
      name: (value) => (!value ? 'Workflow name is required' : null),
    },
  })

  useEffect(() => {
    if (id && id !== 'new') {
      workflowApi
        .getWorkflow(id)
        .then((res: any) => {
          const workflow = res.data || res
          form.setValues({
            id: workflow.id,
            name: workflow.name,
            description: workflow.description,
            steps: workflow.steps || [],
          })
          setSteps(workflow.steps || [])
        })
        .catch((err: any) => {
          console.error('Error fetching workflow:', err)
          notifications.show({
            title: 'Error',
            message: 'Failed to load workflow',
            color: 'red',
          })
        })
    } else {
      form.setFieldValue('id', uuidv4())
    }
  }, [id])

  const handleAddStep = () => {
    setEditingStep({
      id: uuidv4(),
      name: '',
      model: 'kimi-k2p5',
      prompt: '',
      completion_criteria: {
        type: 'none',
        value: '',
        max_retries: 3,
      },
      order: steps.length,
      max_retries: 3,
      temperature: 0.7,
      max_tokens: 2000,
      include_previous_output: true,
    })
    setIsModalOpen(true)
  }

  const handleEditStep = (step: Step) => {
    setEditingStep({ ...step })
    setIsModalOpen(true)
  }

  const handleSaveStep = () => {
    if (!editingStep) return

    if (!editingStep.name.trim()) {
      notifications.show({
        title: 'Error',
        message: 'Step name is required',
        color: 'red',
      })
      return
    }

    if (!editingStep.prompt.trim()) {
      notifications.show({
        title: 'Error',
        message: 'Step prompt is required',
        color: 'red',
      })
      return
    }

    const existingIndex = steps.findIndex((s) => s.id === editingStep.id)

    if (existingIndex >= 0) {
      const updatedSteps = [...steps]
      updatedSteps[existingIndex] = editingStep
      setSteps(updatedSteps)
    } else {
      setSteps([...steps, editingStep])
    }

    setIsModalOpen(false)
    setEditingStep(null)
    notifications.show({
      title: 'Success',
      message: 'Step saved successfully',
      color: 'green',
    })
  }

  const handleDeleteStep = (stepId: string) => {
    setSteps(steps.filter((s) => s.id !== stepId))
    notifications.show({
      title: 'Success',
      message: 'Step deleted',
      color: 'green',
    })
  }

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    const newSteps = [...steps]
    if (direction === 'up' && index > 0) {
      ;[newSteps[index], newSteps[index - 1]] = [newSteps[index - 1], newSteps[index]]
    } else if (direction === 'down' && index < newSteps.length - 1) {
      ;[newSteps[index], newSteps[index + 1]] = [newSteps[index + 1], newSteps[index]]
    }
    // Update order field
    newSteps.forEach((step, idx) => {
      step.order = idx
    })
    setSteps(newSteps)
  }

  const handleSubmit = async (values: WorkflowData) => {
    if (steps.length === 0) {
      notifications.show({
        title: 'Error',
        message: 'Workflow must have at least one step',
        color: 'red',
      })
      return
    }

    setIsLoading(true)
    try {
      const workflowData = {
        ...values,
        steps: steps,
      }

      if (id === 'new' || id === undefined) {
        await workflowApi.createWorkflow(workflowData)
        notifications.show({
          title: 'Success',
          message: 'Workflow created successfully',
          color: 'green',
        })
      } else {
        await workflowApi.updateWorkflow(id, workflowData)
        notifications.show({
          title: 'Success',
          message: 'Workflow updated successfully',
          color: 'green',
        })
      }
      navigate('/')
    } catch (error) {
      console.error('Error saving workflow:', error)
      notifications.show({
        title: 'Error',
        message: 'Failed to save workflow',
        color: 'red',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Container size="xl" py="xl">
      <Group justify="space-between" mb="xl">
        <Title>{id === 'new' ? 'Create New Workflow' : 'Edit Workflow'}</Title>
        <Button variant="default" onClick={() => navigate('/')}>
          Back
        </Button>
      </Group>

      <Tabs value={activeTab} onChange={setActiveTab}>
        <Tabs.List>
          <Tabs.Tab value="workflow">Workflow Details</Tabs.Tab>
          <Tabs.Tab value="steps">Steps ({steps.length})</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="workflow" pt="xl">
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack>
              <TextInput
                label="Workflow Name"
                placeholder="My Awesome Workflow"
                required
                {...form.getInputProps('name')}
              />

              <Textarea
                label="Description"
                placeholder="What does this workflow do?"
                minRows={3}
                {...form.getInputProps('description')}
              />

              <Group justify="flex-end" mt="xl">
                <Button variant="default" onClick={() => navigate('/')}>
                  Cancel
                </Button>
                <Button type="submit" loading={isLoading}>
                  Save Workflow
                </Button>
              </Group>
            </Stack>
          </form>
        </Tabs.Panel>

        <Tabs.Panel value="steps" pt="xl">
          <Stack>
            {steps.length === 0 ? (
              <Paper p="md" ta="center" bg="gray.0">
                <Text c="dimmed">No steps yet. Add your first step to get started!</Text>
              </Paper>
            ) : (
              steps.map((step, index) => (
                <Card key={step.id} shadow="sm" padding="lg" radius="md" withBorder>
                  <Group justify="space-between" mb="md">
                    <div>
                      <Group gap="xs">
                        <Badge size="lg">{index + 1}</Badge>
                        <Title order={4}>{step.name}</Title>
                      </Group>
                      <Text size="sm" c="dimmed" mt="xs">
                        Model: {MODELS.find((m) => m.value === step.model)?.label}
                      </Text>
                    </div>
                    <Group gap="xs">
                      <ActionIcon color="blue" onClick={() => handleEditStep(step)} title="Edit step">
                        <IconEdit size={16} />
                      </ActionIcon>
                      <ActionIcon color="red" onClick={() => handleDeleteStep(step.id)} title="Delete step">
                        <IconTrash size={16} />
                      </ActionIcon>
                      {index > 0 && (
                        <ActionIcon color="gray" onClick={() => handleMoveStep(index, 'up')} title="Move up">
                          <IconArrowUp size={16} />
                        </ActionIcon>
                      )}
                      {index < steps.length - 1 && (
                        <ActionIcon color="gray" onClick={() => handleMoveStep(index, 'down')} title="Move down">
                          <IconArrowDown size={16} />
                        </ActionIcon>
                      )}
                    </Group>
                  </Group>

                  <Divider mb="md" />

                  <Text size="sm" lineClamp={2} c="dimmed">
                    {step.prompt}
                  </Text>
                </Card>
              ))
            )}

            <Button onClick={handleAddStep} leftSection={<IconPlus size={16} />} fullWidth variant="dashed">
              Add Step
            </Button>

            <Group justify="flex-end" mt="xl">
              <Button variant="default" onClick={() => navigate('/')}>
                Cancel
              </Button>
              <Button onClick={() => form.onSubmit(handleSubmit)()} loading={isLoading} disabled={steps.length === 0}>
                Save Workflow
              </Button>
            </Group>
          </Stack>
        </Tabs.Panel>
      </Tabs>

      {/* Step Editor Modal */}
      <Modal
        opened={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingStep(null)
        }}
        title={editingStep ? `Edit Step: ${editingStep.name || 'New Step'}` : 'Add New Step'}
        size="lg"
        scrollAreaComponent={Paper}
      >
        {editingStep && (
          <Stack>
            <TextInput
              label="Step Name"
              placeholder="e.g., Generate Code, Validate JSON, etc."
              required
              value={editingStep.name}
              onChange={(e) =>
                setEditingStep({
                  ...editingStep,
                  name: e.currentTarget.value,
                })
              }
            />

            <Select
              label="Model"
              placeholder="Select a model"
              data={MODELS}
              value={editingStep.model}
              onChange={(value) =>
                setEditingStep({
                  ...editingStep,
                  model: value || 'kimi-k2p5',
                })
              }
            />

            <Textarea
              label="Prompt"
              placeholder="Enter the prompt for this step. It will receive context from the previous step if enabled."
              minRows={6}
              required
              value={editingStep.prompt}
              onChange={(e) =>
                setEditingStep({
                  ...editingStep,
                  prompt: e.currentTarget.value,
                })
              }
            />

            <Select
              label="Completion Criteria"
              placeholder="How to validate the output"
              data={CRITERIA_TYPES}
              value={editingStep.completion_criteria.type}
              onChange={(value) =>
                setEditingStep({
                  ...editingStep,
                  completion_criteria: {
                    ...editingStep.completion_criteria,
                    type: value || 'none',
                  },
                })
              }
            />

            {editingStep.completion_criteria.type !== 'none' && editingStep.completion_criteria.type !== 'json' && (
              <TextInput
                label={editingStep.completion_criteria.type === 'contains' ? 'Text to find' : 'Regex pattern'}
                placeholder={
                  editingStep.completion_criteria.type === 'contains' ? 'e.g., SUCCESS' : 'e.g., ^def \\w+.*:'
                }
                value={editingStep.completion_criteria.value || ''}
                onChange={(e) =>
                  setEditingStep({
                    ...editingStep,
                    completion_criteria: {
                      ...editingStep.completion_criteria,
                      value: e.currentTarget.value,
                    },
                  })
                }
              />
            )}

            <NumberInput
              label="Max Retries"
              description="Number of times to retry if completion criteria not met"
              min={0}
              max={10}
              value={editingStep.max_retries}
              onChange={(value) =>
                setEditingStep({
                  ...editingStep,
                  max_retries: value || 3,
                })
              }
            />

            <Grid>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Slider
                  label="Temperature"
                  description="Lower = deterministic, Higher = creative"
                  min={0}
                  max={2}
                  step={0.1}
                  value={editingStep.temperature}
                  onChange={(value) =>
                    setEditingStep({
                      ...editingStep,
                      temperature: value,
                    })
                  }
                  marks={[
                    { value: 0, label: '0' },
                    { value: 1, label: '1' },
                    { value: 2, label: '2' },
                  ]}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <NumberInput
                  label="Max Tokens"
                  description="Maximum response length"
                  min={100}
                  max={4000}
                  step={100}
                  value={editingStep.max_tokens}
                  onChange={(value) =>
                    setEditingStep({
                      ...editingStep,
                      max_tokens: value || 2000,
                    })
                  }
                />
              </Grid.Col>
            </Grid>

            <Checkbox
              label="Include previous step output as context"
              checked={editingStep.include_previous_output}
              onChange={(e) =>
                setEditingStep({
                  ...editingStep,
                  include_previous_output: e.currentTarget.checked,
                })
              }
            />

            <Group grow>
              <Button
                variant="default"
                onClick={() => {
                  setIsModalOpen(false)
                  setEditingStep(null)
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleSaveStep}>Save Step</Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Container>
  )
}
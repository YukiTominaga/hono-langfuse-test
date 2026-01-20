import { vertex } from '@ai-sdk/google-vertex'
import {
  getActiveTraceId,
  startActiveObservation,
  startObservation,
  updateActiveObservation,
  updateActiveTrace,
} from '@langfuse/tracing'
import { generateText, stepCountIs, tool } from 'ai'
import { Hono } from 'hono'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'

type ToolBody = {
  prompt?: string
  userId?: string
  sessionId?: string
  tags?: string[]
}

const app = new Hono()
const model = vertex('gemini-3-flash-preview')
const defaultTelemetry = {
  isEnabled: true,
  recordInputs: true,
  recordOutputs: true,
}

const calculatorTool = tool({
  description: '四則演算を実行する',
  inputSchema: z.object({
    a: z.number().describe('左辺'),
    b: z.number().describe('右辺'),
    op: z.enum(['add', 'sub', 'mul', 'div']).describe('演算子'),
  }),
  execute: async ({ a, b, op }) => {
    const toolObservation = startObservation(
      'calculator',
      { input: { a, b, op } },
      { asType: 'tool' }
    )

    let result = 0
    switch (op) {
      case 'add':
        result = a + b
        break
      case 'sub':
        result = a - b
        break
      case 'mul':
        result = a * b
        break
      case 'div':
        result = b === 0 ? 0 : a / b
        break
      default:
        result = 0
    }

    const output = { result }
    toolObservation.update({ output })
    toolObservation.end()

    return output
  },
})

app.post('/', (c) =>
  startActiveObservation('http.trace.tool', async () => {
    const body = (await c.req.json().catch(() => ({}))) as ToolBody
    const prompt =
      body.prompt ?? '次の計算は必ずツールを使って答えて: 123 * 45'
    const userId = body.userId ?? 'demo-user'
    const sessionId = body.sessionId ?? 'demo-session'
    const tags =
      Array.isArray(body.tags) && body.tags.length > 0
        ? body.tags
        : ['vercel-ai', 'tool']

    updateActiveTrace({
      name: 'trace:tool',
      userId,
      sessionId,
      tags,
      input: { prompt },
      metadata: { route: 'langfuse/tool' },
    })

    const result = await generateText({
      model,
      prompt,
      tools: {
        calculator: calculatorTool,
      },
      stopWhen: stepCountIs(3),
      experimental_telemetry: {
        ...defaultTelemetry,
        functionId: 'trace-tool',
        metadata: { requestId: randomUUID(), route: 'langfuse/tool' },
      },
    })

    const lastStepText = [...result.steps]
      .reverse()
      .map((step) => step.text?.trim())
      .find((text) => text)
    const toolResults = result.steps
      .flatMap((step) => step.content)
      .filter((part) => (part as { type?: string }).type === 'tool-result')
      .map((part) => ({
        toolName: (part as { toolName?: string }).toolName,
        result: (part as { result?: unknown }).result,
      }))
    const finalText =
      result.text?.trim() || lastStepText || (toolResults.length ? 'tool' : '')

    updateActiveObservation({
      output: { text: finalText, toolResults },
    })
    updateActiveTrace({ output: { text: finalText, toolResults } })

    return c.json({ text: finalText, toolResults, traceId: getActiveTraceId() })
  })
)

export default app

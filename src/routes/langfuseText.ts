import { vertex } from '@ai-sdk/google-vertex'
import {
  getActiveTraceId,
  startActiveObservation,
  updateActiveObservation,
  updateActiveTrace,
} from '@langfuse/tracing'
import { generateText } from 'ai'
import { Hono } from 'hono'
import { randomUUID } from 'node:crypto'

type TextBody = {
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

app.post('/', (c) =>
  startActiveObservation('http.trace.text', async () => {
    const body = (await c.req.json().catch(() => ({}))) as TextBody
    const prompt = body.prompt ?? '簡潔に要約してください: Langfuseの特徴'
    const userId = body.userId ?? 'demo-user'
    const sessionId = body.sessionId ?? 'demo-session'
    const tags =
      Array.isArray(body.tags) && body.tags.length > 0
        ? body.tags
        : ['vercel-ai', 'text']

    updateActiveTrace({
      name: 'trace:text',
      userId,
      sessionId,
      tags,
      input: { prompt },
      metadata: { route: 'langfuse/text' },
    })

    const result = await generateText({
      model,
      prompt,
      experimental_telemetry: {
        ...defaultTelemetry,
        functionId: 'trace-text',
        metadata: { requestId: randomUUID(), route: 'langfuse/text' },
      },
    })

    updateActiveObservation({ output: { text: result.text } })
    updateActiveTrace({ output: { text: result.text } })
    return c.json({ text: result.text, traceId: getActiveTraceId() })
  })
)

export default app

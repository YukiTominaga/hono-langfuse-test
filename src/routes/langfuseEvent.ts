import { Hono } from 'hono'
import { generateText } from 'ai'
import { vertex } from '@ai-sdk/google-vertex'
import {
  getActiveTraceId,
  startActiveObservation,
  startObservation,
  updateActiveObservation,
  updateActiveTrace,
} from '@langfuse/tracing'
import { randomUUID } from 'node:crypto'

type EventBody = {
  prompt?: string
  message?: string
  level?: 'DEBUG' | 'DEFAULT' | 'WARNING' | 'ERROR'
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
  startActiveObservation('http.trace.event', async () => {
    const body = (await c.req.json().catch(() => ({}))) as EventBody
    const prompt = body.prompt ?? 'イベントと一緒に記録する短い応答を生成して'
    const message = body.message ?? 'ユーザー操作ログ'
    const level =
      body.level === 'DEBUG' ||
      body.level === 'WARNING' ||
      body.level === 'ERROR'
        ? body.level
        : 'DEFAULT'
    const userId = body.userId ?? 'demo-user'
    const sessionId = body.sessionId ?? 'demo-session'
    const tags =
      Array.isArray(body.tags) && body.tags.length > 0
        ? body.tags
        : ['vercel-ai', 'event']

    updateActiveTrace({
      name: 'trace:event',
      userId,
      sessionId,
      tags,
      input: { prompt, message },
      metadata: { route: 'langfuse/event' },
    })

    const result = await generateText({
      model,
      prompt,
      experimental_telemetry: {
        ...defaultTelemetry,
        functionId: 'trace-event',
        metadata: { requestId: randomUUID(), route: 'langfuse/event' },
      },
    })

    startObservation(
      'user-event',
      {
        input: { message },
        level,
        metadata: { route: 'langfuse/event' },
      },
      { asType: 'event' }
    )

    updateActiveObservation({ output: { text: result.text, message } })
    updateActiveTrace({ output: { text: result.text, message } })
    return c.json({ text: result.text, message, traceId: getActiveTraceId() })
  })
)

export default app

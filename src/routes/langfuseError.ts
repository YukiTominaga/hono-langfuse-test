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

type ErrorBody = {
  prompt?: string
  cause?: string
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
  startActiveObservation('http.trace.error', async () => {
    const body = (await c.req.json().catch(() => ({}))) as ErrorBody
    const prompt = body.prompt ?? 'エラー用の短いテキストを生成して'
    const cause = body.cause ?? 'intentional'
    const userId = body.userId ?? 'demo-user'
    const sessionId = body.sessionId ?? 'demo-session'
    const tags =
      Array.isArray(body.tags) && body.tags.length > 0
        ? body.tags
        : ['vercel-ai', 'error']

    updateActiveTrace({
      name: 'trace:error',
      userId,
      sessionId,
      tags,
      input: { prompt, cause },
      metadata: { route: 'langfuse/error' },
    })

    let generatedText: string | undefined

    try {
      const result = await generateText({
        model,
        prompt,
        experimental_telemetry: {
          ...defaultTelemetry,
          functionId: 'trace-error',
          metadata: { requestId: randomUUID(), route: 'langfuse/error' },
        },
      })
      generatedText = result.text

      throw new Error(`Intentional error: ${cause}`)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unknown error occurred'

      updateActiveObservation({
        level: 'ERROR',
        statusMessage: message,
        output: { error: message, generatedText },
      })
      updateActiveTrace({
        output: { error: message, generatedText },
      })

      return c.json(
        { error: message, generatedText, traceId: getActiveTraceId() },
        500
      )
    }
  })
)

export default app

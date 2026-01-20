import { vertex } from '@ai-sdk/google-vertex'
import {
  getActiveTraceId,
  startActiveObservation,
  updateActiveTrace,
} from '@langfuse/tracing'
import { generateText } from 'ai'
import { Hono } from 'hono'
import { randomUUID } from 'node:crypto'

type GenerationBody = {
  prompt?: string
  temperature?: number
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
  startActiveObservation('http.trace.generation', async (span) => {
    const body = (await c.req.json().catch(() => ({}))) as GenerationBody
    const prompt = body.prompt ?? 'Langfuseでgenerationを記録する例を示して'
    const temperature =
      typeof body.temperature === 'number' ? body.temperature : 0.2
    const userId = body.userId ?? 'demo-user'
    const sessionId = body.sessionId ?? 'demo-session'
    const tags =
      Array.isArray(body.tags) && body.tags.length > 0
        ? body.tags
        : ['vercel-ai', 'generation']

    updateActiveTrace({
      name: 'trace:generation',
      userId,
      sessionId,
      tags,
      input: { prompt, temperature },
      metadata: { route: 'langfuse/generation' },
    })

    const generation = span.startObservation(
      'llm.generation',
      {
        input: { prompt },
        model: 'gemini-3-flash-preview',
        modelParameters: { temperature },
      },
      { asType: 'generation' }
    )

    const result = await generateText({
      model,
      prompt,
      temperature,
      experimental_telemetry: {
        ...defaultTelemetry,
        functionId: 'trace-generation',
        metadata: { requestId: randomUUID(), route: 'langfuse/generation' },
      },
    })

    generation.update({ output: { text: result.text } })
    generation.end()
    updateActiveTrace({ output: { text: result.text } })

    return c.json({ text: result.text, traceId: getActiveTraceId() })
  })
)

export default app

import './otel.js'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import langfuseTextRoutes from './routes/langfuseText.js'
import langfuseGenerationRoutes from './routes/langfuseGeneration.js'
import langfuseEventRoutes from './routes/langfuseEvent.js'
import langfuseErrorRoutes from './routes/langfuseError.js'
import langfuseToolRoutes from './routes/langfuseTool.js'

const app = new Hono()

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

app.route('/langfuse/text', langfuseTextRoutes)
app.route('/langfuse/generation', langfuseGenerationRoutes)
app.route('/langfuse/event', langfuseEventRoutes)
app.route('/langfuse/error', langfuseErrorRoutes)
app.route('/langfuse/tool', langfuseToolRoutes)

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})

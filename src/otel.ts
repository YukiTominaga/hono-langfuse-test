import { LangfuseSpanProcessor } from '@langfuse/otel'
import { NodeSDK } from '@opentelemetry/sdk-node'

const sdk = new NodeSDK({
  spanProcessors: [new LangfuseSpanProcessor()],
})

void sdk.start()

const shutdown = async () => {
  await sdk.shutdown()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

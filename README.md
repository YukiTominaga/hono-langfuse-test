# Langfuse + Hono + Vercel AI SDK（Vertex AI）

Vertex AI（`gemini-3-flash-preview`）の `generateText` 呼び出しをLangfuseへ送信するサンプルです。

## セットアップ

```
npm install
```

### 環境変数

```
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_BASE_URL=https://langfuse.endpoints.ca-generativeai.cloud.goog/
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
```

## 起動

```
npm run dev
```

## エンドポイント（すべてPOST）

- `POST langfuse/text`
- `POST langfuse/generation`
- `POST langfuse/event`
- `POST langfuse/error`
- `POST langfuse/tool`

### curl例

```
curl -X POST "http://localhost:3000/langfuse/text" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"こんにちは"}'

curl -X POST "http://localhost:3000/langfuse/generation" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Langfuseの特徴を3行で","temperature":0.2}'

curl -X POST "http://localhost:3000/langfuse/event" \
  -H "Content-Type: application/json" \
  -d '{"message":"ユーザー操作ログ","prompt":"イベントに添える短い文章"}'

curl -X POST "http://localhost:3000/langfuse/error" \
  -H "Content-Type: application/json" \
  -d '{"cause":"intentional","prompt":"エラー用の短いテキスト"}'

curl -X POST "http://localhost:3000/langfuse/tool" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"必ずツールで計算して: 123 * 45"}'
```

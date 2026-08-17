import {
  streamText,
  type UIMessage,
  convertToModelMessages,
  createUIMessageStreamResponse,
  toUIMessageStream,
} from "ai"
import { buildSystemPrompt } from "@/lib/system-prompt"

export const maxDuration = 30

export async function POST(req: Request) {
  const {
    messages,
    exam,
    weakArea,
  }: { messages: UIMessage[]; exam?: string; weakArea?: string } = await req.json()

  const result = streamText({
    model: "openai/gpt-5.5",
    system: buildSystemPrompt(exam, weakArea),
    messages: await convertToModelMessages(messages),
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  })
}

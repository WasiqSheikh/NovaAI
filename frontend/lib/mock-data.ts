import type { Conversation } from "@/lib/types"

export const SUGGESTION_PROMPTS = [
  "Explain RAG in simple words",
  "Write a Python function that reverses a string",
  "What can you help me with?",
] as const

export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: "mock-rag",
    title: "What is RAG?",
    messages: [
      {
        id: "mock-rag-user",
        role: "user",
        content: "What is RAG?",
      },
      {
        id: "mock-rag-assistant",
        role: "assistant",
        content: `**RAG** means retrieval-augmented generation.

The app first finds matching document chunks, then asks the model to answer from them.

\`\`\`python
def retrieve(query: str) -> list[str]:
    return ["chunk one", "chunk two"]
\`\`\`

This sample reply is mock data for Phase 7. Live answers come in Phase 8.`,
      },
    ],
  },
  {
    id: "mock-models",
    title: "Allowed chat models",
    messages: [
      {
        id: "mock-models-user",
        role: "user",
        content: "Which chat models can I pick?",
      },
      {
        id: "mock-models-assistant",
        role: "assistant",
        content:
          "You can pick `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, or `qwen/qwen3.8-27b`. The default is `openai/gpt-oss-120b`.",
      },
    ],
  },
]

export const MOCK_ASSISTANT_REPLY = `This is a **mock** Phase 7 reply. The frontend is not calling the backend yet.

You can still review Markdown, lists, and code:

- Sidebar conversations are local sample data
- The model selector only changes the UI value
- Document upload only shows the chosen file name

\`\`\`ts
export function greet(name: string) {
  return \`Hello, \${name}\`
}
\`\`\`
`

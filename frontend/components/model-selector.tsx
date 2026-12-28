"use client"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ALLOWED_MODELS,
  MODEL_LABELS,
  type ChatModel,
} from "@/lib/models"

const ITEMS = ALLOWED_MODELS.map((value) => ({
  label: MODEL_LABELS[value],
  value,
}))

export function ModelSelector({
  value,
  onChange,
}: {
  value: ChatModel
  onChange: (model: ChatModel) => void
}) {
  return (
    <Select
      items={ITEMS}
      value={value}
      onValueChange={(next) => {
        if (next && ALLOWED_MODELS.includes(next as ChatModel)) {
          onChange(next as ChatModel)
        }
      }}
    >
      <SelectTrigger size="sm" aria-label="Chat model" className="max-w-[11.5rem]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false}>
        <SelectGroup>
          {ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

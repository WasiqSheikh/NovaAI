# NovaAI frontend

Phase 8 connects this chat UI to FastAPI. The app loads conversations, streams replies, sends the selected model, and uploads documents. It does not contain agent logic or Next.js API routes.

```
copy .env.example .env.local
npm install
npm run dev -- --hostname 127.0.0.1 --port 3000
```

`NEXT_PUBLIC_API_URL` defaults to `http://127.0.0.1:8000`.

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Use the sidebar language switcher for English or Roman Urdu. The URL stays the same.

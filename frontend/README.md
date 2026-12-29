# NovaAI frontend

The chat UI talks only to FastAPI. It loads conversations, streams replies, sends the selected model, uploads and deletes documents, and shows localized loading and error states. It does not contain agent logic or Next.js API routes.

```
copy .env.example .env.local
npm install
npm run dev -- --port 3000
```

`NEXT_PUBLIC_API_URL` defaults to `http://127.0.0.1:8000`. For Vercel, set `NEXT_PUBLIC_API_URL` to `https://novaai-backend-nton.onrender.com` before the production build. The live frontend is `https://novaai-frontend-mocha.vercel.app/`.

Open [http://localhost:3000](http://localhost:3000). Use the sidebar language switcher for English or Roman Urdu. The URL stays the same. Do not start local `next dev` with `--hostname 127.0.0.1`.

Production build:

```
npm run lint
npm run build
```

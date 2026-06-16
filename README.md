# oaisb — Copilot ↔ ChatGPT Bridge

A **constant-connection bridge** between GitHub Copilot and OpenAI ChatGPT, deployed as an operational dashboard on [Vercel](https://vercel.com).

## Features

| Feature | Detail |
|---|---|
| ⚡ Live bridge | Persistent Copilot ↔ ChatGPT connection |
| 💬 Streaming chat | Real-time token-by-token responses via OpenAI API |
| 📊 Status dashboard | Live health indicators for both sides of the bridge |
| 🚀 One-click Vercel | Zero-config deploy with `vercel.json` |
| 🔒 Edge runtime | Low-latency API routes on Vercel Edge Network |

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Set your OpenAI API key
cp .env.example .env.local
# Edit .env.local and add OPENAI_API_KEY=sk-...

# 3. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the dashboard.

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftimelabs-npo%2Foaisb)

1. Click the button above (or `vercel deploy` in the CLI).
2. Add the `OPENAI_API_KEY` environment variable in the Vercel project settings  
   (or create a Vercel secret first: `vercel secrets add openai-api-key sk-...`).
3. Optionally set `OPENAI_MODEL` (default: `gpt-4o`).
4. Optionally set `SYSTEM_PROMPT` to customise the assistant persona.

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `OPENAI_API_KEY` | ✅ | — | Your OpenAI secret key |
| `OPENAI_MODEL` | ❌ | `gpt-4o` | Model used for completions |
| `SYSTEM_PROMPT` | ❌ | built-in | Override the assistant system prompt |

## API routes

| Route | Method | Description |
|---|---|---|
| `/api/chat` | `POST` | Stream a ChatGPT completion. Body: `{ messages: [{role, content}] }` |
| `/api/status` | `GET` | Returns connection health JSON |

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Edge Runtime)
- [OpenAI Node SDK](https://github.com/openai/openai-node)
- [Tailwind CSS v4](https://tailwindcss.com)
- [Vercel](https://vercel.com)

## License

[CC0 1.0 Universal](LICENSE) — public domain

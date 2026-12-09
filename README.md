# Wrenline

**An AI voice receptionist for clinics. It answers the phone, books from the real diary through tool calls, and hands over the moment a caller needs a person. You can talk to it in your browser.**

**Live:** https://wrenline-ai-receptionist.vercel.app · **Demo:** [#demo](https://wrenline-ai-receptionist.vercel.app/#demo) · **Dashboard:** [/dashboard](https://wrenline-ai-receptionist.vercel.app/dashboard)

![Wrenline: AI voice receptionist for clinics](screenshots/cover.png)

## What it does

### Talk to it, in the browser

Press **Start the call** and speak. Web Speech API recognition feeds the transcript, the reply comes back through speech synthesis, and a canvas **voice orb** reacts to your actual microphone level through the Web Audio API — when permission is refused it falls back to an idle breath rather than faking a level it hasn't measured. No microphone, or a browser without speech recognition? Type instead; everything else is identical.

Every tool call is printed under the transcript as it happens, so you can see the receptionist check the diary rather than invent a time.

### Four tools, and nothing else

| Tool | What it does |
|---|---|
| `check_slots` | Finds free slots for a service. Emergency slots are held in the first weekday hour. |
| `book` | Books a slot — and **re-validates it server-side**, so a time that isn't free is refused even if the model asks for it. |
| `reschedule` | Moves an existing appointment, with the same validation. |
| `faq` | Searches the clinic's knowledge base. Weak matches are rejected, so it doesn't answer a toothache with the cancellation policy. |
| `take_message` | The honest exit: used whenever the receptionist can't help. |

### Safety enforced in code, not in the prompt

- **Emergency phrases short-circuit the model entirely.** Breathing difficulty, chest pain, uncontrolled bleeding, anaphylaxis, seizures, stroke signs, serious facial injury and mental-health crisis are matched before any generation happens: the caller is told to ring 999, staff are alerted and no booking is attempted. No prompt injection can talk the receptionist round it, because the model is never asked.
- **Clinical questions are declined.** "Should I take antibiotics?", "is this normal?", anything about medication: the receptionist says it can't advise, offers the next emergency slot or a call back, and logs it.

### After the call

A summary card with the reason, the outcome, the booked slot and the escalation, beside **the email the clinic would actually receive** — headers, summary and full transcript.

### Dashboard

- Calls list with outcome filters and full transcripts in a drawer.
- Outcomes chart (Recharts).
- Knowledge base editor: add, edit and remove answers. The receptionist answers only from these.
- Hours and escalation rules — with the two safety rules shown as **always on** and disabled.

## Screens

| | |
|---|---|
| ![Landing](screenshots/desktop-home.png) | ![Live demo mid-booking](screenshots/desktop-demo-booked.png) |
| ![Emergency handling](screenshots/desktop-demo-emergency.png) | ![Call summary and clinic email](screenshots/desktop-demo-summary.png) |
| ![Dashboard](screenshots/desktop-dashboard.png) | ![Knowledge base](screenshots/desktop-dashboard-knowledge.png) |

| Mobile: demo | Mobile: booked | Mobile: summary | Mobile: dashboard |
|---|---|---|---|
| ![Demo](screenshots/mobile-demo-offered.png) | ![Booked](screenshots/mobile-demo-booked.png) | ![Summary](screenshots/mobile-demo-summary.png) | ![Dashboard](screenshots/mobile-dashboard.png) |

Walkthrough video (mobile): [`screenshots/walkthrough.webm`](screenshots/walkthrough.webm) · [MP4](screenshots/walkthrough.mp4)

## Stack

- **Framework:** Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict)
- **UI:** shadcn-style components (cva + tailwind-merge) on Tailwind CSS v4, custom midnight theme; Geist and Geist Mono via `next/font`; lucide-react icons
- **Voice:** Web Speech API (recognition and synthesis) and the Web Audio API for the orb, drawn on a canvas so the animation never triggers layout
- **Model:** `@anthropic-ai/sdk` with a four-tool loop (max four rounds), or a rule-based engine when no key is set
- **Charts:** Recharts
- **Validation:** zod
- **Testing and hosting:** Playwright, ESLint, Vercel

## Architecture

The clinic's diary, knowledge base and services are typed data, and the tools are pure server functions, so the same `runTool` serves both engines. `POST /api/receptionist` takes the whole transcript and returns one turn:

1. Emergency check, in code. If it fires, the model is never called.
2. With `ANTHROPIC_API_KEY`: Claude with the four tools, looping until it produces text (max four rounds). Tool results are produced by `runTool`, never by the model.
3. Without a key, or if the model call throws: the rule-based engine answers with the same tools and the same rules, so the demo can't go down with the API.

Calls are stored in the browser so the dashboard works with no backend.

```mermaid
flowchart LR
  C[Caller] -->|Web Speech| UI[Demo page + voice orb]
  UI -->|transcript| API[/api/receptionist/]
  API --> S{Emergency phrase?}
  S -->|yes| E[999 message + staff alert<br/>model never called]
  S -->|no| M{ANTHROPIC_API_KEY?}
  M -->|set| CL[Claude + 4 tools]
  M -->|not set, or model error| R[Rule-based engine]
  CL & R --> T[runTool: check_slots · book · reschedule · faq · take_message]
  T --> D[(Diary + knowledge base)]
  T --> UI
  UI -->|hang up| SUM[Summary + clinic email]
  SUM --> B[(Browser store)] --> DASH[/dashboard/]
```

## Run it

```bash
pnpm install
pnpm dev                       # http://localhost:3000
pnpm lint && pnpm typecheck && pnpm build
pnpm start --port 3900 &
pnpm test:e2e                  # Playwright, against :3900
BASE_URL=https://wrenline-ai-receptionist.vercel.app pnpm test:e2e
BASE_URL=https://wrenline-ai-receptionist.vercel.app pnpm shots
```

## Environment variables

Nothing is required. See `.env.example`.

| Variable | Turns on |
|---|---|
| `ANTHROPIC_API_KEY` | Claude answers the call with the practice's tools instead of the rule-based engine |
| `ANTHROPIC_MODEL` | Overrides the default model (`claude-opus-5-5`) |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata |

**Telephony is not built in this version.** The browser demo is the product surface here. A real phone number would need Twilio Voice (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VOICE_NUMBER` and a webhook that streams audio), or Vapi / Retell (`VAPI_API_KEY` + `VAPI_ASSISTANT_ID`, or `RETELL_API_KEY` + `RETELL_AGENT_ID`) pointed at the same `/api/receptionist` route. The tools and safety layer are transport-agnostic, so that is an adapter, not a rewrite — but it is **not** implemented or tested here.

## Lighthouse

Mobile, measured on the live site with Lighthouse 13.7.

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| `/` landing and demo | 100 | 100 | 100 | 100 | 1.0 s | 0 |
| `/dashboard` | 99 | 100 | 100 | 100 | 1.1 s | 0 |

Measured 9 December 2026.

Unlike the sample-business sites in this portfolio, Wrenline is a product page and is deliberately
indexable, with a sitemap.

## Image credits

No photographs are used. The mark, the voice orb and all other artwork are original canvas and SVG. The type is Geist and Geist Mono (SIL Open Font License) via Google Fonts, and the icons are lucide-react (ISC).

Northgate Dental, its clinicians, prices, policies and every call shown are sample content. Wrenline never gives medical advice, and nothing here is a substitute for contacting a clinician or the emergency services.

---

Built by Boolean Works — [booleanworks.com](https://booleanworks.com) — available for projects like this.

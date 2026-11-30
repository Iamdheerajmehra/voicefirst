# VoiceFirst — Don't Fill. Just Speak.

> Built for the **Scaler × Wispr Flow Hackathon ("India Runs on Voice")**

VoiceFirst is an AI-powered conversational feedback platform. Instead of filling out long, rigid rating forms, people speak naturally in Hindi, English, or Hinglish. VoiceFirst listens, asks 2–3 relevant follow-up questions, lets the user review and correct their summary by voice or text, and turns the conversation into structured insights on a Business Dashboard.

The flagship demonstration use case is **Hospital Patient Feedback**, with a domain-configurable architecture designed to extend to restaurants, e-commerce, banking, airlines, and schools.

---

## Key Features

- **Conversational Voice-First UX**: Spotlight microphone button with automatic send after speaking, browser Web Speech API capture (best supported in Google Chrome), and a full text input fallback.
- **Two-Way Voice Feedback**: VoiceFirst speaks follow-up replies out loud using browser text-to-speech (`speechSynthesis`, with `Voice reply` / `Muted` toggle and `Listen` replay buttons) so the conversation works by voice both ways.
- **No Upfront Language Barrier**: Speak naturally in English, Hindi, or Hinglish — no language-selection screen required before speaking.
- **Adaptive Follow-Up Flow**:
  1. Anonymous privacy consent & welcome
  2. Natural opening prompt
  3. 2–3 adaptive AI follow-ups (no repetitive questions)
  4. Final "anything else?" check
  5. Structured summary review with **voice or text correction**
  6. Persistent save & completion screen
- **Works With or Without `GEMINI_API_KEY`**:
  - When `GEMINI_API_KEY` is provided, Gemini generates adaptive follow-up questions, summaries, and intelligent category extraction.
  - When `GEMINI_API_KEY` is missing or an API call fails, VoiceFirst automatically switches to a clearly labelled **Demo Fallback Mode** with deterministic Hinglish/English conversation handling — never crashing or faking AI responses.
- **Business Insights Dashboard (`/dashboard`)**:
  - Total feedback count (clearly separating live submissions from labelled demonstration samples)
  - Sentiment breakdown & category distribution
  - Common themes extracted across submissions
  - Searchable, filterable list with full conversation transcripts
- **Privacy by Design**: Requests explicit consent before collecting feedback, asks users not to share personal names or medical record numbers, and keeps API keys strictly server-side.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router, standalone output), React 19, TypeScript
- **Styling**: Tailwind CSS v4, Lucide icons
- **AI**: Google Gemini API (`gemini-3-flash-preview` via REST) + deterministic fallback engine
- **Voice Input & Output**: Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) + `speechSynthesis` TTS + text fallback
- **Persistence**: Atomic JSON file storage (`DATA_DIR/feedback.json`) with Docker volume support
- **Containerization**: Multi-stage `Dockerfile` + `docker-compose.yml`

---

## Running with Docker (Recommended)

VoiceFirst starts out-of-the-box **without an `.env` file or API key**:

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000) in Google Chrome for the full voice experience (or any browser using text fallback).

To enable live Gemini AI responses, pass `GEMINI_API_KEY` in your shell or a local `.env` file:

```bash
# Example (Linux/macOS)
GEMINI_API_KEY=your_key_here docker compose up --build

# Example (PowerShell)
$env:GEMINI_API_KEY="your_key_here"; docker compose up --build
```

To stop:

```bash
docker compose down
```

---

## Running Locally (Without Docker)

1. Install dependencies:
   ```bash
   npm install
   ```
2. *(Optional)* Copy `.env.example` to `.env.local` and add your `GEMINI_API_KEY`.
3. Start the development server:
   ```bash
   npm run dev
   ```
   Or build and run production mode:
   ```bash
   npm run build
   npm start
   ```
4. Open [http://localhost:3000](http://localhost:3000) for the customer feedback flow and [http://localhost:3000/dashboard](http://localhost:3000/dashboard) for the Business Insights Dashboard.

---

## Project Structure

```text
src/
  app/
    api/
      conversation/route.ts   # Adaptive follow-up turns (Gemini + fallback)
      feedback/route.ts       # Persistent feedback CRUD + demo seed controls
      health/route.ts         # Runtime mode & health check
      summarize/route.ts      # Structured summary & voice/text corrections
    dashboard/page.tsx        # Business Insights Dashboard route
    globals.css               # Tailwind & subtle voice animations
    layout.tsx                # Shared header & privacy-conscious footer
    page.tsx                  # Customer feedback experience
  components/
    AppHeader.tsx
    DashboardClient.tsx
    FeedbackConversation.tsx
    SummaryReviewCard.tsx
  hooks/
    useSpeechRecognition.ts   # Browser speech capture hook with silence auto-send
    useSpeechSynthesis.ts     # Browser text-to-speech hook for AI voice replies
  lib/
    domains.ts                # Multi-industry domain configuration
    fallbackEngine.ts         # Deterministic multilingual fallback & categorization
    gemini.ts                 # Gemini API integration with safe fallback
    seedData.ts               # Clearly labelled demonstration samples
    storage.ts                # Atomic local JSON persistence
    types.ts                  # Shared TypeScript interfaces
```

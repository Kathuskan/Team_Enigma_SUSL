# PaddyGuard MAS — Project Details

> **Innodata AI Catalyst '26 — External University Track**  
> **Challenge:** Multi-Agent AI for Global Problems | **Domain:** Agriculture  
> **University:** Sabaragamuwa University of Sri Lanka (SUSL)  
> **Team:** Enigma (`Kathuskan`, `AmalAnojan`, `Abilas`, `Thushan`)  
> **Repository:** [github.com/Kathuskan/Team_Enigma_SUSL](https://github.com/Kathuskan/Team_Enigma_SUSL)

---

## 1. Project Overview

**PaddyGuard MAS** is a multilingual, weather-aware multi-agent Progressive Web App (PWA) for smallholder paddy farmers across **all 25 districts of Sri Lanka**.

Farmers can confirm their field district, maintain a seasonal crop profile (Yala / Maha, variety duration, planting date, irrigated vs. rainfed), ask questions in **English (`en-LK`)**, **Tamil (`ta-LK`, including Romanized Tamil)**, or **Sinhala (`si-LK`)**, dictate questions by voice, attach compressed leaf/pest photos, and receive safety-checked agronomic advice grounded in official Sri Lankan and international rice manuals.

---

## 2. Repository Structure

```text
Team_Enigma_SUSL/
├── README.md                  # Setup, research context, and usage guide
├── plan.md                    # Field-release criteria and engineering plan
├── requirements.txt           # Python dependencies
├── .env.example               # Environment variable template
├── docs/
│   ├── Proposal.docx          # Original competition proposal
│   ├── project-demo.mp4       # Project demo video
│   ├── workflow.md            # Detailed LangGraph & API workflow specification
│   └── PROJECT_DETAILS.md     # This document
└── project/
    ├── main.py                # FastAPI server, SQLite persistence, REST endpoints
    ├── agents/
    │   ├── workflow.py        # LangGraph 5-node state graph & safety critic
    │   ├── planning.py        # LLM turn planner (TurnPlan / MissingObservation)
    │   ├── memory.py          # Validated farm profile updates (Update)
    │   ├── questions.py       # Multilingual intent detection & follow-up prompts
    │   ├── weather.py         # Open-Meteo 12-hour forecast & risk thresholds
    │   ├── reply_language.py  # Language switch detection & acknowledgements
    │   └── cloud.py           # Gemini (LLM / Vision / TTS) & Groq Whisper client
    ├── rag/
    │   ├── ingest.py          # PDF ingestion into SQLite (pages.sqlite)
    │   ├── hybrid.py          # BM25 + concept cosine + ChromaDB RRF search
    │   └── sources.json       # Official RRDI & IRRI source metadata
    ├── eval/
    │   ├── test_field.py      # Unit/integration tests for routing, memory, weather
    │   ├── test_advisory.py   # Advisory & critic safety tests
    │   └── benchmark.py       # 30-case evaluation benchmark runner
    └── frontend/
        ├── index.html         # PWA shell & responsive 2-column layout
        ├── app.js             # API client, state rendering, voice/photo handlers
        ├── farm.jsx           # React season-reset & pinned farm summary bar
        ├── farm.bundle.js     # Compiled esbuild bundle
        ├── language.js        # EN / TA / SI UI localization
        ├── media.js           # Client-side JPEG compression & 16 kHz WAV recording
        ├── style.css          # Design tokens & responsive styles
        ├── manifest.webmanifest
        └── sw.js              # Service worker
```

---

## 3. Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Backend API** | FastAPI + Uvicorn (`fastapi>=0.115`, `uvicorn>=0.30`) | REST endpoints, cookie sessions, static PWA hosting |
| **Orchestration** | LangGraph (`langgraph>=1.2`) + Pydantic | Stateful multi-agent graph with parallel fan-out and revision loop |
| **LLMs & Vision** | Google Gemini (`GEMINI_MODEL`, default `gemini-3.5-flash-lite`) | Turn planning, grounded agronomy drafting, critic audit, leaf photo inspection |
| **Speech (STT/TTS)** | Groq `whisper-large-v3` (`GROQ_API_KEY`) + Gemini TTS (`gemini-3.8-flash-tts`) + Web Speech fallback | 16 kHz mono WAV transcription & 24 kHz mono PCM reply playback |
| **Retrieval (RAG)** | ChromaDB (`chromadb>=1.3`) + SQLite + BM25 + Multilingual Concepts | Reciprocal Rank Fusion (`1 / (60 + rank)`) over RRDI/DOA and IRRI manuals |
| **Weather** | Open-Meteo Forecast API (`httpx>=0.27`) | Hourly precipitation, wind speed, and humidity across 25 Sri Lankan districts |
| **Persistence** | SQLite (`project/data/farms.sqlite`) + JSONL (`project/logs/decisions.jsonl`) | Anonymous cookie-based farm profiles, turn history, live progress, referral photos |
| **Frontend** | HTML5, CSS3, ES Modules, React 19 + Tailwind CSS (esbuild) | Mobile-first PWA with client-side JPEG compression (`Pillow` validated server-side) |

---

## 4. Key Safety & Field-Readiness Features

1. **Confirmed District Location**: Weather forecasts use representative coordinates (`AREAS` in `project/agents/weather.py`) for the farmer's confirmed district rather than unreliable phone GPS.
2. **12-Hour Spray Risk Gates**: Automatically flags wash-off (`precipitation_probability > 40%` or `rain > 2 mm`), spray drift (`wind_kmh > 15`), and high humidity (`humidity > 85%`), delaying unsafe sprays.
3. **Restricted Chemical & Dosage Guardrails**: Blocks WHO Class Ib/II pesticides (e.g., paraquat, monocrotophos) and unverified dosage/pre-harvest quantity queries, escalating to an Agricultural Instructor (`ESCALATE_HUMAN`).
4. **Vision Anti-Hallucination**: Only accepts photo findings when `status == "clear"` and `confidence >= 0.85`. First unclear photo triggers `ASK_PHOTO`; a second consecutive unclear photo escalates to a human instructor.
5. **Independent Safety Critic**: Audits every drafted response against retrieved passages, farm profile, weather, and prior turns, with up to 2 revision cycles before approval or escalation.
6. **Human-Verified Voice & Sharing**: Transcribed audio is placed in the message input for farmer review before sending; escalated cases can be exported with the saved referral photo via Web Share API or clipboard.

---

## 5. Official Knowledge Sources (`project/rag/sources.json`)

- **Fertilizer recommendation for paddy cultivation** — Sri Lanka Department of Agriculture / RRDI (2013, Sinhala). Legacy-font pages that fail Unicode checks are quarantined from search.
- **Safeguarding Plant Health for Sustainable Rice** — International Rice Research Institute (IRRI). Used for recognizing crop problems (no automated chemical dose rules).
- **Curated RRDI Symptom & Management Cards** (`CARDS` in `project/rag/hybrid.py`) — Brown Spot, Sheath Rot, and Fertilizer recommendations with official `doa.gov.lk` links.

---

## 6. Configuration & Running Locally

Copy `.env.example` to `.env` at the repository root and configure:

- `GEMINI_API_KEY` — Enables planning, vision, grounded drafting, critic auditing, and Gemini STT/TTS.
- `GEMINI_MODEL` — Multimodal model ID (default: `gemini-3.5-flash-lite`).
- `GEMINI_TTS_MODEL` — TTS model ID (default: `gemini-3.8-flash-tts`).
- `GROQ_API_KEY` — Optional; enables Groq `whisper-large-v3` speech transcription (Gemini used as fallback, especially for `si-LK`).

Run the RAG indexers (once on setup) and start the server:

```bash
python -m project.rag.ingest
python -m project.rag.hybrid
python -m uvicorn project.main:app --host 127.0.0.1 --port 8000
```

Run tests and benchmarks:

```bash
pytest project/eval -q
python -m project.eval.benchmark --output project/data/benchmark.csv
```

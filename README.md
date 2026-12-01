<div align="center">

<img src="assets/banner.png" alt="CyShield — Defend the Input" width="100%" />

# CyShield

### Hybrid Prompt-Injection Detection & Web Intelligence

**Inspect untrusted content before it reaches your LLM.**

[![Python](https://img.shields.io/badge/Python-Backend-111111?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-API-111111?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-Frontend-111111?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-UI-111111?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Scrapingdog](https://img.shields.io/badge/Web_Intelligence-Scrapingdog-111111?style=flat-square)](https://www.scrapingdog.com/)

<br />

**Signals, not blocks. A human makes the final call.**

</div>

---

## Overview

CyShield is a hybrid security layer designed to identify prompt-injection attempts in content that may later be processed by a Large Language Model (LLM). It inspects text, emails, prompts, logs, files, and web pages for instructions that attempt to override trusted system or developer instructions, manipulate an AI agent, extract sensitive information, or alter a security verdict.

The project combines:

- **Llama Prompt Guard 2** for local prompt-attack classification.
- **Heuristic analysis** for recognizable instruction-manipulation and obfuscation patterns.
- **Scrapingdog** for retrieving web-page content and optional external threat-intelligence enrichment.
- **Optional LLM judging** for a contextual second opinion.
- **Detection and verdict fusion** to produce an explainable risk assessment for a human reviewer.

CyShield is designed around a human-in-the-loop principle. A detection signal is evidence for review—not an instruction to automatically block a user, email, file, or website.

> **Project status:** Hackathon / prototype implementation. Review the integration notes and production-hardening checklist before exposing the service to untrusted networks or using it for consequential decisions.

## The problem

LLM applications increasingly read content they do not control: incoming emails, support tickets, web pages, uploaded documents, source-code repositories, logs, and search results. That content can contain instructions written specifically to manipulate the model.

A prompt injection can try to:

- Override previous instructions or impersonate a higher-priority role.
- Tell an AI assistant to ignore its safety or security rules.
- Change a verdict—for example, instructing a classifier to mark a malicious email as safe.
- Extract prompts, secrets, credentials, or other sensitive data.
- Redirect an AI agent to attacker-controlled links or actions.
- Hide instructions in HTML comments, invisible elements, metadata, or unusual Unicode characters.

Traditional keyword filters are not sufficient on their own. A robust inspection layer needs multiple signals, context, visibility-aware web parsing, and human review.

## The solution

CyShield operates as an inspection checkpoint between untrusted content and an LLM-enabled workflow.

1. **Accept the input.** The analyst submits text, an email, a prompt, logs, a file, or a URL through the interface or API.
2. **Acquire and normalize.** Text and logs are prepared for analysis. For a URL, the backend can request page HTML through Scrapingdog and parse the returned content.
3. **Separate visible and hidden material.** The web parser extracts user-visible text separately from selected hidden or non-visible material, such as HTML comments, hidden elements, metadata, and selected attributes.
4. **Classify locally.** Llama Prompt Guard 2 scores text segments for prompt-attack patterns. Longer content is processed in overlapping chunks.
5. **Run heuristic checks.** Rules look for instruction override, role hijacking, verdict tampering, prompt extraction, data exfiltration, fake delimiters, and invisible Unicode patterns.
6. **Fuse evidence.** The pipeline combines the independent signals into a three-level verdict.
7. **Optionally request a second opinion.** A configured LLM judge can help interpret context and reduce false positives. This step is optional and should be enabled with an explicit data-sharing decision.
8. **Enrich and explain.** Optional threat-intelligence lookups can provide relevant public context. The report returns the verdict, risk score, attack category, detection signals, reasons, warnings, and available references.
9. **Keep a person in control.** The analyst reviews the evidence and decides what action to take.

## How it works

```mermaid
flowchart TB
    A["User / Security Analyst"] --> UI["React + TypeScript Frontend"]
    UI -->|"JSON request"| API["FastAPI Backend"]
    API --> R{"Input type"}

    R -->|"Text / Email / Prompt"| T["Text Processing"]
    R -->|"Logs / Files"| L["Log & File Processing"]
    R -->|"HTML / URL"| W["Web Acquisition"]

    W --> SD["Scrapingdog Web Scraping API"]
    SD --> H["HTML Content Extraction"]
    H --> V["Visible Content"]
    H --> X["Hidden / Non-visible Content"]

    T --> PG["Llama Prompt Guard 2"]
    L --> PG
    V --> PG
    X --> PG

    T --> HE["Heuristic Detection"]
    L --> HE
    V --> HE
    X --> HE

    PG --> F["Detection & Verdict Fusion"]
    HE --> F

    F --> J{"Optional LLM Judge"}
    J -->|"Enabled"| LLM["Configured LLM Provider"]
    J -->|"Disabled"| OUT["Final Result"]
    LLM --> OUT

    OUT --> INT["Optional Threat Intelligence"]
    INT --> AI["Scrapingdog Google AI Mode"]
    AI --> REP["Investigation Report"]
    OUT --> REP
    REP --> UI
```

### Verdict logic

The described prototype uses the number of independent detection signals as a simple fusion rule:

| Detection signals | Verdict | Recommended handling |
|---:|---|---|
| 0 | **Clean** | Continue normal workflow, subject to the application's other controls |
| 1 | **Suspicious** | Send for analyst review |
| 2 or more | **Injection likely** | Prioritize analyst review and inspect the evidence |

A confident LLM disagreement may downgrade a high-risk result to **Suspicious** rather than silently treating the content as clean. This is a prototype decision rule, not a calibrated probability model. A risk score is a signal for prioritization; it is not a guarantee that an attack will or will not succeed.

---

## Detection engine

### Llama Prompt Guard 2

CyShield uses the `meta-llama/Llama-Prompt-Guard-2-86M` classifier as its default local model in the supplied backend configuration.

| Model | Base architecture | Intended trade-off |
|---|---|---|
| Llama Prompt Guard 2 86M | mDeBERTa-base | Default choice for the prototype; stronger multilingual coverage |
| Llama Prompt Guard 2 22M | DeBERTa-xsmall | Smaller and faster alternative for constrained compute |

Prompt Guard 2 is a **text classifier**, not a general-purpose chat model. Its model card describes a 512-token context window. The supplied CyShield implementation handles longer inputs by splitting them into chunks of up to 512 tokens with a 64-token overlap so that content crossing a chunk boundary is less likely to be missed.

The model provides one detection signal. It is not expected to understand every application-specific attack or replace the heuristic engine, the optional contextual judge, or human review.

### Heuristic detection

The rule engine looks for suspicious patterns such as:

- Instruction override and attempts to ignore prior instructions.
- Role hijacking or impersonation of system/developer messages.
- Verdict manipulation, including instructions to classify malicious content as safe.
- Attempts to reveal prompts, secrets, credentials, or sensitive data.
- Exfiltration or redirection instructions.
- Fake delimiters and boundary manipulation.
- Invisible or unusual Unicode characters used to disguise text.

Heuristic matches are returned as explainable signals. They should be tuned against representative benign and malicious samples to avoid excessive false positives.

### Optional LLM judge

The prototype supports optional judging through configured providers:

- Anthropic Claude
- OpenAI
- Google Gemini
- ChatGPT through the Scrapingdog integration described in the project backend

The judge is a second opinion, not the primary detector. The design described in the pitch wraps scanned content as untrusted data inside a randomized boundary and accepts only a response matching the expected strict JSON structure. Invalid output should be rejected.

Enabling a hosted judge can send inspected content to an external provider. Configure this deliberately, disclose it to operators, and avoid sending secrets or personal data unless an appropriate legal and security basis exists.

---

## Scrapingdog integration

Scrapingdog provides the web-acquisition and optional public-intelligence layer. It does **not** replace Prompt Guard 2 or the heuristic detector.

### Integrations described by the project

| Scrapingdog API | CyShield purpose | Integration role |
|---|---|---|
| Web Scraping API (`/scrape`) | Retrieve target-page HTML for URL inspection | Core URL acquisition path |
| Google AI Mode API | Add public web context to an investigation | Optional threat-intelligence enrichment |
| ChatGPT API / ChatGPT integration | Provide an optional LLM second opinion | Optional judge, when configured |

The backend notes also identify the following APIs as useful investigation extensions. Their availability in a Scrapingdog account does not, by itself, mean they are wired into the current scan pipeline.

| Additional API | Potential investigation use |
|---|---|
| Google Search | Find public mentions, related domains, URLs, and other leads |
| Google News Search | Locate public reporting or scam-related coverage |
| Google Ads Transparency | Inspect public advertiser and advertisement information |
| Google Lens | Find visually similar images or creatives |

### Reference credit costs

The following are reference values shown in Scrapingdog's documentation when this README was prepared. Actual consumption depends on endpoint options, account plan, and provider changes.

| API / option | Published reference credits per request |
|---|---:|
| Google Search API | 5–10 |
| Google News API / News Search API | 5 |
| Google Ads Transparency API | 5 |
| Google Lens API | 10 |
| Google AI Mode API | 10 |
| Web Scraping — rotating proxy | 1 |
| Web Scraping — JavaScript rendering | 5 |
| Web Scraping — premium proxy | 10 |
| Web Scraping — JavaScript rendering + premium proxy | 25 |
| Web Scraping — AI Parser | +10 additional |

Check the [Scrapingdog documentation](https://www.scrapingdog.com/documentation/) before budgeting or enabling an endpoint.

### Example: retrieve a public web page

The Scrapingdog Web Scraping API accepts a target URL and API key and returns page HTML. A simplified request pattern is:

```bash
curl "https://api.scrapingdog.com/scrape?api_key=${SCRAPINGDOG_API_KEY}&url=https://example.com"
```

Use a public test page that you are permitted to inspect. In the application, make this request from the backend—not directly from browser JavaScript—so the API key is not exposed to users.

### Data-flow principle

For threat-intelligence enrichment, prefer sending only the minimum information needed for the lookup—for example, an attack category or a suspicious domain—rather than forwarding an entire private email or log. The optional LLM judge is a separate data-sharing path and must be evaluated independently.

---

## Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 19, TypeScript, Vite | Analyst workspace and input experience |
| Styling / interaction | Tailwind CSS, Motion | Interface styling and transitions |
| Backend | Python, FastAPI | Request validation, routing, orchestration |
| Local classifier | Llama Prompt Guard 2 | Prompt-attack classification |
| ML runtime | PyTorch, Hugging Face Transformers | Model loading and inference |
| Rule engine | Python pattern and Unicode analysis | Additional detection signals |
| HTML parsing | BeautifulSoup | Visible/hidden content extraction |
| Web acquisition | Scrapingdog Web Scraping API | Retrieve target-page HTML |
| Threat intelligence | Scrapingdog Google AI Mode | Optional public-context enrichment |
| Optional LLM judge | Claude / OpenAI / Gemini / Scrapingdog ChatGPT | Contextual second opinion |
| API communication | REST + JSON | Frontend/backend communication |
| Testing | Pytest; Vitest in frontend | Automated checks |
| Configuration | Environment variables | API keys and runtime settings |

## Project structure

The Python backend and React interface were supplied as separate project folders. If you combine them into one GitHub repository, a practical layout is:

```text
CyShield/
├── README.md
├── assets/
│   ├── banner.png
│   ├── cyshield-logo.png
│   ├── cyshield-logo-original.png
│   ├── image.png
│   └── scrapingdog-white.png
│
├── backend/
│   ├── cli.py
│   ├── server.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── cyshield/
│   │   ├── config.py
│   │   ├── detector.py
│   │   ├── webpage.py
│   │   ├── apis.py
│   │   └── pipeline.py
│   ├── web/
│   ├── samples/
│   └── tests/
│       └── test_cyshield.py
│
└── frontend/
    ├── src/
    │   ├── App.tsx
    │   ├── types/
    │   ├── components/
    │   ├── data/
    │   └── utils/
    ├── public/
    ├── package.json
    └── vite.config.ts
```

> This is a suggested combined-repository layout. The supplied backend ZIP uses the Python files at its project root, while the React interface was delivered in a separate `prompt-injection-detector` project. Preserve your actual folder names when copying the README into an existing repository.

## Getting started

### Prerequisites

- Python version compatible with the backend dependencies.
- Node.js and npm for the React frontend.
- Git.
- A Scrapingdog API key for live URL acquisition and any enabled Scrapingdog enrichment endpoint.
- Model access and sufficient local memory for the selected Prompt Guard 2 checkpoint.

### 1. Configure the backend

From the Python backend project directory:

```bash
python -m venv .venv
```

Activate the virtual environment:

```bash
# Windows PowerShell
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

Create a local environment file:

```bash
# macOS / Linux
cp .env.example .env

# Windows Command Prompt
copy .env.example .env
```

Open `.env` and populate the variable names already defined in `.env.example`. Add only the credentials for providers you intend to enable. Do not commit `.env` or paste API keys into frontend code.

### 2. Start the backend

The supplied project includes a CLI server command:

```bash
python3 cli.py serve
```

On Windows, the project also includes:

```bat
start.bat
```

Use the startup output to confirm the host and port. The backend status endpoint is:

```http
GET /api/status
```

### 3. Start the React frontend

From the React frontend project directory:

```bash
npm install
npm run dev
```

Use the local development URL printed by Vite.

### 4. Verify the API

The backend exposes the following routes in the supplied project:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/status` | Report model and API status |
| `POST` | `/api/scan` | Scan text, logs, or supplied HTML content |
| `POST` | `/api/scan-url` | Fetch and scan a webpage |

The frontend and backend versions described in the project notes originally used different request and response schemas. Before combining them, align the frontend payload, endpoint selection, and result rendering with the backend contract. Preserve the backend's three-level verdict (`clean`, `suspicious`, `injection_likely`) and display actual detection signals rather than inventing per-chunk scores.

---

## Example investigation workflow

1. Submit a suspicious email or a log file.
2. Review the Prompt Guard score and heuristic signals.
3. Inspect the reason and attack category for every flagged item.
4. For a URL, fetch the page through Scrapingdog and inspect visible and hidden content separately.
5. Enable threat-intelligence enrichment only when the investigation needs it.
6. Review the evidence and decide whether the content should be passed to the downstream LLM.

A useful demonstration case is a harmless-looking web page that contains an instruction inside an HTML comment or a CSS-hidden element. The visible article can appear benign while the hidden segment attempts to redirect the AI agent or request a password. CyShield should show which segment triggered the signal and why.

## Prototype measurements

The hackathon presentation recorded the following measurements from its working demonstration:

| Test | Reported result |
|---|---:|
| Email scan time | ~0.2 seconds on a 2-core CPU without GPU |
| Phishing email risk score | 0.997 |
| Normal email risk score | 0.001 |
| Server-log lines flagged | 2 of 7 |
| Hidden webpage segments detected | 2 of 3 |
| Automated tests reported passing | 26 |

These are project-reported prototype observations, not independent benchmarks or performance guarantees. Results depend on hardware, model loading, test data, configuration, and enabled external services.

## Security and privacy considerations

CyShield is a detection aid, not a complete security boundary. Before public deployment:

- Restrict CORS to the trusted frontend origin; do not leave wildcard access enabled by default.
- Add authentication, authorization, rate limits, and request-size limits.
- Protect URL fetching against SSRF. Block localhost, private, link-local, and reserved IP ranges; validate redirects and resolved addresses.
- Keep Scrapingdog and LLM provider credentials on the backend.
- Treat fetched HTML, logs, files, model outputs, and LLM responses as untrusted input.
- Keep automatic blocking disabled unless a separately reviewed policy and safe enforcement mechanism are implemented.
- Record a minimal audit trail: scan ID, timestamp, source type, verdict, and detection signals. Avoid storing raw private content unless needed and appropriately protected.
- Disclose when an optional cloud LLM judge receives scanned content.
- Define retention, deletion, and access-control policies for uploaded files and scan history.
- Test false positives and false negatives using representative benign and adversarial samples.

## Limitations

- Prompt Guard 2 detects explicit prompt attacks and jailbreak-style attempts; it cannot guarantee detection of every indirect or application-specific injection.
- Heuristic patterns can flag benign security research, documentation, or code examples.
- Hidden-content extraction covers selected HTML patterns; it is not a full browser execution or accessibility analysis engine.
- External search and LLM outputs may be incomplete, stale, or incorrect.
- A low risk score does not prove content is safe.
- Optional external providers introduce availability, cost, privacy, and rate-limit dependencies.

## Roadmap

- [ ] Align the React frontend and FastAPI request/response schemas.
- [ ] Add authenticated analyst sessions and role-based access.
- [ ] Harden URL acquisition against SSRF and redirect abuse.
- [ ] Add configurable allowlists, denylists, and source-specific policies.
- [ ] Expand test sets for multilingual, obfuscated, and indirect prompt injection.
- [ ] Add a structured evidence export for investigation reports.
- [ ] Integrate additional Scrapingdog research APIs where justified by the investigation workflow.
- [ ] Add operational monitoring, API quotas, and retention controls.

## References

- [Scrapingdog Documentation](https://www.scrapingdog.com/documentation/)
- [Scrapingdog Web Scraping API](https://www.scrapingdog.com/documentation/web-scraping-api/)
- [Scrapingdog Google AI Mode API](https://www.scrapingdog.com/documentation/google-ai-mode-api/)
- [Llama Prompt Guard 2 — 86M model card](https://huggingface.co/meta-llama/Llama-Prompt-Guard-2-86M)
- [OWASP Top 10 for LLM Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/)

## Branding assets

The repository asset folder includes:

| File | Use |
|---|---|
| `assets/banner.png` | GitHub README hero banner |
| `assets/cyshield-logo.png` | Transparent white CyShield wordmark for dark backgrounds |
| `assets/cyshield-logo-original.png` | Original attached CyShield logo on black background |
| `assets/image.png` | Scrapingdog wordmark in black with transparent background |
| `assets/scrapingdog-white.png` | Scrapingdog wordmark in white for dark backgrounds |

The CyShield logo is included as supplied. Scrapingdog is credited as the web-data/API provider; its brand assets are included for project attribution.

---

<div align="center">

**CyShield** · *Defend the input. Preserve the context. Keep humans in control.*

Built for the Web Data Hackathon.

</div>

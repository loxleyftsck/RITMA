# Phase 07 AI Care

## How answers are produced

AI Care accepts free-text questions and follow-ups in English or Indonesian. A local Ollama adapter can match the typed message to one topic from a fixed vocabulary. The application supplies the answer from its education library. The provider returns a JSON topic only, and LUNARA validates the result. A model result can confirm a supported topic identified by the server. A conflicting, invalid, unavailable or timed-out result falls back to the server decision and the same education library. Clear alternatives can produce a choice of two editable prompts. Questions outside the supported topics receive suggested topics.

Before model routing, the application checks for selected urgent signals and requests for individual diagnosis, pregnancy assessment or medication. These matches take a dedicated response path and bypass the model. The checks are pattern-based and cover selected phrases. They do not provide clinical triage or guarantee coverage of every emergency.

Supported topics include cycle timing, estimates, symptom logging, mood check-ins, sleep, saved-record summaries and visit preparation. Common follow-ups can use the last education topic. User-visible clinical education and escalation links point to reviewed sources.

## In-app disclosure and urgent help

The composer explains that messages are saved as part of the chat and that the separate checkbox only includes a saved-record summary for the current message. The storage label distinguishes a loopback installation from a hosted server. Replies label AI topic matching and the LUNARA guide separately.

Welcome, sign-in, registration, and AI Care expose a static urgent medical help disclosure. It links to Indonesia’s [PSC 119](https://kemkes.go.id/id/layanan/psc-119) and is available independently of the chat or tracking consent.

## Consent and storage

The form’s optional saved-record checkbox is cleared after each message. When selected, Node builds a limited summary of period counts and intervals plus recent wellness metrics for the authorized account. The model receives only the current typed question and fixed routing instructions. The app sends no saved history, journal text, account identifiers or previous conversation turns to the model.

The active encrypted SQLite database stores the question, answer, language, date and whether a saved-record summary was included. The UI shows the latest 40 exchanges. If the account has reached its chat rate limit, a matched safety response can still be displayed for the current request. These responses are excluded from chat history. Clearing the conversation removes all saved exchanges for that account from the active database, including attached summaries. Clearing invalidates in-flight turns. Older backup files have separate retention. Withdrawing tracking consent also pauses new messages and invalidates replies that are still generating. See [storage and consent](DATA_PROTECTION.md).

A question about logged cramp entries in the last 30 days can show the count and date range once the saved-record checkbox is selected for that message. The count uses individually saved entries in the existing wellness window.

## Local and free cloud provider configuration

The installed preview runs a dedicated Ollama process with cloud features disabled. It uses the already cached `qwen2.5:0.5b` model on loopback port `11435`.

For a manual start with local Ollama, set `LUNARA_AI_PROVIDER=ollama`, `LUNARA_OLLAMA_PORT` to its port and `LUNARA_OLLAMA_MODEL` to the local model name before running `npm run dev`. Configure Ollama with `OLLAMA_NO_CLOUD=1` and a loopback bind.

For free-tier cloud inference without a credit card (**Cloudflare Workers AI**, `10,000 Neurons/day`, Zero Data Retention on standard stateless REST inference), set the following in a gitignored `.env` file or shell environment (see `.env.example`):

- `LUNARA_AI_PROVIDER=cloudflare`
- `CLOUDFLARE_ACCOUNT_ID=<32-char hex account ID>`
- `CLOUDFLARE_API_TOKEN=<Workers AI token>`
- `LUNARA_CF_MODEL=@cf/meta/llama-3.1-8b-instruct-fp8-fast` (optional default)
- `LUNARA_CF_MODE=companion` (`companion` for natural educational replies, or `classifier` for topic-matching only)

When `cloudflare` is configured, AI Care displays a `Use Cloudflare AI (Zero Retention)` opt-in checkbox. Urgent safety signals and diagnosis/prescription prompts always bypass external requests, and unchecked opt-in, `429` daily free-tier limit responses, timeouts, or offline errors automatically fall back to the local education library. Launching the app without `LUNARA_AI_PROVIDER` always uses the local education library.

## Sources

- [Ollama chat API and structured responses](https://docs.ollama.com/api/chat)
- [MedlinePlus on menstruation](https://medlineplus.gov/menstruation.html)
- [MedlinePlus on period pain](https://medlineplus.gov/periodpain.html)
- [MedlinePlus on sleep habits](https://medlineplus.gov/ency/patientinstructions/000757.htm)
- [ACOG on abnormal uterine bleeding](https://www.acog.org/womens-health/faqs/abnormal-uterine-bleeding)
- [CDC urgent maternal warning signs](https://www.cdc.gov/hearher/maternal-warning-signs/index.html)
- [BMJ study on variability in timing of the fertile window](https://www.bmj.com/content/321/7271/1259)

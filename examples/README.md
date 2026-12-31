# Project API

Use an API key scoped to the intended project in [Developer Center](https://easyssub.com/workspaces/developer-center). Inject EASYSUB_API_KEY through a secret manager. Never expose it in client-side code. Run either example from this directory. Replace 123 with your project and 789 with an existing translated track.

```sh
node project.mjs 123
node project.mjs 123 789 result.srt
```

```sh
python project.py 123
python project.py 123 789 result.srt
```

The first invocation reads balance and quotes English transcription with Simplified Chinese translation. The second reads the current track version and downloads bilingual SRT if export is allowed. Neither starts a job. Choose a fresh filename for each download.

## Moving from quote to production

See [OpenAPI 3.1](../openapi.json). The base URL includes /v1. For an existing transcript, fetch the track and use translate_track with its version, ID and original language. For new audio use transcribe or transcribe_translate. Check eligibility, expiration, zero cash cost and approved debit before sending POST /jobs. Use the quote_id as Idempotency-Key and send quote_id plus max_seconds equal to the approved debit. Save the key before submitting. On transport failure reuse the exact request and key. Never assume a timeout means a refund.

Poll GET /jobs/{job_id} with backoff. Wait for succeeded before using track_id. A failed job reports refunded_seconds. On 409 recheck the current version and job state. On 402 check export entitlement. Do not treat a successful generation as proof of free export. Browser authorization, upload tickets and MCP are separate from this project-key contract.

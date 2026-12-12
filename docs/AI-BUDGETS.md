# Tutor access, providers and spending limits

## Access and conversation history

In production, the server verifies the current session, including the applicable MFA requirement. Chat requires Pro or Ultra. Voice questions and speech playback require Ultra. A verified owner or delegated administrator has access to both features. Only the verified owner can exceed personal request and spending limits. Every paid operation still requires a successful database reservation within the site budget.

The browser sends `interaction: "conversation"` to `/api/tutor`. When online answers are enabled and configured, a greeting and a known lesson question can both use the provider. An explicit `reference` request uses reviewed materials without a provider charge. A missing local match returns an explanation. Deterministic React interview grading remains independent of the paid Tutor plan.

Chat and voice keep separate in-memory histories for the current account and course. A request can include four recent messages of up to 600 characters each, the current question and relevant course material. The browser discards pending answers when the account changes. Closing voice or switching to chat stops the microphone and cancels pending speech. The Ultra grant shortcut opens the panel only for the intended account. Recording needs an explicit microphone tap.

## Server configuration

Keep credentials on the server. The settings below describe the current adapters. Review provider approval, data handling and billing bounds before enabling an integration.

| Setting | Effect |
| --- | --- |
| `AI_TUTOR_ENABLED=true` | Enables online responses on `/api/tutor` for text and voice questions. Standalone `/api/voice/speak` uses its own credential and audio ceiling. |
| `AI_CHAT_PRIMARY_PROVIDER`, `AI_CHAT_PRIMARY_MODEL`, `AI_CHAT_PRIMARY_KEY` | Select the chat adapter. Use `gemini` for Google or `bansos` for the gateway. The gateway requires an explicit model. An unclassified primary key is rejected. |
| `AI_CHAT_SECONDARY_KEY` | Optional Gemini chat slot. A configured fallback can receive the same conversation and course context as the primary. |
| `AI_VOICE_PRIMARY_KEY`, `AI_VOICE_SECONDARY_KEY` | Dedicated Gemini credentials for spoken questions and Live audio. A failed connected playback leaves the written answer visible. Browser synthesis is available for local sessions. |
| `GEMINI_MODEL` | Gemini text model for spoken questions and chat fallback. It also supplies the chat model when no primary Gemini model is specified. |
| `GEMINI_API_KEY`, `GEMINI_VOICE_API_KEY` | Legacy chat and voice credentials. Legacy speech uses direct HTTP synthesis. A chat key is never selected for voice. |

For two credentials from the same provider, assign different quota groups only if the provider confirms separate quotas. Use `AI_CHAT_PRIMARY_QUOTA_GROUP` and `AI_CHAT_SECONDARY_QUOTA_GROUP` for chat, or `AI_VOICE_PRIMARY_QUOTA_GROUP` and `AI_VOICE_SECONDARY_QUOTA_GROUP` for voice. A repeated credential cannot trigger a second attempt. The adapters avoid replaying ambiguous transport failures, long retry delays and interrupted audio.

The admin integration status checks local settings for a complete learner conversation. It reports `disabled`, `missing`, `budget_missing` or `configured`. This check makes no provider request. It does not verify credentials, model availability, migrations or remaining budget.

## Durable reservations

An approved environment needs the account migrations, then `supabase/migrations/20261026010000_tutor_budgets.sql` and `supabase/migrations/20261212040000_voice_turn_budget.sql`. Only the service role executes the reservation functions. PostgreSQL serializes checks and writes with a shared transaction lock. Daily windows follow UTC across restarts and instances.

The second migration adds a dispatch ledger containing the account ID, turn ID, channel and timestamp. It stores no conversation or audio. Duplicate dispatches for the same account, turn and channel are refused for one day. Speech with the same turn ID as a voice answer within 90 seconds on the same UTC day shares its request count and cooldown. It still incurs a separate cost reservation. Other learner requests have a three-second cooldown. A missing turn RPC on an older database permits a fallback to the original budget RPC only when personal limits are configured. That RPC cannot pair speech with a voice question.

Set positive integer ceilings in micro-USD, where one unit is one millionth of a US dollar.

| Setting | Limit |
| --- | --- |
| `AI_DAILY_BUDGET_MICROUSD` | Site-wide cost per UTC day, including owners. |
| `AI_USER_DAILY_BUDGET_MICROUSD`, `AI_USER_DAILY_REQUEST_LIMIT` | Daily cost and request count per learner or delegated administrator. |
| `AI_MAX_MICROUSD_PER_TOKEN` | Maximum cost per billable token across all selected models. |
| `AI_PROVIDER_USAGE_BOUND_CONFIRMED=true` | Confirms that the chosen text adapters enforce the input and output bounds, including billable reasoning. Leave false until verified. |
| `AI_TUTOR_WEB_SEARCH=true`, `AI_TUTOR_SEARCH_MAX_MICROUSD` | Enable Gemini grounding only with a verified ceiling for all search charges per request. |
| `AI_VOICE_MAX_MICROUSD_PER_REQUEST` | Upper bound for one server speech request, including all applicable provider charges. Leave zero to disable server speech. |

Each text attempt reserves the UTF-8 byte length of serialized messages plus 64 framing tokens per message and 640 output tokens, multiplied by the configured rate. The reservation covers two potential attempts, or three with Gemini grounding plus the search ceiling. A speech request reserves its own upper bound from the same daily budget.

Missing limits, unavailable storage and exhausted budgets stop dispatch. The database retains the entire reservation after errors or timeouts because an unanswered request may still have incurred a cost. Use provider-side spending limits as well. Raising a ceiling requires operator approval.

## Local verification

The Vitest suites `tests/tutor-*.test.ts`, `tests/tutor-chat.test.tsx`, `tests/agent-privacy.test.tsx` and `tests/provider-execution-controls.test.ts` exercise authorization, conversation context, simulated transports, isolation and cancellation. PGlite runs the actual budget migrations to check rollback, daily windows, paired requests, role restrictions and the global ceiling. Live service availability and actual provider prices require separate verification.

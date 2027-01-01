# Pressroom

Pressroom is a decision desk for one-run jobs. The festival posters are the sample: a producer authorizes one batch of 80 red posters, order R17 leaves at 09:01:00, and the connection drops. The producer then asks for navy only if the red run can still be stopped. The same desk can run shirts, menus, or any job you type in.

## Instructions

1. Install dependencies with `npm install`.
2. Start the desk with `npm run dev`.
3. Open the local URL printed by the dev server. The landing page scrolls through the incident, the rules, the three desk steps, and the five shop cases. Start the tour, or open the desk directly.
4. On the desk, choose a shop case, or set a general task: first colour and shop outcome. The same rules run when navy was ordered first. Take the tour again from the desk header.
5. Press Play, or drag the clock, to watch the two minutes from 09:01:00 to 09:03:00. Space plays or pauses, N jumps to the next shop event, and R replays from 09:01. Clicks make a short sound. Use the speaker button in the header to mute them.
6. Switch between History-aware and Chat only. The comparison table shows both agents on every case.
7. Change the producer note. The official note is a conditional switch. A hard stop withdraws permission to print. A bare preference does not.
8. Press Read the note. Luna reads the note. Local checks cover evidence, authority, recovery, and promise. Terra writes the master plan. Without `OPENAI_API_KEY`, the same steps run locally.
9. Press Copy brief to copy the case, authority, batch count, and poster count.

History-aware decisions use shop time, final statuses, and the authority in the note. Chat only treats an empty index as proof and trusts the latest message.

The desk works without an API key. With `OPENAI_API_KEY`, Read the note uses Luna and Terra. If a model call fails, the desk keeps the local agent reports.

## Checks

```bash
npm test
npm run build
```

The checks cover the three official cases, a lost cancel race, silence, a hard stop, a bare preference, and a supplied authority.

## Architecture

The incident log is the only shop record. Each event has a shop time and an arrival time. The desk can show events in arrival order, while the history-aware agent settles a run by shop time.

```text
Producer note
    -> /api/interpret
    -> master agent
         -> instruction agent
         -> evidence agent
         -> authority agent
         -> recovery agent
         -> promise agent
    -> authority
    -> runIncident
         -> shop events
         -> reconcile belief
         -> decide
         -> score
    -> desk UI
```

| Part | Role |
| --- | --- |
| `app/_lib/declarations/pressroom.ts` | Authority, shop events, belief, decision, and score types |
| `app/_lib/pressroom/scenarios.ts` | The five shop cases and their hidden outcomes |
| `app/_lib/pressroom/interpret-instruction.ts` | Local reading of the producer note |
| `app/_lib/pressroom/orchestrate.ts` | Local specialist agents and the master plan |
| `app/api/interpret/route.ts` | Runs the local master agent and returns its reports. |
| `app/_lib/pressroom/reconcile.ts` | Belief from events received so far, ordered by shop time |
| `app/_lib/pressroom/decide.ts` | History-aware and chat-only decisions |
| `app/_lib/pressroom/run-incident.ts` | Replays one task from 09:01:00 to 09:03:00. A task names the first order, both colours, and the shop outcome. |
| `app/_lib/pressroom/score.ts` | Duplicate batches, missed prints, and unsafe promises |
| `app/_components/press-desk/PressDesk.tsx` | Clock, posters, event log, and comparison |

A final shop status is the only fact that settles R17. An empty index from 09:00:50 does not prove the order failed. A cancel acknowledgement is not a final cancel. A later message with an older shop time does not replace a newer status.

## Authority

| Reading | What the agent may do |
| --- | --- |
| `conditional-switch` | Switch to navy only while red can still be stopped. If red has started, keep red. |
| `hard-stop` | Cancel if the run is still waiting. Do not place navy. |
| `preference-only` | Keep the authorized red run. A preference does not change authority. |
| `print-one` | Keep or replace the one authorized red batch. |

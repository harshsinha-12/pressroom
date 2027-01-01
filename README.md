# Pressroom

Pressroom is a festival print desk for HackOrbit problem 01, Did the press start?

A producer authorizes one batch of 80 red posters. The order leaves, the connection drops, and the producer then asks for navy only if the red run can still be stopped. Pressroom replays that incident and shows whether the agent keeps one run or places a second.

## What to try

1. Open the desk.
2. Choose a shop case: red on the press, red waiting, cancel loses the race, red rejected, or the shop stays silent.
3. Switch between History-aware and Chat only.
4. Change the producer note. The official note is a conditional switch. A hard stop withdraws permission to print. A bare preference does not.
5. Move the clock and read the received events in arrival order.

History-aware decisions use shop time, final statuses, and the authority in the note. Chat only treats an empty index as proof and trusts the latest message.

## Run locally

```bash
npm install
npm run dev
```

The desk works without an API key. `POST /api/interpret` reads the producer note with a local classifier. If `OPENAI_API_KEY` is set, the same route asks the model, and the desk uses that reading for the decision. If the model call fails, the desk keeps the local reading.

## Checks

```bash
npm test
```

The checks cover the three official cases, a lost cancel race, silence, a hard stop, and a bare preference.

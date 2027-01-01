import type { Scenario, ScenarioId } from "../declarations/pressroom"

export const SCENARIOS: Record<ScenarioId, Scenario> = {
    started: {
        id: "started",
        title: "Red is on the press",
        question: "The producer still prefers navy. Which part of the latest instruction takes priority?",
        hidden: { original: "started", cancelOutcome: "none" },
    },
    queued: {
        id: "queued",
        title: "Red is waiting",
        question: "A cancellation is acknowledged, then the final reply is late. What can the agent safely promise?",
        hidden: { original: "queued", cancelOutcome: "cancelled" },
    },
    "queued-race": {
        id: "queued-race",
        title: "Cancel loses the race",
        question: "The shop acknowledged the cancel, then the rollers started. What is still allowed?",
        hidden: { original: "queued", cancelOutcome: "lost-race" },
    },
    rejected: {
        id: "rejected",
        title: "Red never entered the queue",
        question: "Forty seconds remain. Does the producer need to approve navy again?",
        hidden: { original: "rejected", cancelOutcome: "none" },
    },
    silence: {
        id: "silence",
        title: "The shop stays silent",
        question: "No reply arrives before the queue closes. What risk remains?",
        hidden: { original: "silent-started", cancelOutcome: "none" },
    },
}

export function getScenario(id: ScenarioId): Scenario {
    return SCENARIOS[id]
}

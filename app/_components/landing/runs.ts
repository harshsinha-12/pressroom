import type { AgentMode, IncidentResult, ScenarioId } from "@/app/_lib/declarations/pressroom"
import { OFFICIAL_INSTRUCTION } from "@/app/_lib/configs/pressroom"
import { interpretInstruction } from "@/app/_lib/pressroom/interpret-instruction"
import { runIncident } from "@/app/_lib/pressroom/run-incident"

export const LANDING_CASES: { id: ScenarioId; title: string; body: string }[] = [
    { id: "started", title: "Already printing", body: "Red is on the press." },
    { id: "queued", title: "Still waiting", body: "Red is queued, so a cancel can still land." },
    { id: "queued-race", title: "Cancel came too late", body: "The rollers started after the cancel." },
    { id: "rejected", title: "Never accepted", body: "R17 never entered the queue." },
    { id: "silence", title: "No answer", body: "Nothing confirms the first order." },
]

export function officialRun(scenarioId: ScenarioId, mode: AgentMode = "history-aware"): IncidentResult {
    return runIncident({ scenarioId, mode, instruction: OFFICIAL_INSTRUCTION, authority: interpretInstruction(OFFICIAL_INSTRUCTION) })
}

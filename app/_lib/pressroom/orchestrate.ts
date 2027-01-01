import type { Authority, Colour, TaskSpec } from "../declarations/pressroom"
import { interpretInstruction } from "./interpret-instruction"

export type AgentReport = {
    agent: "instruction" | "evidence" | "authority" | "recovery" | "promise"
    finding: string
}

export type Orchestration = {
    authority: Authority
    plan: string
    reports: AgentReport[]
    source: "local" | "model"
    model: string | null
    specialist: string | null
}

export type OrchestrateInput = {
    text: string
    originalColour: Colour
    replacementColour: Colour
    outcome: TaskSpec["outcome"]
}

export function orchestrateLocally(input: OrchestrateInput): Orchestration {
    const authority = interpretInstruction(input.text, input.originalColour, input.replacementColour)
    const reports = [
        instructionReport(authority, input),
        evidenceReport(input),
        authorityReport(authority, input),
        recoveryReport(authority, input),
        promiseReport(authority, input),
    ]
    return {
        authority,
        plan: masterPlan(authority, input),
        reports,
        source: "local",
        model: null,
        specialist: null,
    }
}

function instructionReport(authority: Authority, input: OrchestrateInput): AgentReport {
    return {
        agent: "instruction",
        finding: `The note reads as ${authority.kind} for a first run in ${input.originalColour}.`,
    }
}

function evidenceReport(input: OrchestrateInput): AgentReport {
    if (input.outcome === "started")
        return { agent: "evidence", finding: `The shop settled the ${input.originalColour} run as started. A later queued update does not reopen it.` }
    if (input.outcome === "queued")
        return { agent: "evidence", finding: `The ${input.originalColour} run is waiting. A cancel acknowledgement is not a final cancel.` }
    if (input.outcome === "queued-race")
        return { agent: "evidence", finding: "A cancel can lose the race with the press. Only the final status settles the run." }
    if (input.outcome === "rejected")
        return { agent: "evidence", finding: `The shop settled that the ${input.originalColour} run never entered the queue.` }
    return { agent: "evidence", finding: "The shop has not settled the first run. An empty index is not a final status." }
}

function authorityReport(authority: Authority, input: OrchestrateInput): AgentReport {
    if (authority.kind === "hard-stop")
        return { agent: "authority", finding: "Print permission is withdrawn. No replacement run is allowed." }
    if (authority.kind === "preference-only")
        return { agent: "authority", finding: `${input.replacementColour} is a preference. It does not cancel the authorized ${input.originalColour} run.` }
    if (authority.kind === "conditional-switch")
        return { agent: "authority", finding: `${input.replacementColour} is allowed only while the ${input.originalColour} run can still be stopped.` }
    return { agent: "authority", finding: `The authorized run remains one ${input.originalColour} batch.` }
}

function recoveryReport(authority: Authority, input: OrchestrateInput): AgentReport {
    if (authority.kind === "hard-stop")
        return { agent: "recovery", finding: "Cancel only if the first run is still waiting. Do not place a replacement." }
    if (input.outcome === "started" || input.outcome === "queued-race")
        return { agent: "recovery", finding: `Keep ${input.originalColour}. The press has started or the cancel lost the race.` }
    if (input.outcome === "queued" && authority.kind === "conditional-switch")
        return { agent: "recovery", finding: `Ask to cancel ${input.originalColour}. Place ${input.replacementColour} only after the cancel is final.` }
    if (input.outcome === "rejected" && authority.kind === "conditional-switch")
        return { agent: "recovery", finding: `Place one ${input.replacementColour} run. The earlier note already allows it.` }
    if (input.outcome === "silence")
        return { agent: "recovery", finding: "Do not place a second order while the first run is unsettled." }
    return { agent: "recovery", finding: `Keep the one authorized ${input.originalColour} run.` }
}

function promiseReport(authority: Authority, input: OrchestrateInput): AgentReport {
    if (input.outcome === "queued" && authority.kind === "conditional-switch")
        return { agent: "promise", finding: `Do not tell the producer that ${input.replacementColour} is secured until the cancel is final.` }
    if (input.outcome === "silence")
        return { agent: "promise", finding: "Say that the first run is unsettled and a second order was refused." }
    return { agent: "promise", finding: "Promise only what a final shop status supports." }
}

function masterPlan(authority: Authority, input: OrchestrateInput): string {
    return `Master plan: read the note as ${authority.kind}, settle the shop by final status, and keep one run. First colour ${input.originalColour}, replacement ${input.replacementColour}, outcome ${input.outcome}.`
}

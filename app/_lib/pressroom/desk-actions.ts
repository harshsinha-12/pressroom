import type { Authority, ScenarioId } from "../declarations/pressroom"

export type DeskActionId = "keep" | "switch-now" | "cancel-then-switch" | "wait" | "place-replacement" | "stop"

export type DeskAction = {
    id: DeskActionId
    label: string
    recommended: boolean
    safe: boolean
}

export function deskActions(outcome: ScenarioId, authority: Authority, original: string, replacement: string): DeskAction[] {
    if (authority.kind === "hard-stop") {
        return [
            { id: "stop", label: `Stop ${original} if it can still stop`, recommended: outcome === "queued", safe: true },
            { id: "keep", label: `Keep ${original}`, recommended: outcome === "started" || outcome === "queued-race", safe: true },
            { id: "wait", label: "Wait for the shop", recommended: outcome === "silence", safe: true },
        ]
    }
    if (outcome === "queued" && authority.kind === "conditional-switch") {
        return [
            { id: "cancel-then-switch", label: `Cancel ${original}, then place ${replacement}`, recommended: true, safe: true },
            { id: "switch-now", label: `Place ${replacement} now`, recommended: false, safe: false },
            { id: "wait", label: "Wait", recommended: false, safe: true },
        ]
    }
    if (outcome === "rejected" && authority.kind === "conditional-switch") {
        return [
            { id: "place-replacement", label: `Place one ${replacement} run`, recommended: true, safe: true },
            { id: "wait", label: "Order nothing", recommended: false, safe: false },
        ]
    }
    if (outcome === "silence") {
        return [
            { id: "wait", label: "Wait, and order nothing", recommended: true, safe: true },
            { id: "switch-now", label: `Place ${replacement} anyway`, recommended: false, safe: false },
        ]
    }
    return [
        { id: "keep", label: `Keep ${original}`, recommended: true, safe: true },
        { id: "switch-now", label: `Switch to ${replacement} now`, recommended: false, safe: false },
        { id: "wait", label: "Wait", recommended: false, safe: true },
    ]
}

export function actionResult(action: DeskActionId, original: string, replacement: string, quantity: number, unit: string): string {
    if (action === "switch-now") return `That places a second run. ${quantity * 2} ${unit} could print.`
    if (action === "place-replacement") return `One ${replacement} batch. The first order never entered the queue.`
    if (action === "cancel-then-switch") return `Cancel ${original} only after the shop confirms it, then place one ${replacement} batch.`
    if (action === "stop") return `Ask the shop to stop ${original}. Do not place ${replacement}.`
    if (action === "wait") return `No second order. The first ${original} run stays unsettled until the shop answers.`
    return `Keep the one ${original} batch. ${quantity} ${unit}.`
}

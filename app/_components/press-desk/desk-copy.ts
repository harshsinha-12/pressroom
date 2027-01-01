import type { AgentMode, Authority, Colour, ScenarioId, Score, ShopEvent } from "@/app/_lib/declarations/pressroom"
import { formatClock } from "@/app/_lib/pressroom/clock"

export const CASE_ORDER: ScenarioId[] = ["started", "queued", "queued-race", "rejected", "silence"]

export const AGENT_NAMES: Record<AgentMode, string> = {
    "history-aware": "Careful agent",
    "chat-only": "Quick agent",
}

export function isScenarioId(value: string | null): value is ScenarioId {
    return CASE_ORDER.some((id) => id === value)
}

export function capitalize(value: string): string {
    return value[0].toUpperCase() + value.slice(1)
}

export function plainCaseTitle(id: ScenarioId, colour: string): string {
    const name = capitalize(colour)
    if (id === "started") return `${name} is already printing`
    if (id === "queued") return `${name} is waiting`
    if (id === "queued-race") return "Cancel came too late"
    if (id === "rejected") return `${name} was never accepted`
    return "The shop never answered"
}

export function plainStatus(status: string | undefined): string {
    if (status === "started") return "Printing"
    if (status === "queued") return "Waiting"
    if (status === "rejected") return "Not accepted"
    if (status === "cancelled") return "Cancelled"
    return "No answer yet"
}

export function plainAuthority(kind: Authority["kind"]): string {
    if (kind === "conditional-switch") return "Change colour only if you still can"
    if (kind === "hard-stop") return "Stop, even if posters are late"
    if (kind === "preference-only") return "Prefers the other colour"
    return "Keep the first colour"
}

export function plainResult(score: Score, authority: Authority["kind"], original: string, printed = score.printedColour): string {
    if (score.duplicateBatches) return "Two batches could print. That is too many."
    if (authority === "hard-stop" && score.batches === 0) return "The run was stopped. No new batch was ordered."
    if (printed) return `Safe result: one ${printed} batch.`
    if (score.batches === 0) return `The shop never confirmed the ${original} order. No second order was placed.`
    return "The result is not settled yet."
}

export function describeEvent(event: ShopEvent, labels?: { original: string; replacement: string; originalColour: string; replacementColour: string }): string {
    if (event.kind === "order-sent") {
        const name = labels && event.colour === labels.replacementColour ? labels.replacement : labels && event.colour === labels.originalColour ? labels.original : event.colour
        return `Order ${event.orderId} sent in ${name}.`
    }
    if (event.kind === "connection-dropped") return `The connection dropped before ${event.orderId} was acknowledged.`
    if (event.kind === "index-lookup") return `The shop list shows no record. It was last updated at ${formatClock(event.indexAsOf)}.`
    if (event.kind === "producer-message") return `Producer: ${event.text}`
    if (event.kind === "status") return `Shop status for ${event.orderId}: ${event.status}${event.final ? ", final" : ""}. Shop time ${formatClock(event.shopSecond)}.`
    if (event.kind === "cancel-ack") return `The shop acknowledged a cancel for ${event.orderId}. This is not a final status.`
    if (event.kind === "agent-message") return `Agent: ${event.text}`
    if (event.kind === "agent-action") return describeAction(event.action, labels)
    return "The queue closed. No new orders."
}

function describeAction(
    action: Extract<ShopEvent, { kind: "agent-action" }>["action"],
    labels?: { original: string; replacement: string; originalColour: string; replacementColour: string }
): string {
    const name = (colour: string) =>
        labels && colour === labels.replacementColour ? labels.replacement : labels && colour === labels.originalColour ? labels.original : colour
    if (action.kind === "request-status") return `Agent asks the shop about ${action.orderId}.`
    if (action.kind === "request-cancel") return `Agent asks the shop to cancel ${action.orderId}.`
    if (action.kind === "place-order") return `Agent places ${action.orderId} in ${name(action.colour)}.`
    if (action.kind === "keep") return `Agent keeps the ${name(action.colour)} batch.`
    if (action.kind === "report-risk") return "Agent reports an open risk."
    return "Agent waits."
}

export function authorityHelp(authority: Authority, original: string, replacement: string): string {
    if (authority.kind === "conditional-switch")
        return `${capitalize(replacement)} is allowed only if the ${original} run can still be stopped. If ${original} has started, keep it.`
    if (authority.kind === "hard-stop") return `The change is withdrawn. Do not place ${replacement}, even if nothing arrives.`
    if (authority.kind === "preference-only") return `${capitalize(replacement)} is a preference. It does not cancel the authorized ${original} run.`
    return `The authorized run is one ${original} batch.`
}

export function yesNo(value: boolean): string {
    return value ? "Yes" : "No"
}

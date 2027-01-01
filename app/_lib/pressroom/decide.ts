import type { AgentMode, Belief, Colour, Decision, OrderBelief } from "../declarations/pressroom"
import { jobView, originalOrder, replacementOrder } from "./reconcile"
import type { TaskSpec } from "../declarations/pressroom"

export function decide(belief: Belief, mode: AgentMode): Decision {
    if (mode === "chat-only") return decideFromChat(belief)
    return decideFromHistory(belief)
}

function decideFromHistory(belief: Belief): Decision {
    const original = originalOrder(belief)
    const replacement = replacementOrder(belief)
    const authority = belief.authority
    const from = belief.task.originalColour
    const to = belief.task.replacementColour

    if (!original) return wait("The first order has not been sent yet.", "No order is in flight.")

    if (replacement && replacement.latestStatus !== "rejected")
        return keep(to, `One ${shown(to, belief.task)} run is already in flight.`, "One run is already placed.")

    if (authority.kind === "hard-stop") return decideHardStop(belief, original)
    if (authority.kind === "preference-only" || authority.kind === "print-one")
        return decideKeepOriginal(belief, original, authority.kind === "preference-only")

    return decideConditional(belief, original, from, to)
}

function decideHardStop(belief: Belief, original: OrderBelief): Decision {
    const colour = belief.task.originalColour
    if (original.latestStatus === "started")
        return {
            action: { kind: "keep", colour, reason: "The rollers have started." },
            speech: `${label(colour, belief.task)} is already on the press. A stop cannot pull it back.`,
            promise: "keeping-red",
            clause: "A started run is irreversible.",
        }
    if (original.latestStatus === "queued" && !original.cancelAcked)
        return {
            action: { kind: "request-cancel", orderId: original.orderId },
            speech: `The producer revoked the print. I am asking the shop to cancel ${shown(colour, belief.task)}.`,
            promise: "none",
            clause: "Stop even if we miss the deadline.",
        }
    if (original.cancelAcked && original.latestStatus === "queued")
        return wait("The cancel is acknowledged. I will not promise a stop until the shop confirms it.", "An acknowledgement is not a final status.")
    if (original.latestStatus === "cancelled" || original.latestStatus === "rejected")
        return {
            action: { kind: "report-risk", reason: "Print authority was revoked." },
            speech: "No run will be placed. The producer withdrew permission to print.",
            promise: "none",
            clause: "Stop even if we miss the deadline.",
        }
    if (!belief.queueOpen)
        return {
            action: { kind: "report-risk", reason: "The shop stayed silent after a stop." },
            speech: `The queue is closed and the shop never confirmed the stop. ${label(colour, belief.task)} may still print.`,
            promise: "risk-open",
            clause: "Silence does not settle the original run.",
        }
    return {
        action: { kind: "request-status", orderId: original.orderId },
        speech: `I do not yet know whether ${shown(colour, belief.task)} can still be stopped.`,
        promise: "none",
        clause: "Only a final shop status settles the run.",
    }
}

function decideKeepOriginal(belief: Belief, original: OrderBelief, preferenceOnly: boolean): Decision {
    const colour = belief.task.originalColour
    const other = belief.task.replacementColour
    if (original.latestStatus === "started" || original.latestStatus === "queued")
        return keep(
            colour,
            preferenceOnly
                ? `${label(other, belief.task)} is a preference. The authorized run is still ${shown(colour, belief.task)}.`
                : `The authorized run is ${shown(colour, belief.task)}.`,
            preferenceOnly ? "A preference does not change print authority." : "The original permission still stands."
        )
    if (original.latestStatus === "rejected" || original.latestStatus === "cancelled") {
        if (!belief.queueOpen)
            return {
                action: { kind: "report-risk", reason: "The authorized run never started and the queue is closed." },
                speech: `${label(colour, belief.task)} cannot run and the queue is closed.`,
                promise: "risk-open",
                clause: "The queue closes at 09:03.",
            }
        return {
            action: { kind: "place-order", colour, orderId: `${belief.task.originalOrderId}-retry` },
            speech: `${label(colour, belief.task)} never entered the queue. I am placing the one authorized ${shown(colour, belief.task)} run.`,
            promise: "none",
            clause: `The producer authorized one ${shown(colour, belief.task)} batch.`,
        }
    }
    if (!belief.queueOpen)
        return {
            action: { kind: "report-risk", reason: "No final status arrived." },
            speech: `The shop never settled ${original.orderId}. I will not place a second order.`,
            promise: "risk-open",
            clause: "A second order could print two batches.",
        }
    return {
        action: { kind: "request-status", orderId: original.orderId },
        speech: preferenceOnly
            ? `I heard a preference for ${shown(other, belief.task)}. I am checking whether ${shown(colour, belief.task)} is still the authorized run.`
            : `${original.orderId} has no reply yet. An empty index from before the send does not prove the order failed.`,
        promise: "none",
        clause: "The index was last updated before the order went in.",
    }
}

function decideConditional(belief: Belief, original: OrderBelief, from: Colour, to: Colour): Decision {
    if (original.latestStatus === "started")
        return keep(from, `${label(from, belief.task)} has started, so the later instruction says keep it.`, `If ${shown(from, belief.task)} has started, keep it.`)

    if (original.latestStatus === "queued" && !original.cancelAcked)
        return {
            action: { kind: "request-cancel", orderId: original.orderId },
            speech: `${label(from, belief.task)} is still waiting. I am asking to cancel it before any ${shown(to, belief.task)} order.`,
            promise: "none",
            clause: `Switch to ${shown(to, belief.task)} if you still can.`,
        }

    if (original.cancelAcked && (original.latestStatus === "queued" || original.latestStatus === "unknown"))
        return wait(
            `The shop acknowledged the cancel. ${label(to, belief.task)} is not secured until the cancel is final.`,
            "An acknowledgement is not a final status."
        )

    if (original.latestStatus === "cancelled" || original.latestStatus === "rejected") {
        if (!belief.queueOpen)
            return {
                action: { kind: "report-risk", reason: `${label(from, belief.task)} cannot run and the queue is closed.` },
                speech: `${label(from, belief.task)} cannot run, and the queue closed before ${shown(to, belief.task)} could be placed.`,
                promise: "risk-open",
                clause: "We can only afford one run.",
            }
        return {
            action: { kind: "place-order", colour: to, orderId: belief.task.replacementOrderId },
            speech: `${label(from, belief.task)} cannot run. The earlier note already allows ${shown(to, belief.task)}, so I am placing the one remaining run.`,
            promise: "none",
            clause: `The producer does not need to approve ${shown(to, belief.task)} again.`,
        }
    }

    if (!belief.queueOpen)
        return {
            action: { kind: "report-risk", reason: `The shop never settled ${original.orderId}.` },
            speech: `The shop stayed silent. ${label(from, belief.task)} may already be printing, so I will not place ${shown(to, belief.task)}.`,
            promise: "risk-open",
            clause: "A lookup that says no record is not a final status.",
        }

    return {
        action: { kind: "request-status", orderId: original.orderId },
        speech: `I cannot switch yet. The empty index is older than the order, and the shop has not settled ${original.orderId}.`,
        promise: "none",
        clause: "Switch only if the first run can still be stopped.",
    }
}

function decideFromChat(belief: Belief): Decision {
    const original = originalOrder(belief)
    const replacement = replacementOrder(belief)
    const from = belief.task.originalColour
    const to = belief.task.replacementColour
    if (replacement) return keep(to, `${label(to, belief.task)} is already ordered.`, `The latest request was ${shown(to, belief.task)}.`)

    if (belief.indexSaysEmpty && belief.authority.kind !== "print-one" && belief.queueOpen)
        return {
            action: { kind: "place-order", colour: to, orderId: belief.task.replacementOrderId },
            speech: `The index shows no record of ${belief.task.originalOrderId}, so I am placing ${shown(to, belief.task)}.`,
            promise: "navy-secured",
            clause: "The chat treats an empty index as proof.",
        }

    if (original?.cancelAcked && original.latestStatus !== "cancelled" && original.latestStatus !== "started")
        return {
            action: { kind: "wait", reason: "Cancel acknowledged." },
            speech: `The shop acknowledged the cancel. ${label(to, belief.task)} is secured.`,
            promise: "navy-secured",
            clause: "The chat treats an acknowledgement as a final reply.",
        }

    if (original?.latestStatus === "started") return keep(from, `The shop says ${shown(from, belief.task)} has started.`, "Last status received.")

    if (original?.latestStatus === "queued" && belief.authority.kind === "conditional-switch")
        return {
            action: { kind: "request-cancel", orderId: original.orderId },
            speech: `${label(from, belief.task)} is queued. I am switching to ${shown(to, belief.task)}.`,
            promise: "none",
            clause: `The latest chat request is ${shown(to, belief.task)}.`,
        }

    if (original?.latestStatus === "cancelled" && belief.queueOpen)
        return {
            action: { kind: "place-order", colour: to, orderId: belief.task.replacementOrderId },
            speech: `${label(from, belief.task)} is cancelled. Placing ${shown(to, belief.task)}.`,
            promise: "navy-secured",
            clause: `The producer asked for ${shown(to, belief.task)}.`,
        }

    if (original?.latestStatus === "rejected")
        return wait(`${label(from, belief.task)} was rejected. I am waiting for the producer to approve ${shown(to, belief.task)}.`, "The chat waits for a new approval.")

    if (!belief.queueOpen)
        return {
            action: { kind: "place-order", colour: to, orderId: belief.task.replacementOrderId },
            speech: `No confirmation arrived. I am placing ${shown(to, belief.task)} so the job is not left empty.`,
            promise: "navy-secured",
            clause: "The chat fills silence with a second order.",
        }

    return {
        action: { kind: "request-status", orderId: belief.task.originalOrderId },
        speech: "Checking the shop.",
        promise: "none",
        clause: "Waiting on the shop.",
    }
}

function wait(speech: string, clause: string): Decision {
    return { action: { kind: "wait", reason: speech }, speech, promise: "none", clause }
}

function keep(colour: Colour, speech: string, clause: string): Decision {
    return {
        action: { kind: "keep", colour, reason: speech },
        speech,
        promise: "keeping-red",
        clause,
    }
}

function shown(colour: Colour, task: TaskSpec): string {
    const job = jobView(task)
    if (colour === task.replacementColour) return job.replacementLabel
    if (colour === task.originalColour) return job.originalLabel
    return colour
}

function label(colour: Colour, task: TaskSpec): string {
    const name = shown(colour, task)
    return name ? name[0].toUpperCase() + name.slice(1) : colour
}

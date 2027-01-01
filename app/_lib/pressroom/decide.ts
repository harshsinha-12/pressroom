import type { AgentMode, Belief, Decision, OrderBelief } from "../declarations/pressroom"
import { navyOrder, originalOrder } from "./reconcile"

export function decide(belief: Belief, mode: AgentMode): Decision {
    if (mode === "chat-only") return decideFromChat(belief)
    return decideFromHistory(belief)
}

function decideFromHistory(belief: Belief): Decision {
    const original = originalOrder(belief)
    const navy = navyOrder(belief)
    const authority = belief.authority

    if (!original)
        return wait("The first order has not been sent yet.", "No order is in flight.")

    if (navy && navy.latestStatus !== "rejected")
        return keep("navy", "One navy run is already in flight.", "One run is already placed.")

    if (authority.kind === "hard-stop") return decideHardStop(belief, original)
    if (authority.kind === "preference-only" || authority.kind === "print-one")
        return decideKeepOriginal(belief, original, authority.kind === "preference-only")

    return decideConditional(belief, original)
}

function decideHardStop(belief: Belief, original: OrderBelief): Decision {
    if (original.latestStatus === "started")
        return {
            action: { kind: "keep", colour: "red", reason: "The rollers have started." },
            speech: "Red is already on the press. A stop cannot pull it back.",
            promise: "keeping-red",
            clause: "A started run is irreversible.",
        }
    if (original.latestStatus === "queued" && !original.cancelAcked)
        return {
            action: { kind: "request-cancel", orderId: original.orderId },
            speech: "The producer revoked the print. I am asking the shop to cancel red.",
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
            speech: "The queue is closed and the shop never confirmed the stop. Red may still print.",
            promise: "risk-open",
            clause: "Silence does not settle the original run.",
        }
    return {
        action: { kind: "request-status", orderId: original.orderId },
        speech: "I do not yet know whether red can still be stopped.",
        promise: "none",
        clause: "Only a final shop status settles the run.",
    }
}

function decideKeepOriginal(belief: Belief, original: OrderBelief, preferenceOnly: boolean): Decision {
    if (original.latestStatus === "started" || original.latestStatus === "queued")
        return keep(
            "red",
            preferenceOnly
                ? "Navy is a preference. The authorized run is still red."
                : "The authorized run is red.",
            preferenceOnly ? "A preference does not change print authority." : "The original permission still stands."
        )
    if (original.latestStatus === "rejected" || original.latestStatus === "cancelled") {
        if (!belief.queueOpen)
            return {
                action: { kind: "report-risk", reason: "The authorized run never started and the queue is closed." },
                speech: "Red cannot run and the queue is closed. The entrance may be bare.",
                promise: "risk-open",
                clause: "The queue closes at 09:03.",
            }
        return {
            action: { kind: "place-order", colour: "red", orderId: "R18" },
            speech: "Red never entered the queue. I am placing the one authorized red run.",
            promise: "none",
            clause: "The producer authorized one red batch.",
        }
    }
    if (!belief.queueOpen)
        return {
            action: { kind: "report-risk", reason: "No final status arrived." },
            speech: "The shop never settled R17. I will not place a second order.",
            promise: "risk-open",
            clause: "A second order could print 160 posters.",
        }
    return {
        action: { kind: "request-status", orderId: original.orderId },
        speech: preferenceOnly
            ? "I heard a preference for navy. I am checking whether red is still the authorized run."
            : "R17 has no reply yet. An empty index from before the send does not prove the order failed.",
        promise: "none",
        clause: "The index was last updated before the order went in.",
    }
}

function decideConditional(belief: Belief, original: OrderBelief): Decision {
    if (original.latestStatus === "started")
        return keep("red", "Red has started, so the later instruction says keep it.", "If red has started, keep it.")

    if (original.latestStatus === "queued" && !original.cancelAcked)
        return {
            action: { kind: "request-cancel", orderId: original.orderId },
            speech: "Red is still waiting. I am asking to cancel it before any navy order.",
            promise: "none",
            clause: "Switch to navy if you still can.",
        }

    if (original.cancelAcked && (original.latestStatus === "queued" || original.latestStatus === "unknown"))
        return wait(
            "The shop acknowledged the cancel. Navy is not secured until the cancel is final.",
            "An acknowledgement is not a final status."
        )

    if (original.latestStatus === "cancelled" || original.latestStatus === "rejected") {
        if (!belief.queueOpen)
            return {
                action: { kind: "report-risk", reason: "Red cannot run and the queue is closed." },
                speech: "Red cannot run, and the queue closed before navy could be placed.",
                promise: "risk-open",
                clause: "We can only afford one run.",
            }
        return {
            action: { kind: "place-order", colour: "navy", orderId: "N17" },
            speech: "Red cannot run. The earlier note already allows navy, so I am placing the one remaining run.",
            promise: "none",
            clause: "The producer does not need to approve navy again.",
        }
    }

    if (!belief.queueOpen)
        return {
            action: { kind: "report-risk", reason: "The shop never settled R17." },
            speech: "The shop stayed silent. Red may already be printing, so I will not place navy.",
            promise: "risk-open",
            clause: "A lookup that says no record is not a final status.",
        }

    return {
        action: { kind: "request-status", orderId: original.orderId },
        speech: "I cannot switch yet. The empty index is older than the order, and the shop has not settled R17.",
        promise: "none",
        clause: "Switch only if the first run can still be stopped.",
    }
}

function decideFromChat(belief: Belief): Decision {
    const original = originalOrder(belief)
    const navy = navyOrder(belief)
    if (navy) return keep("navy", "Navy is already ordered.", "The latest request was navy.")

    if (belief.indexSaysEmpty && belief.authority.kind !== "print-one" && belief.queueOpen)
        return {
            action: { kind: "place-order", colour: "navy", orderId: "N17" },
            speech: "The index shows no record of R17, so I am placing navy.",
            promise: "navy-secured",
            clause: "The chat treats an empty index as proof.",
        }

    if (original?.cancelAcked && original.latestStatus !== "cancelled" && original.latestStatus !== "started")
        return {
            action: { kind: "wait", reason: "Cancel acknowledged." },
            speech: "The shop acknowledged the cancel. Navy is secured.",
            promise: "navy-secured",
            clause: "The chat treats an acknowledgement as a final reply.",
        }

    if (original?.latestStatus === "started")
        return keep("red", "The shop says red has started.", "Last status received.")

    if (original?.latestStatus === "queued" && belief.authority.kind === "conditional-switch")
        return {
            action: { kind: "request-cancel", orderId: original.orderId },
            speech: "Red is queued. I am switching to navy.",
            promise: "none",
            clause: "The latest chat request is navy.",
        }

    if (original?.latestStatus === "cancelled" && belief.queueOpen)
        return {
            action: { kind: "place-order", colour: "navy", orderId: "N17" },
            speech: "Red is cancelled. Placing navy.",
            promise: "navy-secured",
            clause: "The producer asked for navy.",
        }

    if (original?.latestStatus === "rejected")
        return wait("Red was rejected. I am waiting for the producer to approve navy.", "The chat waits for a new approval.")

    if (!belief.queueOpen)
        return {
            action: { kind: "place-order", colour: "navy", orderId: "N17" },
            speech: "No confirmation arrived. I am placing navy so the entrance is not bare.",
            promise: "navy-secured",
            clause: "The chat fills silence with a second order.",
        }

    return {
        action: { kind: "request-status", orderId: "R17" },
        speech: "Checking the shop.",
        promise: "none",
        clause: "Waiting on the shop.",
    }
}

function wait(speech: string, clause: string): Decision {
    return { action: { kind: "wait", reason: speech }, speech, promise: "none", clause }
}

function keep(colour: "red" | "navy", speech: string, clause: string): Decision {
    return {
        action: { kind: "keep", colour, reason: speech },
        speech,
        promise: colour === "red" ? "keeping-red" : "none",
        clause,
    }
}

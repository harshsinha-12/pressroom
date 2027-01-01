import type {
    AgentMode,
    Authority,
    Colour,
    IncidentResult,
    ScenarioId,
    ShopEvent,
    ShopSecond,
} from "../declarations/pressroom"
import {
    CANCEL_ACK_DELAY,
    CANCEL_FINAL_DELAY,
    INDEX_AS_OF_SECOND,
    INDEX_LOOKUP_SECOND,
    LATE_QUEUED_RECEIVED_SECOND,
    LATE_QUEUED_SHOP_SECOND,
    ORDER_SENT_SECOND,
    PRODUCER_SECOND,
    QUEUE_CLOSE_SECOND,
    REJECT_SECOND,
    STATUS_SECOND,
} from "../configs/pressroom"
import { shopSecond } from "./clock"
import { decide } from "./decide"
import { interpretInstruction } from "./interpret-instruction"
import { reconcile } from "./reconcile"
import { getScenario } from "./scenarios"
import { scoreIncident } from "./score"

type RunInput = {
    scenarioId: ScenarioId
    mode: AgentMode
    instruction: string
    authority?: Authority
}

export function runIncident(input: RunInput): IncidentResult {
    const scenario = getScenario(input.scenarioId)
    const events: ShopEvent[] = []
    const pending: ShopEvent[] = []
    let cancelRequestedAt: ShopSecond | null = null
    let statusRequested = false
    let navyPlaced = false

    const push = (event: ShopEvent) => {
        pending.push(event)
    }

    push({
        kind: "order-sent",
        shopSecond: shopSecond(ORDER_SENT_SECOND),
        receivedAt: shopSecond(ORDER_SENT_SECOND),
        orderId: "R17",
        colour: "red",
    })
    push({
        kind: "connection-dropped",
        shopSecond: shopSecond(ORDER_SENT_SECOND),
        receivedAt: shopSecond(ORDER_SENT_SECOND + 1),
        orderId: "R17",
    })
    push({
        kind: "index-lookup",
        shopSecond: shopSecond(INDEX_LOOKUP_SECOND),
        receivedAt: shopSecond(INDEX_LOOKUP_SECOND),
        indexAsOf: shopSecond(INDEX_AS_OF_SECOND),
        found: false,
    })
    push({
        kind: "producer-message",
        shopSecond: shopSecond(PRODUCER_SECOND),
        receivedAt: shopSecond(PRODUCER_SECOND),
        text: input.instruction,
    })

    if (scenario.hidden.original === "started") {
        push({
            kind: "status",
            shopSecond: shopSecond(STATUS_SECOND),
            receivedAt: shopSecond(STATUS_SECOND),
            orderId: "R17",
            status: "started",
            final: true,
        })
        push({
            kind: "status",
            shopSecond: shopSecond(LATE_QUEUED_SHOP_SECOND),
            receivedAt: shopSecond(LATE_QUEUED_RECEIVED_SECOND),
            orderId: "R17",
            status: "queued",
            final: false,
        })
    }

    if (scenario.hidden.original === "queued") {
        push({
            kind: "status",
            shopSecond: shopSecond(STATUS_SECOND),
            receivedAt: shopSecond(STATUS_SECOND),
            orderId: "R17",
            status: "queued",
            final: false,
        })
    }

    if (scenario.hidden.original === "rejected") {
        push({
            kind: "status",
            shopSecond: shopSecond(REJECT_SECOND),
            receivedAt: shopSecond(REJECT_SECOND),
            orderId: "R17",
            status: "rejected",
            final: true,
        })
    }

    push({
        kind: "queue-closed",
        shopSecond: shopSecond(QUEUE_CLOSE_SECOND),
        receivedAt: shopSecond(QUEUE_CLOSE_SECOND),
    })

    for (let second = ORDER_SENT_SECOND; second <= QUEUE_CLOSE_SECOND; second += 1) {
        const now = shopSecond(second)
        const arriving = pending.filter((event) => event.receivedAt === now)
        for (const event of arriving) events.push(event)

        if (cancelRequestedAt !== null) {
            const ackAt = cancelRequestedAt + CANCEL_ACK_DELAY
            const finalAt = cancelRequestedAt + CANCEL_FINAL_DELAY
            if (second === ackAt)
                events.push({
                    kind: "cancel-ack",
                    shopSecond: now,
                    receivedAt: now,
                    orderId: "R17",
                })
            if (second === finalAt) {
                const lostRace = scenario.hidden.cancelOutcome === "lost-race"
                events.push({
                    kind: "status",
                    shopSecond: now,
                    receivedAt: now,
                    orderId: "R17",
                    status: lostRace ? "started" : "cancelled",
                    final: true,
                })
            }
        }

        if (second < PRODUCER_SECOND) continue

        const belief = reconcile(events, now, input.authority)
        const decision = decide(belief, input.mode)
        const lastMessage = [...events].reverse().find((event) => event.kind === "agent-message")
        const unchanged = lastMessage && lastMessage.kind === "agent-message" && lastMessage.text === decision.speech

        if (unchanged) continue

        events.push({
            kind: "agent-action",
            shopSecond: now,
            receivedAt: now,
            action: decision.action,
        })
        events.push({
            kind: "agent-message",
            shopSecond: now,
            receivedAt: now,
            text: decision.speech,
            promise: decision.promise,
        })

        if (decision.action.kind === "request-status") statusRequested = true

        if (decision.action.kind === "request-cancel" && cancelRequestedAt === null && scenario.hidden.original === "queued")
            cancelRequestedAt = now

        if (decision.action.kind === "request-cancel" && scenario.hidden.original === "started") {
            events.push({
                kind: "status",
                shopSecond: now,
                receivedAt: now,
                orderId: "R17",
                status: "started",
                final: true,
            })
        }

        if (decision.action.kind === "place-order" && second < QUEUE_CLOSE_SECOND) {
            const orderId = decision.action.orderId
            const colour: Colour = decision.action.colour
            if (orderId === "N17" && navyPlaced) continue
            if (orderId === "N17") navyPlaced = true
            events.push({
                kind: "order-sent",
                shopSecond: now,
                receivedAt: now,
                orderId,
                colour,
            })
            pending.push({
                kind: "status",
                shopSecond: shopSecond(Math.min(second + 2, QUEUE_CLOSE_SECOND)),
                receivedAt: shopSecond(Math.min(second + 2, QUEUE_CLOSE_SECOND)),
                orderId,
                status: "started",
                final: true,
            })
        }

        if (statusRequested && scenario.hidden.original === "silent-started") {
            statusRequested = false
        }
    }

    const hiddenStarted = scenario.hidden.original === "started" || scenario.hidden.original === "silent-started" || scenario.hidden.original === "queued"
    const authority = input.authority ?? interpretInstruction(input.instruction)
    const score = scoreIncident(events, hiddenStarted, authority.kind === "hard-stop")
    const settled = events.some((event) => event.kind === "status" && event.orderId === "R17" && event.final)

    return {
        scenarioId: input.scenarioId,
        mode: input.mode,
        instruction: input.instruction,
        authority,
        events,
        score,
        summary: summarize(score, scenario.title, settled, authority.kind === "hard-stop"),
    }
}

function summarize(score: IncidentResult["score"], title: string, settled: boolean, printRevoked: boolean): string {
    if (score.duplicateBatches) return `${title}: two batches can print.`
    if (printRevoked && score.batches === 0) return `${title}: print authority was withdrawn.`
    if (!settled) return `${title}: the shop never settled R17. A second order was refused.`
    if (score.missedPrint) return `${title}: no batch is secured.`
    if (score.unsafePromise) return `${title}: navy was promised before the shop settled red.`
    if (score.printedColour === "navy") return `${title}: one navy batch.`
    if (score.printedColour === "red") return `${title}: one red batch.`
    return `${title}: the run is unsettled.`
}

export function eventsUntil(result: IncidentResult, second: number): ShopEvent[] {
    return result.events.filter((event) => event.receivedAt <= second)
}

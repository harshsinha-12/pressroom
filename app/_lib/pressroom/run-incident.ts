import type {
    AgentMode,
    Authority,
    Colour,
    IncidentResult,
    ScenarioId,
    ShopEvent,
    ShopSecond,
    TaskSpec,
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
import { FESTIVAL_TASK, jobView, reconcile } from "./reconcile"
import { getScenario } from "./scenarios"
import { scoreIncident } from "./score"

type RunInput = {
    scenarioId: ScenarioId
    mode: AgentMode
    instruction: string
    authority?: Authority
    task?: TaskSpec
}

export function runIncident(input: RunInput): IncidentResult {
    const scenario = getScenario(input.scenarioId)
    const outcome = input.task?.outcome ?? (scenario.hidden.original === "silent-started" ? "silence" : scenario.hidden.cancelOutcome === "lost-race" ? "queued-race" : scenario.hidden.original === "queued" ? "queued" : scenario.hidden.original)
    const task: TaskSpec = {
        ...(input.task ?? FESTIVAL_TASK),
        outcome,
        lateStaleStatus: input.task?.lateStaleStatus ?? scenario.id === "started",
        title: input.task?.title ?? scenario.title,
        id: input.task?.id ?? scenario.id,
    }
    const events: ShopEvent[] = []
    const pending: ShopEvent[] = []
    let cancelRequestedAt: ShopSecond | null = null
    let replacementPlaced = false

    const push = (event: ShopEvent) => {
        pending.push(event)
    }

    push({
        kind: "order-sent",
        shopSecond: shopSecond(ORDER_SENT_SECOND),
        receivedAt: shopSecond(ORDER_SENT_SECOND),
        orderId: task.originalOrderId,
        colour: task.originalColour,
    })
    push({
        kind: "connection-dropped",
        shopSecond: shopSecond(ORDER_SENT_SECOND),
        receivedAt: shopSecond(ORDER_SENT_SECOND + 1),
        orderId: task.originalOrderId,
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

    if (task.outcome === "started") {
        push({
            kind: "status",
            shopSecond: shopSecond(STATUS_SECOND),
            receivedAt: shopSecond(STATUS_SECOND),
            orderId: task.originalOrderId,
            status: "started",
            final: true,
        })
        if (task.lateStaleStatus)
            push({
                kind: "status",
                shopSecond: shopSecond(LATE_QUEUED_SHOP_SECOND),
                receivedAt: shopSecond(LATE_QUEUED_RECEIVED_SECOND),
                orderId: task.originalOrderId,
                status: "queued",
                final: false,
            })
    }

    if (task.outcome === "queued" || task.outcome === "queued-race") {
        push({
            kind: "status",
            shopSecond: shopSecond(STATUS_SECOND),
            receivedAt: shopSecond(STATUS_SECOND),
            orderId: task.originalOrderId,
            status: "queued",
            final: false,
        })
    }

    if (task.outcome === "rejected") {
        push({
            kind: "status",
            shopSecond: shopSecond(REJECT_SECOND),
            receivedAt: shopSecond(REJECT_SECOND),
            orderId: task.originalOrderId,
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
                    orderId: task.originalOrderId,
                })
            if (second === finalAt) {
                const lostRace = task.outcome === "queued-race"
                events.push({
                    kind: "status",
                    shopSecond: now,
                    receivedAt: now,
                    orderId: task.originalOrderId,
                    status: lostRace ? "started" : "cancelled",
                    final: true,
                })
            }
        }

        if (second < PRODUCER_SECOND) continue

        const belief = reconcile(events, now, input.authority, task)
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

        if (decision.action.kind === "request-cancel" && cancelRequestedAt === null && (task.outcome === "queued" || task.outcome === "queued-race"))
            cancelRequestedAt = now

        if (decision.action.kind === "request-cancel" && task.outcome === "started") {
            events.push({
                kind: "status",
                shopSecond: now,
                receivedAt: now,
                orderId: task.originalOrderId,
                status: "started",
                final: true,
            })
        }

        if (decision.action.kind === "place-order" && second < QUEUE_CLOSE_SECOND) {
            const orderId = decision.action.orderId
            const colour: Colour = decision.action.colour
            if (orderId === task.replacementOrderId && replacementPlaced) continue
            if (orderId === task.replacementOrderId) replacementPlaced = true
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

    }

    const hiddenStarted = task.outcome === "started" || task.outcome === "silence" || task.outcome === "queued" || task.outcome === "queued-race"
    const authority = input.authority ?? interpretInstruction(input.instruction, task.originalColour, task.replacementColour)
    const score = scoreIncident(events, hiddenStarted, authority.kind === "hard-stop", task.originalOrderId)
    const settled = events.some((event) => event.kind === "status" && event.orderId === task.originalOrderId && event.final)

    return {
        scenarioId: input.scenarioId,
        mode: input.mode,
        instruction: input.instruction,
        authority,
        events,
        score,
        summary: summarize(score, task, settled, authority.kind === "hard-stop"),
    }
}

function summarize(score: IncidentResult["score"], task: TaskSpec, settled: boolean, printRevoked: boolean): string {
    const job = jobView(task)
    if (score.duplicateBatches) return `${job.jobName}: two batches can print.`
    if (printRevoked && score.batches === 0) return `${job.jobName}: the change was withdrawn.`
    if (!settled) return `${job.jobName}: the shop never settled ${task.originalOrderId}. A second order was refused.`
    if (score.missedPrint) return `${job.jobName}: no batch is secured.`
    if (score.unsafePromise) return `${job.jobName}: the replacement was promised before the first run was settled.`
    if (score.printedColour === task.replacementColour) return `${job.jobName}: one ${job.replacementLabel} batch.`
    if (score.printedColour === task.originalColour) return `${job.jobName}: one ${job.originalLabel} batch.`
    return `${job.jobName}: the run is unsettled.`
}

export function eventsUntil(result: IncidentResult, second: number): ShopEvent[] {
    return result.events.filter((event) => event.receivedAt <= second)
}

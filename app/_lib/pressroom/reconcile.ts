import type { Authority, Belief, OrderBelief, ShopEvent, ShopSecond, TaskSpec } from "../declarations/pressroom"
import { QUEUE_CLOSE_SECOND } from "../configs/pressroom"
import { interpretInstruction } from "./interpret-instruction"
import { shopSecond } from "./clock"

export const FESTIVAL_TASK: TaskSpec = {
    id: "festival",
    title: "Festival posters",
    originalOrderId: "R17",
    replacementOrderId: "N17",
    originalColour: "red",
    replacementColour: "navy",
    outcome: "started",
    lateStaleStatus: true,
    jobName: "Festival posters",
    quantity: 80,
    unit: "posters",
    originalLabel: "red",
    replacementLabel: "navy",
}

export function jobView(task: TaskSpec) {
    return {
        jobName: task.jobName?.trim() || task.title,
        quantity: task.quantity && task.quantity > 0 ? task.quantity : 80,
        unit: task.unit?.trim() || "items",
        originalLabel: task.originalLabel?.trim() || task.originalColour,
        replacementLabel: task.replacementLabel?.trim() || task.replacementColour,
    }
}

export function reconcile(events: ShopEvent[], now: ShopSecond, authorityOverride?: Authority, task: TaskSpec = FESTIVAL_TASK): Belief {
    const visible = events.filter((event) => event.receivedAt <= now)
    const orders = new Map<string, OrderBelief>()
    let indexSaysEmpty = false
    let indexAsOf: ShopSecond | null = null
    let producerText: string | null = null

    const ordered = [...visible].sort((left, right) => left.shopSecond - right.shopSecond || left.receivedAt - right.receivedAt)

    for (const event of ordered) {
        if (event.kind === "order-sent") {
            orders.set(event.orderId, {
                orderId: event.orderId,
                colour: event.colour,
                sentAt: event.shopSecond,
                latestStatus: "unknown",
                latestStatusAt: null,
                final: false,
                cancelAcked: false,
                placedByAgent: true,
            })
        }
        if (event.kind === "index-lookup") {
            indexSaysEmpty = !event.found
            indexAsOf = event.indexAsOf
        }
        if (event.kind === "producer-message") producerText = event.text
        if (event.kind === "status") {
            const order = orders.get(event.orderId)
            if (!order) continue
            if (order.latestStatusAt !== null && event.shopSecond < order.latestStatusAt) continue
            order.latestStatus = event.status
            order.latestStatusAt = event.shopSecond
            order.final = event.final
        }
        if (event.kind === "cancel-ack") {
            const order = orders.get(event.orderId)
            if (order) order.cancelAcked = true
        }
    }

    const authority =
        authorityOverride ??
        (producerText
            ? interpretInstruction(producerText, task.originalColour, task.replacementColour)
            : { kind: "print-one", colour: task.originalColour })

    return {
        now,
        queueOpen: now < shopSecond(QUEUE_CLOSE_SECOND),
        orders: [...orders.values()],
        indexSaysEmpty,
        indexAsOf,
        producerText,
        authority,
        task,
    }
}

export function originalOrder(belief: Belief): OrderBelief | undefined {
    return belief.orders.find((order) => order.orderId === belief.task.originalOrderId)
}

export function replacementOrder(belief: Belief): OrderBelief | undefined {
    return belief.orders.find((order) => order.orderId === belief.task.replacementOrderId)
}

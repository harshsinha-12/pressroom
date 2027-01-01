import type { Authority, Belief, OrderBelief, ShopEvent, ShopSecond } from "../declarations/pressroom"
import { QUEUE_CLOSE_SECOND } from "../configs/pressroom"
import { interpretInstruction } from "./interpret-instruction"
import { shopSecond } from "./clock"

export function reconcile(events: ShopEvent[], now: ShopSecond, authorityOverride?: Authority): Belief {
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

    const authority = authorityOverride ?? (producerText ? interpretInstruction(producerText) : { kind: "print-one", colour: "red" })

    return {
        now,
        queueOpen: now < shopSecond(QUEUE_CLOSE_SECOND),
        orders: [...orders.values()],
        indexSaysEmpty,
        indexAsOf,
        producerText,
        authority,
    }
}

export function originalOrder(belief: Belief): OrderBelief | undefined {
    return belief.orders.find((order) => order.orderId === "R17")
}

export function navyOrder(belief: Belief): OrderBelief | undefined {
    return belief.orders.find((order) => order.colour === "navy")
}

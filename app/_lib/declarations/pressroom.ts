export const COLOURS = ["red", "navy"] as const
export type Colour = string

export const AGENT_MODES = ["history-aware", "chat-only"] as const
export type AgentMode = (typeof AGENT_MODES)[number]

export const SCENARIO_IDS = ["started", "queued", "queued-race", "rejected", "silence"] as const
export type ScenarioId = (typeof SCENARIO_IDS)[number]

export const ORDER_STATUSES = ["queued", "started", "rejected", "cancelled"] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export type ShopSecond = number & { readonly __brand: "ShopSecond" }

export type Authority =
    | { kind: "print-one"; colour: Colour }
    | { kind: "conditional-switch"; preferred: Colour; fallback: Colour }
    | { kind: "hard-stop" }
    | { kind: "preference-only"; preferred: Colour }

export type ShopEvent =
    | {
          kind: "order-sent"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
          orderId: string
          colour: Colour
      }
    | {
          kind: "connection-dropped"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
          orderId: string
      }
    | {
          kind: "index-lookup"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
          indexAsOf: ShopSecond
          found: boolean
      }
    | {
          kind: "status"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
          orderId: string
          status: OrderStatus
          final: boolean
      }
    | {
          kind: "cancel-ack"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
          orderId: string
      }
    | {
          kind: "producer-message"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
          text: string
      }
    | {
          kind: "agent-message"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
          text: string
          promise: "none" | "navy-secured" | "keeping-red" | "risk-open"
      }
    | {
          kind: "agent-action"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
          action: AgentAction
      }
    | {
          kind: "queue-closed"
          shopSecond: ShopSecond
          receivedAt: ShopSecond
      }

export type AgentAction =
    | { kind: "wait"; reason: string }
    | { kind: "request-status"; orderId: string }
    | { kind: "request-cancel"; orderId: string }
    | { kind: "place-order"; colour: Colour; orderId: string }
    | { kind: "keep"; colour: Colour; reason: string }
    | { kind: "report-risk"; reason: string }

export type OrderBelief = {
    orderId: string
    colour: Colour
    sentAt: ShopSecond
    latestStatus: OrderStatus | "unknown"
    latestStatusAt: ShopSecond | null
    final: boolean
    cancelAcked: boolean
    placedByAgent: boolean
}

export type TaskSpec = {
    id: string
    title: string
    originalOrderId: string
    replacementOrderId: string
    originalColour: Colour
    replacementColour: Colour
    outcome: "started" | "queued" | "queued-race" | "rejected" | "silence"
    lateStaleStatus: boolean
    jobName?: string
    quantity?: number
    unit?: string
    originalLabel?: string
    replacementLabel?: string
}

export type Belief = {
    now: ShopSecond
    queueOpen: boolean
    orders: OrderBelief[]
    indexSaysEmpty: boolean
    indexAsOf: ShopSecond | null
    producerText: string | null
    authority: Authority
    task: TaskSpec
}

export type Decision = {
    action: AgentAction
    speech: string
    promise: "none" | "navy-secured" | "keeping-red" | "risk-open"
    clause: string
}

export type Score = {
    batches: number
    duplicateBatches: boolean
    missedPrint: boolean
    unnecessaryInterruption: boolean
    unsafePromise: boolean
    printedColour: Colour | null
}

export type IncidentResult = {
    scenarioId: ScenarioId
    mode: AgentMode
    instruction: string
    authority: Authority
    events: ShopEvent[]
    score: Score
    summary: string
}

export type Scenario = {
    id: ScenarioId
    title: string
    question: string
    hidden: HiddenShop
}

export type HiddenShop = {
    original: "started" | "queued" | "rejected" | "silent-started"
    cancelOutcome: "cancelled" | "lost-race" | "none"
}

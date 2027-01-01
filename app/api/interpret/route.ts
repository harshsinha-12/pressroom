import { orchestrateWithModels } from "@/app/_lib/openai/responses"
import { orchestrateLocally } from "@/app/_lib/pressroom/orchestrate"
import type { Colour, TaskSpec } from "@/app/_lib/declarations/pressroom"

const MAX_INSTRUCTION_LENGTH = 500
const OUTCOMES = ["started", "queued", "queued-race", "rejected", "silence"] as const
const MODEL_WINDOW_MS = 60_000
const MODEL_CALLS_PER_VISITOR = 4
const MODEL_CALLS_PER_WINDOW = 20

type ModelBudget = {
    windowStartedAt: number
    globalCalls: number
    visitors: Map<string, number>
}

const modelBudget: ModelBudget = {
    windowStartedAt: Date.now(),
    globalCalls: 0,
    visitors: new Map(),
}

export async function POST(request: Request): Promise<Response> {
    const site = request.headers.get("sec-fetch-site")
    if (site && site !== "same-origin" && site !== "none")
        return Response.json({ message: "Forbidden" }, { status: 403 })

    let body: unknown
    try {
        body = await request.json()
    } catch {
        return Response.json({ message: "Send a JSON body." }, { status: 400 })
    }

    if (!body || typeof body !== "object" || !("text" in body) || typeof body.text !== "string")
        return Response.json({ message: "Send the producer note as text." }, { status: 400 })

    const text = body.text.trim()
    if (!text || text.length > MAX_INSTRUCTION_LENGTH)
        return Response.json({ message: "The producer note must be between 1 and 500 characters." }, { status: 400 })

    const originalColour = readColour(body, "originalColour", "red")
    const replacementColour = readColour(body, "replacementColour", originalColour === "red" ? "navy" : "red")
    const outcome = readOutcome(body)
    const local = orchestrateLocally({ text, originalColour, replacementColour, outcome })
    const key = process.env.OPENAI_API_KEY
    if (!key || !takeModelSlot(request)) return Response.json(local)

    try {
        const modelled = await orchestrateWithModels({ text, originalColour, replacementColour, outcome }, local, key)
        return Response.json(modelled)
    } catch {
        return Response.json(local)
    }
}

function takeModelSlot(request: Request): boolean {
    const now = Date.now()
    if (now - modelBudget.windowStartedAt >= MODEL_WINDOW_MS) {
        modelBudget.windowStartedAt = now
        modelBudget.globalCalls = 0
        modelBudget.visitors.clear()
    }
    if (modelBudget.globalCalls >= MODEL_CALLS_PER_WINDOW) return false
    const visitor = visitorKey(request)
    const used = modelBudget.visitors.get(visitor) ?? 0
    if (used >= MODEL_CALLS_PER_VISITOR) return false
    modelBudget.visitors.set(visitor, used + 1)
    modelBudget.globalCalls += 1
    return true
}

function visitorKey(request: Request): string {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    if (forwarded) return forwarded
    return request.headers.get("x-real-ip")?.trim() || "unknown"
}

function readColour(body: object, key: string, fallback: Colour): Colour {
    if (!(key in body)) return fallback
    const value = (body as Record<string, unknown>)[key]
    if (typeof value !== "string") return fallback
    const label = value.trim().toLowerCase()
    return label.length > 0 && label.length <= 40 ? label : fallback
}

function readOutcome(body: object): TaskSpec["outcome"] {
    if (!("outcome" in body)) return "started"
    const value = (body as Record<string, unknown>).outcome
    return OUTCOMES.find((outcome) => outcome === value) ?? "started"
}

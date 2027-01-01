import { takeModelSlot } from "@/app/_lib/model-budget"
import { newVisitorId, readVisitorId, withVisitorCookie } from "@/app/_lib/visitor"
import { orchestrateWithModels } from "@/app/_lib/openai/responses"
import { orchestrateLocally } from "@/app/_lib/pressroom/orchestrate"
import type { Colour, TaskSpec } from "@/app/_lib/declarations/pressroom"

const MAX_INSTRUCTION_LENGTH = 500
const OUTCOMES = ["started", "queued", "queued-race", "rejected", "silence"] as const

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
    const existingVisitor = readVisitorId(request)
    const visitorId = existingVisitor ?? newVisitorId()
    if (!key || !existingVisitor || !(await takeModelSlot(visitorId)))
        return withVisitorCookie(Response.json(local), visitorId, !existingVisitor)

    try {
        const modelled = await orchestrateWithModels({ text, originalColour, replacementColour, outcome }, local, key)
        return withVisitorCookie(Response.json(modelled), visitorId, false)
    } catch {
        return withVisitorCookie(Response.json(local), visitorId, false)
    }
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

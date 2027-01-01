import { sql } from "@/app/_lib/db"
import { orchestrateWithModels } from "@/app/_lib/openai/responses"
import { orchestrateLocally } from "@/app/_lib/pressroom/orchestrate"
import type { Colour, TaskSpec } from "@/app/_lib/declarations/pressroom"

const MAX_INSTRUCTION_LENGTH = 500
const OUTCOMES = ["started", "queued", "queued-race", "rejected", "silence"] as const
const MODEL_CALLS_PER_WINDOW = 20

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
    if (!key || !(await takeModelSlot())) return Response.json(local)

    try {
        const modelled = await orchestrateWithModels({ text, originalColour, replacementColour, outcome }, local, key)
        return Response.json(modelled)
    } catch {
        return Response.json(local)
    }
}

async function takeModelSlot(): Promise<boolean> {
    try {
        const rows = await sql<{ calls: number }>(
            `update model_budget
             set calls = case when window_started_at < now() - interval '1 minute' then 1 else calls + 1 end,
                 window_started_at = case when window_started_at < now() - interval '1 minute' then now() else window_started_at end
             where id = $1
               and (window_started_at < now() - interval '1 minute' or calls < $2)
             returning calls`,
            [1, MODEL_CALLS_PER_WINDOW],
        )
        return rows.length === 1
    } catch {
        return false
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

import { takeModelSlot } from "@/app/_lib/model-budget"
import { newVisitorId, readVisitorId, withVisitorCookie } from "@/app/_lib/visitor"
import { orchestrateWithModels, readUseCaseWithModel } from "@/app/_lib/openai/responses"
import { deskActions } from "@/app/_lib/pressroom/desk-actions"
import { orchestrateLocally } from "@/app/_lib/pressroom/orchestrate"
import { parseUseCase } from "@/app/_lib/pressroom/parse-use-case"

const MAX_USE_CASE_LENGTH = 1200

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
        return Response.json({ message: "Describe the job as text." }, { status: 400 })

    const text = body.text.trim()
    if (!text || text.length > MAX_USE_CASE_LENGTH)
        return Response.json({ message: "The use case must be between 1 and 1200 characters." }, { status: 400 })

    const localCase = parseUseCase(text)
    const key = process.env.OPENAI_API_KEY
    const existingVisitor = readVisitorId(request)
    const visitorId = existingVisitor ?? newVisitorId()
    let useCase = localCase
    let source: "local" | "model" = "local"

    if (key && existingVisitor && (await takeModelSlot(visitorId))) {
        try {
            const modelled = await readUseCaseWithModel(text, key)
            if (modelled) {
                useCase = modelled
                source = "model"
            }
        } catch {
            useCase = localCase
        }
    }

    const input = {
        text: useCase.note,
        originalColour: useCase.originalLabel,
        replacementColour: useCase.replacementLabel,
        outcome: useCase.outcome,
    }
    const local = orchestrateLocally(input)
    let orchestration = local
    if (key && source === "model" && (await takeModelSlot(visitorId))) {
        try {
            orchestration = await orchestrateWithModels(input, local, key)
        } catch {
            orchestration = local
        }
    }

    return withVisitorCookie(
        Response.json({
            source: orchestration.source === "model" || source === "model" ? "model" : "local",
            useCase,
            authority: orchestration.authority,
            plan: orchestration.plan,
            reports: orchestration.reports,
            reply: chatReply(useCase.summary, orchestration.plan, orchestration.source === "model" || source === "model"),
            actions: deskActions(useCase.outcome, orchestration.authority, useCase.originalLabel, useCase.replacementLabel),
        }),
        visitorId,
        !existingVisitor,
    )
}

function chatReply(summary: string, plan: string, usedModel: boolean): string {
    const who = usedModel ? "Luna read the job. Terra wrote the plan." : "Local rules read the job. No model call was made."
    return `${who} ${summary}`
}

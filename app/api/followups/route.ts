import { takeModelSlot } from "@/app/_lib/model-budget"
import { readFollowUpsWithModel } from "@/app/_lib/openai/responses"
import { localFollowUps } from "@/app/_lib/pressroom/follow-ups"
import { readUseCase } from "@/app/_lib/pressroom/parse-use-case"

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

    if (!body || typeof body !== "object" || !("question" in body) || typeof body.question !== "string")
        return Response.json({ message: "Send the question as text." }, { status: 400 })

    const question = body.question.trim()
    const useCase = "useCase" in body ? readUseCase(body.useCase) : null
    if (!question || question.length > 1200 || !useCase)
        return Response.json({ message: "Send the question and the job that was read." }, { status: 400 })

    const local = localFollowUps(question, useCase)
    const key = process.env.OPENAI_API_KEY
    if (!key || !(await takeModelSlot())) return Response.json({ source: "local", questions: local })

    try {
        const modelled = await readFollowUpsWithModel(question, useCase, key)
        if (modelled) return Response.json({ source: "model", questions: modelled })
    } catch {
        return Response.json({ source: "local", questions: local })
    }
    return Response.json({ source: "local", questions: local })
}

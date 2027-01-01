import { interpretInstruction } from "@/app/_lib/pressroom/interpret-instruction"

const MAX_INSTRUCTION_LENGTH = 500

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

    const local = interpretInstruction(text)
    const key = process.env.OPENAI_API_KEY
    if (!key) return Response.json({ authority: local, source: "local" })

    try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${key}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "gpt-4.1-mini",
                temperature: 0,
                response_format: { type: "json_object" },
                messages: [
                    {
                        role: "system",
                        content:
                            "Classify a print-shop instruction. Return JSON only. kind is one of print-one, conditional-switch, hard-stop, preference-only. A conditional switch allows a colour change only while the first run can still be stopped. A hard stop revokes permission to print. A bare preference does not change authority. colour and preferred are red or navy.",
                    },
                    { role: "user", content: text },
                ],
            }),
        })
        if (!response.ok) return Response.json({ authority: local, source: "local" })
        const payload: unknown = await response.json()
        const authority = readModelAuthority(payload)
        if (!authority) return Response.json({ authority: local, source: "local" })
        return Response.json({ authority, source: "model" })
    } catch {
        return Response.json({ authority: local, source: "local" })
    }
}

function readModelAuthority(payload: unknown) {
    if (!payload || typeof payload !== "object" || !("choices" in payload) || !Array.isArray(payload.choices)) return null
    const first = payload.choices[0]
    if (!first || typeof first !== "object" || !("message" in first) || !first.message || typeof first.message !== "object")
        return null
    if (!("content" in first.message) || typeof first.message.content !== "string") return null
    let parsed: unknown
    try {
        parsed = JSON.parse(first.message.content)
    } catch {
        return null
    }
    if (!parsed || typeof parsed !== "object" || !("kind" in parsed) || typeof parsed.kind !== "string") return null
    if (parsed.kind === "hard-stop") return { kind: "hard-stop" as const }
    if (parsed.kind === "conditional-switch") return { kind: "conditional-switch" as const, preferred: "navy" as const, fallback: "red" as const }
    if (parsed.kind === "preference-only") return { kind: "preference-only" as const, preferred: "navy" as const }
    if (parsed.kind === "print-one") return { kind: "print-one" as const, colour: "red" as const }
    return null
}

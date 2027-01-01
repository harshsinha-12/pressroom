import { MASTER_MODEL, OPENAI_RESPONSES_URL, SPECIALIST_MODEL } from "../configs/models"
import type { Authority, Colour } from "../declarations/pressroom"
import type { AgentReport, OrchestrateInput, Orchestration } from "../pressroom/orchestrate"
import { readFollowUps, type FollowUp } from "../pressroom/follow-ups"
import { readUseCase, type UseCase } from "../pressroom/parse-use-case"

const AUTHORITY_SCHEMA = {
    type: "object",
    additionalProperties: false,
    required: ["kind", "preferred", "fallback", "finding"],
    properties: {
        kind: { type: "string", enum: ["print-one", "conditional-switch", "hard-stop", "preference-only"] },
        preferred: { type: "string" },
        fallback: { type: "string" },
        finding: { type: "string" },
    },
} as const

const USE_CASE_SCHEMA = {
    type: "object",
    additionalProperties: false,
    required: ["jobName", "quantity", "unit", "originalLabel", "replacementLabel", "note", "outcome", "summary"],
    properties: {
        jobName: { type: "string" },
        quantity: { type: "number" },
        unit: { type: "string" },
        originalLabel: { type: "string" },
        replacementLabel: { type: "string" },
        note: { type: "string" },
        outcome: { type: "string", enum: ["started", "queued", "queued-race", "rejected", "silence"] },
        summary: { type: "string" },
    },
} as const

const FOLLOW_UP_SCHEMA = {
    type: "object",
    additionalProperties: false,
    required: ["questions"],
    properties: {
        questions: {
            type: "array",
            minItems: 3,
            maxItems: 4,
            items: {
                type: "object",
                additionalProperties: false,
                required: ["label", "text"],
                properties: {
                    label: { type: "string" },
                    text: { type: "string" },
                },
            },
        },
    },
} as const

const MASTER_SCHEMA = {
    type: "object",
    additionalProperties: false,
    required: ["kind", "preferred", "fallback", "plan"],
    properties: {
        kind: { type: "string", enum: ["print-one", "conditional-switch", "hard-stop", "preference-only"] },
        preferred: { type: "string" },
        fallback: { type: "string" },
        plan: { type: "string" },
    },
} as const

export async function readUseCaseWithModel(text: string, key: string): Promise<UseCase | null> {
    const parsed = await askModel({
        key,
        model: SPECIALIST_MODEL,
        schemaName: "use_case",
        schema: USE_CASE_SCHEMA,
        instructions:
            "Read the user's job. Extract the job name, quantity, unit, first option, replacement option, the producer note, and the shop outcome. outcome is started if the first run is printing, queued if it is waiting, queued-race if a cancel lost the race, rejected if it never entered the queue, and silence if the shop never answered. If the shop outcome is missing, use started. note is the producer instruction. summary is one plain sentence.",
        input: text,
    })
    return readUseCase(parsed)
}

export async function readFollowUpsWithModel(question: string, useCase: UseCase, key: string): Promise<FollowUp[] | null> {
    const parsed = await askModel({
        key,
        model: SPECIALIST_MODEL,
        schemaName: "follow_ups",
        schema: FOLLOW_UP_SCHEMA,
        instructions:
            "Write 3 or 4 follow-up questions a person might ask next about this same job. Each label is a short pill, under 60 characters. Each text is a full, specific use case of 2 to 4 sentences: quantity, first option, replacement, shop facts, and the producer rule. Vary the shop outcome: already printing, still waiting, cancel too late, never accepted, or no answer. Keep the same job unless the question clearly names another.",
        input: JSON.stringify({ question, useCase }),
    })
    return readFollowUps(parsed)
}

export async function orchestrateWithModels(input: OrchestrateInput, local: Orchestration, key: string): Promise<Orchestration> {
    const instruction = await askModel({
        key,
        model: SPECIALIST_MODEL,
        schemaName: "instruction_reading",
        schema: AUTHORITY_SCHEMA,
        instructions:
            "You are the instruction agent. Read the producer note. A conditional switch allows a colour change only while the first run can still be stopped. A hard stop withdraws permission to print. A bare preference does not change authority. preferred is the replacement colour. fallback is the first colour.",
        input: JSON.stringify(input),
    })
    const authority = readAuthority(instruction, input.originalColour, input.replacementColour) ?? local.authority
    const reports: AgentReport[] = [
        {
            agent: "instruction",
            finding: typeof instruction?.finding === "string" ? instruction.finding : local.reports[0].finding,
        },
        ...local.reports.slice(1),
    ]

    const master = await askModel({
        key,
        model: MASTER_MODEL,
        schemaName: "master_plan",
        schema: MASTER_SCHEMA,
        instructions:
            "You are the master agent. You receive specialist reports. Return the authority the desk should use and a short plan. Do not allow a second run. Do not treat an empty index or a cancel acknowledgement as a final shop status. preferred is the replacement colour. fallback is the first colour.",
        input: JSON.stringify({ task: input, specialistAuthority: authority, reports }),
    })
    const masterAuthority = readAuthority(master, input.originalColour, input.replacementColour) ?? authority
    return {
        authority: masterAuthority,
        plan: typeof master?.plan === "string" ? master.plan : local.plan,
        reports,
        source: "model",
        model: MASTER_MODEL,
        specialist: SPECIALIST_MODEL,
    }
}

async function askModel(args: {
    key: string
    model: string
    schemaName: string
    schema: object
    instructions: string
    input: string
}): Promise<Record<string, unknown> | null> {
    const response = await fetch(OPENAI_RESPONSES_URL, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${args.key}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: args.model,
            reasoning: { effort: "low" },
            max_output_tokens: 700,
            instructions: args.instructions,
            input: args.input,
            text: {
                format: {
                    type: "json_schema",
                    name: args.schemaName,
                    strict: true,
                    schema: args.schema,
                },
            },
        }),
    })
    if (!response.ok) return null
    const payload: unknown = await response.json()
    const text = readOutputText(payload)
    if (!text) return null
    try {
        const parsed: unknown = JSON.parse(text)
        if (!parsed || typeof parsed !== "object") return null
        return parsed as Record<string, unknown>
    } catch {
        return null
    }
}

function readOutputText(payload: unknown): string | null {
    if (!payload || typeof payload !== "object") return null
    if ("output_text" in payload && typeof payload.output_text === "string") return payload.output_text
    if (!("output" in payload) || !Array.isArray(payload.output)) return null
    for (const item of payload.output) {
        if (!item || typeof item !== "object" || !("content" in item) || !Array.isArray(item.content)) continue
        for (const part of item.content) {
            if (part && typeof part === "object" && "text" in part && typeof part.text === "string") return part.text
        }
    }
    return null
}

function readAuthority(value: Record<string, unknown> | null, original: Colour, replacement: Colour): Authority | null {
    if (!value || typeof value.kind !== "string") return null
    if (value.kind === "hard-stop") return { kind: "hard-stop" }
    if (value.kind === "conditional-switch") return { kind: "conditional-switch", preferred: replacement, fallback: original }
    if (value.kind === "preference-only") return { kind: "preference-only", preferred: replacement }
    if (value.kind === "print-one") return { kind: "print-one", colour: original }
    return null
}

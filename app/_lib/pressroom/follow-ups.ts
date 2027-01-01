import type { UseCase } from "./parse-use-case"

export type FollowUp = {
    label: string
    text: string
}

export function localFollowUps(question: string, useCase: UseCase): FollowUp[] {
    const { jobName, quantity, unit, originalLabel, replacementLabel } = useCase
    const job = `${quantity} ${originalLabel} ${unit} for ${jobName}`
    return [
        {
            label: `What if ${originalLabel} has already started?`,
            text: `${job}. The connection dropped after the first order. The shop list is empty, but it was updated before the order left. The producer says switch to ${replacementLabel} if you still can. The shop later says ${originalLabel} is already printing. What should we do?`,
        },
        {
            label: `What if ${originalLabel} is still waiting?`,
            text: `${job}. ${originalLabel} was ordered first. The shop says the run is still waiting in the queue. The producer wants ${replacementLabel} only if the first run can still stop. Can we cancel and switch?`,
        },
        {
            label: "What if the shop never answers?",
            text: `${job}. The first order left and the connection dropped. The shop never answers before the queue closes. The producer asks for ${replacementLabel} if we still can. Should we place a second order?`,
        },
        {
            label: "What if the note is only a preference?",
            text: `${job}. The shop says ${originalLabel} is still waiting. The producer only says they would rather have ${replacementLabel}. Does that allow a second run? Earlier question: ${question.slice(0, 180)}`,
        },
    ]
}

export function readFollowUps(value: unknown): FollowUp[] | null {
    if (!value || typeof value !== "object" || !("questions" in value) || !Array.isArray(value.questions)) return null
    const questions = value.questions.flatMap((item) => {
        if (!item || typeof item !== "object") return []
        const label = "label" in item && typeof item.label === "string" ? item.label.trim() : ""
        const text = "text" in item && typeof item.text === "string" ? item.text.trim() : ""
        if (!label || !text || label.length > 80 || text.length > 1200) return []
        return [{ label, text }]
    })
    return questions.length >= 2 ? questions.slice(0, 4) : null
}

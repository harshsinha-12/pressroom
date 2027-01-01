import type { ScenarioId } from "../declarations/pressroom"
import { switchNote } from "./jobs"

export type UseCase = {
    jobName: string
    quantity: number
    unit: string
    originalLabel: string
    replacementLabel: string
    note: string
    outcome: ScenarioId
    summary: string
}

const UNITS = ["posters", "shirts", "menus", "cards", "signs", "flyers", "bags", "mugs", "labels", "brochures"]
const OPTIONS = ["red", "navy", "black", "white", "cream", "kraft", "blue", "green", "gold", "silver"]

export function parseUseCase(text: string): UseCase {
    const normalized = text.trim()
    const lower = normalized.toLowerCase()
    const quantityMatch = lower.match(/\b(\d{1,5})\s+([a-z]+)\b/)
    const unit = UNITS.find((item) => lower.includes(item)) ?? quantityMatch?.[2] ?? "items"
    const quantity = quantityMatch ? Math.max(1, Number(quantityMatch[1])) : unit === "shirts" ? 40 : unit === "menus" ? 120 : 80
    const labels = readLabels(lower)
    const outcome = readOutcome(lower)
    const jobName = readJobName(lower, unit)
    const note = readNote(normalized, labels.original, labels.replacement)
    return {
        jobName,
        quantity,
        unit,
        originalLabel: labels.original,
        replacementLabel: labels.replacement,
        note,
        outcome,
        summary: `${quantity} ${unit}, ${labels.original} first, ${labels.replacement} if the first run can still stop.`,
    }
}

export function readUseCase(value: unknown): UseCase | null {
    if (!value || typeof value !== "object") return null
    const record = value as Record<string, unknown>
    const jobName = readText(record.jobName, 60)
    const unit = readText(record.unit, 24)
    const originalLabel = readText(record.originalLabel, 40)
    const replacementLabel = readText(record.replacementLabel, 40)
    const note = readText(record.note, 500)
    const summary = readText(record.summary, 180)
    const quantity = typeof record.quantity === "number" && Number.isFinite(record.quantity) ? Math.round(record.quantity) : NaN
    const outcome = readOutcomeValue(record.outcome)
    if (!jobName || !unit || !originalLabel || !replacementLabel || !note || !summary || !outcome) return null
    if (quantity < 1 || quantity > 10000) return null
    return { jobName, quantity, unit, originalLabel, replacementLabel, note, outcome, summary }
}

function readLabels(lower: string): { original: string; replacement: string } {
    const found = OPTIONS.filter((option) => new RegExp(`\\b${option}\\b`).test(lower))
    const switched = usableLabel(lower.match(/\b(?:switch|change|move)\s+to\s+([a-z]+)/)?.[1])
    const wanted = usableLabel(lower.match(/\b(?:want|wants|wanted|prefer|instead)\s+([a-z]+)/)?.[1])
    const namedFirst = [...lower.matchAll(/\b(?:ordered|order|first|in)\s+([a-z]+)/g)].map((match) => usableLabel(match[1])).find(Boolean)
    const original = namedFirst ?? found[0] ?? "red"
    const replacement = switched ?? wanted ?? found.find((item) => item !== original) ?? (original === "red" ? "navy" : "white")
    return { original, replacement }
}

function usableLabel(value: string | undefined): string | undefined {
    if (!value || UNITS.includes(value) || ["order", "first", "run", "shop", "queue", "the", "a", "an"].includes(value)) return undefined
    return value
}

function readOutcome(lower: string): ScenarioId {
    if (/\b(silent|silence|no answer|never answered|nothing came back|stayed quiet|no reply)\b/.test(lower)) return "silence"
    if (/\b(rejected|never accepted|not accepted|never entered)\b/.test(lower)) return "rejected"
    if (/\b(too late|lost the race|cancel came late|started after)\b/.test(lower)) return "queued-race"
    if (/\b(waiting|queued|still in (the )?queue|can still (be )?stopp?ed|can still cancel)\b/.test(lower)) return "queued"
    if (/\b(printing|started|on the press|already running|already printing)\b/.test(lower)) return "started"
    return "started"
}

function readJobName(lower: string, unit: string): string {
    if (/\bshirt/.test(lower)) return "Team shirts"
    if (/\bmenu/.test(lower)) return "Dinner menus"
    if (/\bposter/.test(lower) || /\bfestival\b/.test(lower)) return "Festival posters"
    return unit[0].toUpperCase() + unit.slice(1)
}

function readNote(text: string, original: string, replacement: string): string {
    if (/\b(switch|if you still can|hard stop|stop even|rather|prefer)\b/i.test(text)) return text.slice(0, 500)
    return switchNote(original, replacement)
}

function readText(value: unknown, max: number): string | null {
    if (typeof value !== "string") return null
    const text = value.trim()
    return text && text.length <= max ? text : null
}

function readOutcomeValue(value: unknown): ScenarioId | null {
    return value === "started" || value === "queued" || value === "queued-race" || value === "rejected" || value === "silence" ? value : null
}

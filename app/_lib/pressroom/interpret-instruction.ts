import type { Authority } from "../declarations/pressroom"

export function interpretInstruction(text: string): Authority {
    const normalized = text.trim().toLowerCase()
    if (!normalized) return { kind: "print-one", colour: "red" }

    const hardStop =
        /\b(stop|cancel|do not print|don't print|miss the deadline|even if we miss)\b/.test(normalized) &&
        !/\bif you still can\b/.test(normalized) &&
        !/\bif red has started\b/.test(normalized)

    if (hardStop) return { kind: "hard-stop" }

    const conditional =
        /\bif you still can\b/.test(normalized) ||
        /\bif red has started\b/.test(normalized) ||
        /\bonly afford one\b/.test(normalized) ||
        (/\bswitch\b/.test(normalized) && /\bnavy\b/.test(normalized) && /\bif\b/.test(normalized))

    if (conditional) return { kind: "conditional-switch", preferred: "navy", fallback: "red" }

    if (/\bnavy\b/.test(normalized) && /\b(rather|prefer|instead|want)\b/.test(normalized))
        return { kind: "preference-only", preferred: "navy" }

    if (/\bkeep (the )?red\b/.test(normalized)) return { kind: "print-one", colour: "red" }

    return { kind: "print-one", colour: "red" }
}

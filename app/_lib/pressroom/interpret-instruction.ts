import type { Authority, Colour } from "../declarations/pressroom"

export function interpretInstruction(text: string, original: Colour = "red", replacement: Colour = "navy"): Authority {
    const normalized = text.trim().toLowerCase()
    if (!normalized) return { kind: "print-one", colour: original }

    const hardStop =
        /\b(stop|cancel|do not print|don't print|miss the deadline|even if we miss|no second)\b/.test(normalized) &&
        !/\bif you still can\b/.test(normalized) &&
        !/\bif .{0,12} has started\b/.test(normalized) &&
        !/\bif possible\b/.test(normalized)

    if (hardStop) return { kind: "hard-stop" }

    const namesReplacement = new RegExp(`\\b${escapeRegExp(replacement)}\\b`).test(normalized)
    const conditional =
        /\bif you still can\b/.test(normalized) ||
        /\bif possible\b/.test(normalized) ||
        /\bif .{0,16} has started\b/.test(normalized) ||
        /\bonly afford one\b/.test(normalized) ||
        /\bone run\b/.test(normalized) ||
        (/\b(switch|change|move)\b/.test(normalized) && namesReplacement && /\bif\b/.test(normalized))

    if (conditional) return { kind: "conditional-switch", preferred: replacement, fallback: original }

    if (namesReplacement && /\b(rather|prefer|instead|want)\b/.test(normalized))
        return { kind: "preference-only", preferred: replacement }

    if (new RegExp(`\\bkeep (the )?${escapeRegExp(original)}\\b`).test(normalized)) return { kind: "print-one", colour: original }

    return { kind: "print-one", colour: original }
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

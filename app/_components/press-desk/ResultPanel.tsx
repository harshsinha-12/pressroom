import { AlertTriangleIcon, CheckIcon, ClockIcon, MinusIcon } from "lucide-react"
import type { Authority, Score } from "@/app/_lib/declarations/pressroom"
import { ORDER_SENT_SECOND, QUEUE_CLOSE_SECOND } from "@/app/_lib/configs/pressroom"
import { plainResult, yesNo } from "@/app/_components/press-desk/desk-copy"

type Tone = "pending" | "safe" | "bad" | "open"

const TONES: Record<Tone, { icon: typeof CheckIcon; badge: string }> = {
    pending: { icon: ClockIcon, badge: "bg-secondary text-muted-foreground" },
    safe: { icon: CheckIcon, badge: "bg-safe text-white" },
    bad: { icon: AlertTriangleIcon, badge: "bg-destructive text-white" },
    open: { icon: MinusIcon, badge: "bg-secondary text-foreground" },
}

function toneOf(score: Score): Tone {
    if (score.duplicateBatches) return "bad"
    return score.batches === 1 ? "safe" : "open"
}

export default function ResultPanel({
    score,
    authority,
    original,
    printed,
    quantity,
    unit,
    second,
    announce = false,
}: {
    score: Score
    authority: Authority["kind"]
    original: string
    printed: string | null
    quantity: number
    unit: string
    second: number
    announce?: boolean
}) {
    const closed = second >= QUEUE_CLOSE_SECOND
    const left = QUEUE_CLOSE_SECOND - second
    const tone = closed ? toneOf(score) : "pending"
    const { icon: Icon, badge } = TONES[tone]
    const rows = [
        { label: "Batches", value: String(score.batches), bad: score.batches > 1 },
        { label: unit[0].toUpperCase() + unit.slice(1), value: String(score.batches * quantity), bad: score.batches > 1 },
        { label: "Duplicate order", value: yesNo(score.duplicateBatches), bad: score.duplicateBatches },
    ]

    return (
        <div className="flex flex-col gap-5">
            <div className="min-h-36" aria-live={announce ? "polite" : "off"}>
                <div key={tone} className="swap-in flex flex-col items-start">
                <span className={`pop-in grid size-8 place-items-center rounded-full ${badge}`}>
                    <Icon className="size-4" aria-hidden="true" />
                </span>
                <p className={`mt-3 text-xl leading-6 font-semibold tracking-tight text-balance ${tone === "safe" ? "text-safe" : tone === "bad" ? "text-destructive" : ""}`}>
                    {closed ? plainResult(score, authority, original, printed) : "Not settled yet."}
                </p>
                <p className="mt-2 text-sm leading-5 text-muted-foreground">
                    {closed
                        ? score.batches === 1
                            ? "One batch is safe."
                            : score.batches > 1
                              ? "Two batches is a mistake."
                              : "No batch was printed."
                        : "The result appears when the queue closes at 09:03:00."}
                </p>
                </div>
            </div>
            <div>
                <div className="h-1 overflow-hidden rounded-full bg-secondary">
                    <div
                        className={`h-full origin-left rounded-full transition-colors duration-300 ${tone === "safe" ? "bg-safe" : tone === "bad" ? "bg-destructive" : "bg-primary"}`}
                        style={{ width: `${((second - ORDER_SENT_SECOND) / (QUEUE_CLOSE_SECOND - ORDER_SENT_SECOND)) * 100}%` }}
                    />
                </div>
                <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                    {closed ? "Queue closed" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} until the queue closes`}
                </p>
            </div>
            <dl className="divide-y border-y text-sm">
                {rows.map((row, index) => (
                    <div key={row.label} className="flex h-10 items-center justify-between gap-3">
                        <dt className="text-muted-foreground">{row.label}</dt>
                        {closed ? (
                            <dd
                                className={`swap-in font-medium tabular-nums ${row.bad ? "text-destructive" : ""}`}
                                style={{ animationDelay: `${120 + index * 70}ms` }}
                            >
                                {row.value}
                            </dd>
                        ) : (
                            <dd className="text-muted-foreground/80">At close</dd>
                        )}
                    </div>
                ))}
            </dl>
        </div>
    )
}

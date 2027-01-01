import type { Colour, ShopEvent } from "@/app/_lib/declarations/pressroom"
import { capitalize } from "@/app/_components/press-desk/desk-copy"

export type RunState = "none" | "sent" | "queued" | "started" | "cancelled" | "rejected"

const RUN_COPY: Record<RunState, { label: string; note: string; dot: string; live: boolean }> = {
    none: { label: "Not ordered", note: "No order sent", dot: "bg-input text-input", live: false },
    sent: { label: "Ordered", note: "No answer from the shop", dot: "bg-wait text-wait", live: true },
    queued: { label: "Waiting", note: "In the shop queue", dot: "bg-wait text-wait", live: true },
    started: { label: "On the press", note: "The run has started", dot: "bg-safe text-safe", live: false },
    cancelled: { label: "Cancelled", note: "Confirmed by the shop", dot: "bg-muted-foreground text-muted-foreground", live: false },
    rejected: { label: "Rejected", note: "Never entered the queue", dot: "bg-muted-foreground text-muted-foreground", live: false },
}

export function runState(events: ShopEvent[], colour: Colour): RunState {
    const orders = events.filter((event) => event.kind === "order-sent").filter((event) => event.colour === colour)
    const order = orders[orders.length - 1]
    if (!order) return "none"
    const statuses = events.filter((event) => event.kind === "status").filter((event) => event.orderId === order.orderId)
    if (statuses.length === 0) return "sent"
    return statuses.reduce((current, event) => (event.shopSecond >= current.shopSecond ? event : current)).status
}

export function RunCard({ colour, state, label, quantity, unit }: { colour: Colour; state: RunState; label: string; quantity: number; unit: string }) {
    const copy = RUN_COPY[state]
    const note = state === "started" ? `${quantity} ${unit}` : copy.note
    return (
        <div
            className={`flex min-w-0 flex-col gap-4 rounded-xl border p-3 transition-colors duration-300 sm:flex-row sm:items-center sm:p-4 ${state === "none" ? "border-dashed bg-background" : "bg-surface"}`}
        >
            <Poster colour={colour} state={state} label={label} className="w-16 shrink-0 sm:w-20" />
            <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{capitalize(label)}</p>
                <div key={state} className="swap-in">
                    <p className="mt-1 flex items-center gap-2 text-base font-semibold tracking-tight">
                        <span className={`size-2 shrink-0 rounded-full ${copy.dot} ${copy.live ? "pulse-dot" : ""}`} />
                        {copy.label}
                    </p>
                    <p className="mt-0.5 min-h-8 text-xs leading-4 text-muted-foreground">{note}</p>
                </div>
            </div>
        </div>
    )
}

export function Poster({ colour, state, label = colour, className = "" }: { colour: Colour; state: RunState; label?: string; className?: string }) {
    const printed = state === "started"
    const voided = state === "cancelled" || state === "rejected"
    return (
        <div className={`relative aspect-[3/4] ${className}`} aria-hidden="true">
            {printed ? (
                <>
                    <span className="pop-in absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[3px] border bg-background" />
                    <span className="pop-in absolute inset-0 translate-x-[3px] translate-y-[3px] rounded-[3px] border bg-background" />
                </>
            ) : null}
            <div className="absolute inset-0 overflow-hidden rounded-[3px] bg-background shadow-[0_0_0_1px_var(--border),0_2px_6px_rgb(16_19_28/8%)]">
                <PosterArt colour={colour} label={label} className={`absolute inset-0 transition-opacity duration-500 ${state === "none" ? "opacity-[0.07]" : voided ? "opacity-15 grayscale" : "opacity-20"}`} />
                {printed ? (
                    <>
                        <PosterArt colour={colour} label={label} className="ink-on absolute inset-0" />
                        <span className="roller absolute inset-x-0 h-1 bg-foreground/50" />
                    </>
                ) : null}
                {voided ? <span className="absolute top-1/2 left-[-15%] h-px w-[130%] -rotate-[53deg] bg-muted-foreground" /> : null}
            </div>
        </div>
    )
}

function inkFor(label: string): string {
    const name = label.trim().toLowerCase()
    if (name === "red" || name === "black") return name === "black" ? "#1c1c1c" : "var(--ink-red)"
    if (name === "navy" || name === "white") return name === "white" ? "#d9dde6" : "var(--ink-navy)"
    if (name === "cream") return "#e7d7b8"
    if (name === "kraft") return "#b08968"
    let hash = 0
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 360
    return `hsl(${hash} 42% 38%)`
}

function PosterArt({ colour, label, className }: { colour: Colour; label: string; className: string }) {
    const ink = inkFor(label)
    return (
        <svg viewBox="0 0 120 160" className={`size-full ${className}`}>
            <rect width="120" height="160" fill={ink} />
            <g fill="none" stroke={label.trim().toLowerCase() === "white" || label.trim().toLowerCase() === "cream" ? "#1c1c1c" : "#fff"} strokeWidth="1.5">
                <circle cx="78" cy="62" r="20" fill={label.trim().toLowerCase() === "white" || label.trim().toLowerCase() === "cream" ? "#1c1c1c" : "#fff"} stroke="none" />
                <ellipse cx="78" cy="62" rx="38" ry="13" transform="rotate(-24 78 62)" />
                <ellipse cx="78" cy="62" rx="58" ry="22" transform="rotate(-24 78 62)" opacity=".7" />
                <ellipse cx="78" cy="62" rx="80" ry="33" transform="rotate(-24 78 62)" opacity=".45" />
            </g>
            <circle cx="42" cy="74" r="5" fill={label.trim().toLowerCase() === "white" || label.trim().toLowerCase() === "cream" ? "#1c1c1c" : "#fff"} />
            <text x="10" y="134" fill={label.trim().toLowerCase() === "white" || label.trim().toLowerCase() === "cream" ? "#1c1c1c" : "#fff"} fontSize="19" fontWeight="700" letterSpacing="-0.8" fontFamily="var(--font-sans)">
                {label.slice(0, 10)}
            </text>
            <rect x="10" y="142" width="46" height="2.5" fill={label.trim().toLowerCase() === "white" || label.trim().toLowerCase() === "cream" ? "#1c1c1c" : "#fff"} opacity=".75" />
            <rect x="10" y="148" width="30" height="2.5" fill={label.trim().toLowerCase() === "white" || label.trim().toLowerCase() === "cream" ? "#1c1c1c" : "#fff"} opacity=".75" />
        </svg>
    )
}

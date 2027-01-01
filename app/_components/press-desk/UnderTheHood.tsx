"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

const STEPS = [
    { name: "Note", ai: false, detail: "The producer note is the only text sent out." },
    { name: "Luna", ai: true, detail: "AI call. Luna reads the note and says whether the change is allowed." },
    { name: "Local checks", ai: false, detail: "No AI. The app checks the shop messages, the rule, and the risk of a second run." },
    { name: "Terra", ai: true, detail: "AI call. Terra reads those checks and writes the master plan." },
    { name: "Desk decision", ai: false, detail: "No AI. The careful agent uses shop time and that plan while the clock runs." },
]

export default function UnderTheHood({
    busy,
    source,
    plan,
    trace,
    onReadNote,
}: {
    busy: boolean
    source: "idle" | "model" | "local" | "error"
    plan: string
    trace: string[]
    onReadNote: () => void
}) {
    const [tick, setTick] = useState(0)

    useEffect(() => {
        if (!busy) return
        const timer = window.setInterval(() => setTick((current) => current + 1), 700)
        return () => window.clearInterval(timer)
    }, [busy])

    const live = busy ? (tick % 3) + 1 : 0
    const status = busy
        ? live === 1
            ? "Calling Luna to read the note."
            : live === 2
              ? "Running the local checks."
              : "Calling Terra to write the plan."
        : source === "model"
          ? "Luna read the note. Terra wrote the plan."
          : source === "local"
            ? "No AI call. The key was missing, the limit was reached, or a model call failed. Local rules read the note."
            : source === "error"
              ? "The note could not be read."
              : "No AI call yet. Play uses local rules only."

    return (
        <section aria-labelledby="hood-heading" className="border-t bg-background p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 id="hood-heading" className="text-sm font-semibold">
                        Under the hood
                    </h2>
                    <p className="mt-1 max-w-2xl text-sm leading-5 text-muted-foreground">
                        AI is called only when you press Read the note. The clock, the shop messages, and the keep-or-switch decision do not call a model.
                    </p>
                </div>
                <Button
                    type="button"
                    data-sound="play"
                    onClick={() => {
                        setTick(0)
                        onReadNote()
                    }}
                    disabled={busy}
                >
                    {busy ? "Calling Luna and Terra" : "Read the note"}
                </Button>
            </div>
            <p className="mt-3 text-sm font-medium" aria-live="polite">
                {status}
            </p>
            <ol className="mt-4 grid gap-2 md:grid-cols-5">
                {STEPS.map((step, index) => {
                    const active = busy && live === index
                    const done = source === "model" && !busy
                    return (
                        <li
                            key={step.name}
                            className={`rounded-xl border p-3 transition-colors duration-200 ${active ? "step-live border-primary bg-accent" : step.ai ? "border-primary/30 bg-accent" : "bg-surface"} ${done && step.ai ? "border-primary/50" : ""}`}
                        >
                            <p className="text-xs font-medium text-muted-foreground">Step {index + 1}</p>
                            <p className="mt-1 text-sm font-semibold">{step.name}</p>
                            <p className="mt-1 text-xs leading-4 text-muted-foreground">{step.detail}</p>
                            <p className={`mt-2 text-xs font-medium ${step.ai ? "text-primary" : "text-muted-foreground"}`}>{step.ai ? "AI call" : "Local"}</p>
                        </li>
                    )
                })}
            </ol>
            {plan ? <p className="swap-in mt-4 rounded-lg bg-accent px-3 py-2.5 text-sm leading-5">{plan}</p> : null}
            {trace.length > 0 ? (
                <ol className="mt-3 flex flex-col gap-1.5 text-sm leading-5 text-muted-foreground">
                    {trace.map((line, index) => (
                        <li key={line} className="swap-in" style={{ animationDelay: `${index * 60}ms` }}>
                            {line}
                        </li>
                    ))}
                </ol>
            ) : null}
        </section>
    )
}

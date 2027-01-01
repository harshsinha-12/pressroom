"use client"

import { Button } from "@/components/ui/button"

export const TOUR_STEPS = [
    {
        title: "Choose what happened",
        body: "Pick one shop result, such as the press already running or the shop staying silent.",
    },
    {
        title: "Press Play",
        body: "The clock moves from 09:01 to 09:03. Watch the poster cards change.",
    },
    {
        title: "Read the result",
        body: "One batch is the safe result. Two batches means a second order was placed too soon.",
    },
    {
        title: "Open the details if you want",
        body: "Show details reveals the shop messages, the producer note, and the two agents.",
    },
] as const

export default function DeskTour({
    step,
    onBack,
    onNext,
    onSkip,
}: {
    step: number
    onBack: () => void
    onNext: () => void
    onSkip: () => void
}) {
    const current = TOUR_STEPS[step]
    if (!current) return null
    const last = step === TOUR_STEPS.length - 1

    return (
        <div className="tour-in fixed inset-x-4 bottom-4 z-40 mx-auto max-w-lg rounded-2xl border border-[#111318]/10 bg-white p-5 shadow-[0_20px_50px_rgb(17_19_24_/_12%)] md:inset-x-auto md:right-6">
            <p className="text-xs font-medium text-[#1d4ed8]">
                Tour {step + 1} of {TOUR_STEPS.length}
            </p>
            <h2 className="mt-1 text-lg font-medium">{current.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{current.body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={onSkip}>
                    Skip tour
                </Button>
                {step > 0 ? (
                    <Button type="button" variant="outline" onClick={onBack}>
                        Back
                    </Button>
                ) : null}
                <Button type="button" onClick={onNext}>
                    {last ? "Finish" : "Next"}
                </Button>
            </div>
        </div>
    )
}

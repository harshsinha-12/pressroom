"use client"

import { useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"

export const TOUR_STEPS = [
    {
        title: "Choose what happened",
        body: "Pick one shop result below, such as the press already running or the shop staying silent.",
    },
    {
        title: "Press Play",
        body: "The clock moves from 09:01 to 09:03. Watch the poster cards change as shop messages arrive.",
    },
    {
        title: "Read the result",
        body: "It settles at 09:03. One batch is safe. Two batches means a second order was placed too soon.",
    },
    {
        title: "Open the details if you want",
        body: "Show details reveals the shop messages, the producer note, and the two agents.",
    },
    {
        title: "See where AI is called",
        body: "Under the hood shows the path. Luna and Terra run only after Read the note. The clock and the shop decision stay local.",
    },
] as const

type TourProps = {
    step: number
    onBack: () => void
    onNext: () => void
    onSkip: () => void
}

/** Renders in the page flow, directly above the controls it describes, so it can never cover them. */
export default function DeskTour({ step, onBack, onNext, onSkip }: TourProps) {
    const ref = useRef<HTMLElement>(null)
    const current = TOUR_STEPS[step]

    useEffect(() => {
        const node = ref.current
        if (!node) return
        node.focus({ preventScroll: true })
        node.scrollIntoView({ block: window.innerWidth < 1024 ? "start" : "nearest" })
    }, [])

    if (!current) return null
    const last = step === TOUR_STEPS.length - 1

    return (
        <section
            ref={ref}
            tabIndex={-1}
            aria-label={`Tour step ${step + 1} of ${TOUR_STEPS.length}: ${current.title}`}
            onKeyDown={(event) => {
                if (event.key === "Escape") onSkip()
            }}
            className="rise-in relative mb-5 scroll-mt-18 rounded-xl bg-primary p-4 text-primary-foreground outline-none after:absolute after:-bottom-1.5 after:left-6 after:size-3 after:rotate-45 after:rounded-[2px] after:bg-primary"
        >
            <div className="flex gap-1" aria-hidden="true">
                {TOUR_STEPS.map((item, index) => (
                    <span key={item.title} className={`h-1 flex-1 rounded-full ${index <= step ? "bg-white" : "bg-white/30"}`} />
                ))}
            </div>
            <h2 className="mt-3 font-semibold tracking-tight">{current.title}</h2>
            <p className="mt-1 max-w-prose text-sm leading-5 text-white/90">{current.body}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Button type="button" className="bg-white text-primary hover:bg-white/90" onClick={onNext}>
                    {last ? "Finish" : "Next"}
                </Button>
                {step > 0 ? (
                    <Button type="button" variant="ghost" className="text-white hover:bg-white/15 hover:text-white" onClick={onBack}>
                        Back
                    </Button>
                ) : null}
                <Button type="button" variant="ghost" className="text-white hover:bg-white/15 hover:text-white" onClick={onSkip}>
                    Skip tour
                </Button>
            </div>
        </section>
    )
}

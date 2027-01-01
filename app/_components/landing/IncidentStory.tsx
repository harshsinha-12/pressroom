"use client"

import { CheckIcon, XIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { RunCard } from "@/app/_components/press-desk/RunCard"

const STEPS = [
    {
        time: "09:01:00",
        title: "The order leaves.",
        body: "R17 goes to the print shop: 80 posters in red.",
        record: "R17 sent, 80 red",
        known: "The order was sent. No reply yet.",
    },
    {
        time: "09:01:01",
        title: "The line drops.",
        body: "The connection fails before the shop can answer.",
        record: "Connection dropped",
        known: "Sent is certain. Accepted is not.",
    },
    {
        time: "09:01:16",
        title: "The shop list is empty.",
        body: "It looks like R17 failed. But the list was last updated at 09:00:50, ten seconds before the order left.",
        record: "List empty, as of 09:00:50",
        known: "The list is older than the order, so it proves nothing.",
    },
    {
        time: "09:01:18",
        title: "The producer changes their mind.",
        body: "They want navy now, but only if red has not started. There is money for one run.",
        record: "Note: navy, if you still can",
        known: "Navy is allowed only while red can be stopped.",
    },
    {
        time: "09:01:40",
        title: "The shop answers.",
        body: "Red is on the press. Pressroom keeps it and never places navy. At 09:03 the queue closes on one batch.",
        record: "R17 started, final",
        known: "One batch of red. Nothing ordered twice.",
    },
]

export default function IncidentStory() {
    const [active, setActive] = useState(0)
    const listRef = useRef<HTMLOListElement>(null)

    useEffect(() => {
        const list = listRef.current
        if (!list) return
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) if (entry.isIntersecting) setActive(Number(entry.target.getAttribute("data-index")))
            },
            { rootMargin: "-45% 0px -50% 0px" }
        )
        for (const item of list.children) observer.observe(item)
        return () => observer.disconnect()
    }, [])

    return (
        <div className="grid gap-x-16 lg:grid-cols-2">
            <ol ref={listRef}>
                {STEPS.map((step, index) => (
                    <li key={step.time} data-index={index} className="flex flex-col justify-center border-t py-8 first:border-t-0 lg:min-h-[52vh] lg:border-t-0 lg:py-0">
                        <div className={`transition-opacity duration-500 ${index === active ? "" : "lg:opacity-40"}`}>
                            <p className="font-mono text-sm text-primary tabular-nums">{step.time}</p>
                            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">{step.title}</h3>
                            <p className="mt-2 max-w-md text-base leading-7 text-muted-foreground">{step.body}</p>
                            <p className="mt-4 w-fit rounded-lg bg-surface px-3 py-2 text-sm leading-5 lg:hidden">{step.known}</p>
                        </div>
                    </li>
                ))}
            </ol>
            <div className="max-lg:hidden" aria-hidden="true">
                <div className="sticky top-14 flex h-[calc(100vh-3.5rem)] max-h-[52rem] items-center">
                    <RecordPanel active={active} />
                </div>
            </div>
        </div>
    )
}

function RecordPanel({ active }: { active: number }) {
    const answered = active === STEPS.length - 1
    return (
        <div className="window-shadow w-full rounded-2xl border bg-background">
            <div className="flex items-center gap-4 border-b px-6 py-5 text-sm font-medium">
                <span>Desk</span>
                <ShopLine active={active} />
                <span>Shop</span>
            </div>
            <ol className="h-[13.75rem] px-3 py-2.5 text-sm">
                {STEPS.slice(0, active + 1).map((step, index) => (
                    <li
                        key={step.time}
                        className={`swap-in grid h-10 grid-cols-[5rem_1fr] items-center rounded-lg px-3 transition-colors duration-300 ${index === active ? "bg-accent" : ""}`}
                    >
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">{step.time}</span>
                        <span>{step.record}</span>
                    </li>
                ))}
            </ol>
            <div className="grid grid-cols-2 gap-3 border-t p-4">
                <RunCard colour="red" state={answered ? "started" : "sent"} label="red" quantity={80} unit="posters" />
                <RunCard colour="navy" state="none" label="navy" quantity={80} unit="posters" />
            </div>
            <div className="border-t px-6 py-4 text-sm">
                <p className="text-xs text-muted-foreground">What the desk knows</p>
                <p key={active} className="swap-in mt-1 font-medium">
                    {STEPS[active].known}
                </p>
            </div>
        </div>
    )
}

function ShopLine({ active }: { active: number }) {
    const answered = active === STEPS.length - 1
    const sending = active === 0
    return (
        <span className="relative h-4 flex-1">
            <span
                className={`absolute inset-x-0 top-1/2 -mt-px border-t-2 transition-colors duration-300 ${answered ? "border-safe" : sending ? "border-primary/30" : "border-dashed border-input"}`}
            />
            {sending ? (
                <span className="send-dot absolute top-1/2 -mt-1 size-2 rounded-full bg-primary" />
            ) : (
                <span
                    key={String(answered)}
                    className={`pop-in absolute top-1/2 left-1/2 -mt-2.5 -ml-2.5 grid size-5 place-items-center rounded-full text-white ring-4 ring-background ${answered ? "bg-safe" : "bg-destructive"}`}
                >
                    {answered ? <CheckIcon className="size-3" /> : <XIcon className="size-3" />}
                </span>
            )}
        </span>
    )
}

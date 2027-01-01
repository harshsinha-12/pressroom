"use client"

import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import { useState } from "react"
import { buttonVariants } from "@/components/ui/button"
import type { ScenarioId } from "@/app/_lib/declarations/pressroom"
import { formatClock } from "@/app/_lib/pressroom/clock"
import { LANDING_CASES, officialRun } from "@/app/_components/landing/runs"
import { plainResult, plainStatus } from "@/app/_components/press-desk/desk-copy"

export default function GettingStarted() {
    const [scenarioId, setScenarioId] = useState<ScenarioId>("queued")
    const run = officialRun(scenarioId)
    const statuses = run.events.filter((event) => event.kind === "status")

    return (
        <div className="overflow-clip rounded-2xl border bg-background">
            <ol className="grid divide-y lg:grid-cols-3 lg:divide-x lg:divide-y-0">
                <Step number={1} title="Choose the shop result" body="Pick one of five outcomes.">
                    <div className="-mx-2 flex flex-col">
                        {LANDING_CASES.map((item) => {
                            const selected = item.id === scenarioId
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    data-sound="select"
                                    aria-pressed={selected}
                                    onClick={() => setScenarioId(item.id)}
                                    className={`flex min-h-10 items-center gap-3 rounded-lg px-2 text-left text-sm transition-colors duration-150 ${selected ? "bg-accent font-medium text-accent-foreground" : "hover:bg-secondary"}`}
                                >
                                    <span
                                        className={`size-4 shrink-0 rounded-full bg-background transition-[border-width,border-color] duration-200 ${selected ? "border-5 border-primary" : "border border-input"}`}
                                    />
                                    {item.title}
                                </button>
                            )
                        })}
                    </div>
                </Step>
                <Step number={2} title="Play the two minutes" body="Shop messages arrive as the clock moves from 09:01 to 09:03.">
                    <div key={scenarioId} className="flex min-h-22 flex-col gap-3 text-sm">
                        {statuses.length === 0 ? <p className="swap-in text-muted-foreground">The shop sends nothing before the queue closes.</p> : null}
                        {statuses.map((event, index) => (
                            <p key={`${event.orderId}-${event.receivedAt}`} className="swap-in grid grid-cols-[4.5rem_1fr] gap-3" style={{ animationDelay: `${index * 80}ms` }}>
                                <span className="font-mono text-xs leading-5 text-muted-foreground tabular-nums">{formatClock(event.receivedAt)}</span>
                                <span>
                                    {event.orderId}: {plainStatus(event.status).toLowerCase()}
                                    {event.shopSecond < event.receivedAt ? `, but dated ${formatClock(event.shopSecond)}` : ""}
                                </span>
                            </p>
                        ))}
                    </div>
                </Step>
                <Step number={3} title="Read the decision" body="It settles when the queue closes at 09:03.">
                    <p key={scenarioId} className="swap-in min-h-14 text-xl leading-7 font-semibold tracking-tight text-balance">
                        {plainResult(run.score, run.authority.kind, "red")}
                    </p>
                </Step>
            </ol>
            <div className="flex flex-col items-start justify-between gap-4 border-t bg-surface p-5 sm:flex-row sm:items-center sm:px-7">
                <p className="text-sm leading-5 text-muted-foreground">The guided tour walks through the same three steps on the desk.</p>
                <Link href={`/desk?case=${scenarioId}&tour=1`} className={`group ${buttonVariants({ size: "xl" })} max-sm:w-full`}>
                    Start with this case
                    <ArrowRightIcon className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
            </div>
        </div>
    )
}

function Step({ number, title, body, children }: { number: number; title: string; body: string; children: React.ReactNode }) {
    return (
        <li className="flex min-w-0 flex-col p-5 sm:p-7">
            <span className="grid size-7 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground tabular-nums">{number}</span>
            <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
            <p className="mt-1 mb-5 text-sm lg:min-h-10 leading-5 text-muted-foreground">{body}</p>
            {children}
        </li>
    )
}

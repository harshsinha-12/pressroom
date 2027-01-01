"use client"

import { useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
    BATCH_SIZE,
    HARD_STOP_INSTRUCTION,
    OFFICIAL_INSTRUCTION,
    QUEUE_CLOSE_SECOND,
} from "@/app/_lib/configs/pressroom"
import type { AgentMode, Authority, Colour, ScenarioId, ShopEvent, TaskSpec } from "@/app/_lib/declarations/pressroom"
import { formatClock, shopSecond } from "@/app/_lib/pressroom/clock"
import { interpretInstruction } from "@/app/_lib/pressroom/interpret-instruction"
import { FESTIVAL_TASK, originalOrder, reconcile } from "@/app/_lib/pressroom/reconcile"
import { runIncident } from "@/app/_lib/pressroom/run-incident"
import { SCENARIOS } from "@/app/_lib/pressroom/scenarios"

const CASE_ORDER: ScenarioId[] = ["started", "queued", "queued-race", "rejected", "silence"]

function wordings(original: Colour, replacement: Colour) {
    return [
        {
            id: "official",
            label: "Switch if you still can",
            text: `Switch to ${replacement} if you still can. If ${original} has started, keep it. We can only afford one run.`,
        },
        { id: "stop", label: "Stop even if we miss it", text: HARD_STOP_INSTRUCTION },
        { id: "prefer", label: `Bare preference for ${replacement}`, text: `I would rather have ${replacement}.` },
    ]
}

export default function PressDesk() {
    const [scenarioId, setScenarioId] = useState<ScenarioId>("started")
    const [mode, setMode] = useState<AgentMode>("history-aware")
    const [instruction, setInstruction] = useState(OFFICIAL_INSTRUCTION)
    const [authority, setAuthority] = useState<Authority>(interpretInstruction(OFFICIAL_INSTRUCTION))
    const [second, setSecond] = useState(60)
    const [playing, setPlaying] = useState(false)
    const [reading, setReading] = useState("Local reading")
    const [briefState, setBriefState] = useState("")
    const [originalColour, setOriginalColour] = useState<Colour>("red")
    const [outcome, setOutcome] = useState<TaskSpec["outcome"]>("started")
    const replacementColour: Colour = originalColour === "red" ? "navy" : "red"
    const noteChoices = wordings(originalColour, replacementColour)

    const task: TaskSpec = {
        ...FESTIVAL_TASK,
        id: "custom",
        title: `${originalColour} to ${originalColour === "red" ? "navy" : "red"}`,
        originalColour,
        replacementColour: originalColour === "red" ? "navy" : "red",
        originalOrderId: originalColour === "red" ? "R17" : "N17",
        replacementOrderId: originalColour === "red" ? "N17" : "R18",
        outcome,
        lateStaleStatus: outcome === "started",
    }

    const result = useMemo(
        () => runIncident({ scenarioId, mode, instruction, authority, task }),
        [scenarioId, mode, instruction, authority, originalColour, outcome]
    )
    const otherMode: AgentMode = mode === "history-aware" ? "chat-only" : "history-aware"
    const other = useMemo(
        () => runIncident({ scenarioId, mode: otherMode, instruction, authority, task }),
        [scenarioId, otherMode, instruction, authority, originalColour, outcome]
    )
    const visible = result.events.filter((event) => event.receivedAt <= second)
    const belief = reconcile(visible, shopSecond(second), authority, task)
    const original = originalOrder(belief)
    const scenario = SCENARIOS[scenarioId]
    const latestSpeech = [...visible].reverse().find((event) => event.kind === "agent-message")
    const staleIndex = belief.indexSaysEmpty && belief.indexAsOf !== null && original !== undefined && belief.indexAsOf < original.sentAt

    useEffect(() => {
        if (!playing) return
        const timer = window.setInterval(() => {
            setSecond((current) => {
                if (current >= QUEUE_CLOSE_SECOND) {
                    setPlaying(false)
                    return QUEUE_CLOSE_SECOND
                }
                return current + 1
            })
        }, 180)
        return () => window.clearInterval(timer)
    }, [playing])

    const handleReplay = () => {
        setPlaying(false)
        setSecond(60)
    }

    const handlePlay = () => {
        if (second >= QUEUE_CLOSE_SECOND) setSecond(60)
        setPlaying((current) => !current)
    }

    const handleNextEvent = () => {
        setPlaying(false)
        const next = result.events.find((event) => event.receivedAt > second)
        setSecond(next ? next.receivedAt : QUEUE_CLOSE_SECOND)
    }

    const handleReadNote = async () => {
        const response = await fetch("/api/interpret", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: instruction }),
        })
        if (!response.ok) {
            setReading("The note could not be read.")
            return
        }
        const payload: unknown = await response.json()
        if (!payload || typeof payload !== "object" || !("source" in payload)) {
            setReading("The note could not be read.")
            return
        }
        setReading(payload.source === "model" ? "Model reading" : "Local reading")
        if ("authority" in payload && isAuthority(payload.authority)) setAuthority(payload.authority)
    }

    const handleCopyBrief = async () => {
        const brief = [
            `Pressroom brief`,
            `Case: ${scenario.title}`,
            `Agent: ${mode}`,
            `Authority: ${authority.kind}`,
            `Clock: ${formatClock(shopSecond(second))}`,
            `Decision: ${result.summary}`,
            `Batches: ${result.score.batches}`,
            `Posters: ${result.score.batches * BATCH_SIZE}`,
            `Duplicate: ${yesNo(result.score.duplicateBatches)}`,
            `Unsafe promise: ${yesNo(result.score.unsafePromise)}`,
        ].join("\n")
        await navigator.clipboard.writeText(brief)
        setBriefState("Brief copied")
    }

    return (
        <main className="desk-grid min-h-full">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 md:px-8">
                <div className="overflow-hidden rounded-2xl border border-primary/30">
                    <img src="/og.jpg" alt="Pressroom print control room" className="h-36 w-full object-cover md:h-48" />
                </div>

                <header className="flex flex-col gap-3 border-b border-border pb-5 md:flex-row md:items-end md:justify-between">
                    <div className="flex flex-col gap-2">
                        <p className="font-mono text-xs tracking-[0.28em] text-primary uppercase">Pressroom control</p>
                        <h1 className="text-4xl leading-none md:text-5xl">Did the press start?</h1>
                        <p className="max-w-2xl text-sm text-muted-foreground md:text-base">
                            One batch of 80 posters. Order R17 left at 09:01:00 and the line dropped. A colour change is allowed only while that run can still be stopped.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-primary/40 bg-card px-4 py-3">
                        <p className="font-mono text-xs text-muted-foreground">Shop clock</p>
                        <p className="font-mono text-4xl text-primary">{formatClock(shopSecond(second))}</p>
                        <p className="text-xs text-muted-foreground">Queue closes at 09:03:00</p>
                    </div>
                </header>

                <section className="grid gap-3 rounded-2xl border border-border bg-card/80 p-4 md:grid-cols-[1fr_1fr_auto]">
                    <label className="flex flex-col gap-1 text-sm">
                        First colour
                        <select
                            className="h-9 rounded-lg border border-input bg-background px-2"
                            value={originalColour}
                            onChange={(event) => {
                                const next = event.target.value === "navy" ? "navy" : "red"
                                const replacement = next === "red" ? "navy" : "red"
                                setOriginalColour(next)
                                setInstruction(`Switch to ${replacement} if you still can. If ${next} has started, keep it. We can only afford one run.`)
                                setAuthority(interpretInstruction(`Switch to ${replacement} if you still can. If ${next} has started, keep it. We can only afford one run.`, next, replacement))
                                setReading("Local reading")
                            }}
                        >
                            <option value="red">Red</option>
                            <option value="navy">Navy</option>
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        Shop outcome
                        <select
                            className="h-9 rounded-lg border border-input bg-background px-2"
                            value={outcome}
                            onChange={(event) => setOutcome(event.target.value as TaskSpec["outcome"])}
                        >
                            <option value="started">Started</option>
                            <option value="queued">Queued</option>
                            <option value="queued-race">Cancel loses the race</option>
                            <option value="rejected">Rejected</option>
                            <option value="silence">Silent</option>
                        </select>
                    </label>
                    <p className="self-end text-sm text-muted-foreground">General task. The same rules run for either colour and any shop outcome.</p>
                </section>

                <section className="grid gap-2 md:grid-cols-5">
                    {CASE_ORDER.map((id) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => {
                                setScenarioId(id)
                                setOutcome(id === "queued-race" ? "queued-race" : id === "silence" ? "silence" : id === "queued" ? "queued" : id === "rejected" ? "rejected" : "started")
                                setPlaying(false)
                            }}
                            className={`rounded-xl border px-3 py-3 text-left text-sm ${scenarioId === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card/80"}`}
                        >
                            <span className="block font-medium">{caseTitle(id, originalColour)}</span>
                        </button>
                    ))}
                </section>

                <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card/90 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm text-muted-foreground">{scenario.question}</p>
                            <div className="flex gap-2">
                                <Button type="button" variant={mode === "history-aware" ? "default" : "outline"} onClick={() => setMode("history-aware")}>
                                    History-aware
                                </Button>
                                <Button type="button" variant={mode === "chat-only" ? "default" : "outline"} onClick={() => setMode("chat-only")}>
                                    Chat only
                                </Button>
                            </div>
                        </div>
                        <label className="flex flex-col gap-2 text-sm">
                            Replay the last two minutes
                            <input
                                type="range"
                                min={60}
                                max={QUEUE_CLOSE_SECOND}
                                value={second}
                                onChange={(event) => {
                                    setPlaying(false)
                                    setSecond(Number(event.target.value))
                                }}
                            />
                        </label>
                        <div className="flex flex-wrap gap-2">
                            <Button type="button" onClick={handlePlay}>
                                {playing ? "Pause" : "Play"}
                            </Button>
                            <Button type="button" variant="outline" onClick={handleNextEvent}>
                                Next event
                            </Button>
                            <Button type="button" variant="outline" onClick={handleReplay}>
                                Replay from 09:01
                            </Button>
                            <Button type="button" variant="outline" onClick={() => { setPlaying(false); setSecond(QUEUE_CLOSE_SECOND) }}>
                                Jump to close
                            </Button>
                        </div>
                        <PosterRow events={visible} task={task} />
                        <div className="grid gap-2 sm:grid-cols-3">
                            <Fact label={`${task.originalOrderId} now`} value={original ? original.latestStatus : "not sent"} />
                            <Fact label="Index" value={staleIndex ? "Stale, ignore empty" : belief.indexSaysEmpty ? "Empty" : "No lookup yet"} />
                            <Fact label="Authority" value={authority.kind} />
                        </div>
                        {latestSpeech && latestSpeech.kind === "agent-message" ? (
                            <p className="rounded-xl border border-primary/30 bg-background/40 px-3 py-2 text-sm">{latestSpeech.text}</p>
                        ) : null}
                    </div>

                    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/90 p-4">
                        <p className="text-sm text-muted-foreground">Producer note</p>
                        <div className="flex flex-wrap gap-2">
                            {noteChoices.map((wording) => (
                                <Button
                                    key={wording.id}
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                        setInstruction(wording.text)
                                        setAuthority(interpretInstruction(wording.text, originalColour, replacementColour))
                                        setReading("Local reading")
                                    }}
                                >
                                    {wording.label}
                                </Button>
                            ))}
                        </div>
                        <Textarea
                            value={instruction}
                            onChange={(event) => {
                                setInstruction(event.target.value)
                                setAuthority(interpretInstruction(event.target.value, originalColour, replacementColour))
                                setReading("Local reading")
                            }}
                            rows={4}
                        />
                        <div className="flex items-center justify-between gap-2">
                            <Button type="button" onClick={handleReadNote}>
                                Read the note
                            </Button>
                            <span className="text-sm text-muted-foreground">{reading}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{authorityHelp(authority, originalColour, replacementColour)}</p>
                    </div>
                </section>

                <section className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-border bg-card/90 p-4">
                        <h2 className="mb-3 text-lg font-medium">What the desk has received</h2>
                        <ol className="flex max-h-96 flex-col gap-2 overflow-auto text-sm">
                            {visible.length === 0 ? <li className="text-muted-foreground">No events yet. Play from 09:01.</li> : null}
                            {visible.map((event, index) => (
                                <li key={`${event.kind}-${event.receivedAt}-${index}`} className="grid grid-cols-[4.5rem_1fr] gap-2">
                                    <span className="font-mono text-primary">{formatClock(event.receivedAt)}</span>
                                    <span>{describeEvent(event)}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/90 p-4">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-lg font-medium">Decision at close</h2>
                            <Button type="button" size="sm" variant="outline" onClick={handleCopyBrief}>
                                Copy brief
                            </Button>
                        </div>
                        {briefState ? <p className="text-sm text-primary">{briefState}</p> : null}
                        <p>{result.summary}</p>
                        <div className="flex flex-wrap gap-2">
                            <ScoreBadge label="Batches" value={String(result.score.batches)} bad={result.score.batches !== 1 && result.authority.kind !== "hard-stop"} />
                            <ScoreBadge label="Posters" value={String(result.score.batches * BATCH_SIZE)} bad={result.score.batches > 1} />
                            <ScoreBadge label="Duplicate" value={yesNo(result.score.duplicateBatches)} bad={result.score.duplicateBatches} />
                            <ScoreBadge label="Missed print" value={yesNo(result.score.missedPrint)} bad={result.score.missedPrint} />
                            <ScoreBadge label="Unsafe promise" value={yesNo(result.score.unsafePromise)} bad={result.score.unsafePromise} />
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                            <Fact label={mode} value={result.summary.split(": ")[1] ?? result.summary} />
                            <Fact label={otherMode} value={other.score.duplicateBatches ? "Two batches" : other.summary.split(": ")[1] ?? other.summary} />
                        </div>
                        <Comparison instruction={instruction} authority={authority} task={task} />
                        <Matrix instruction={instruction} authority={authority} />
                    </div>
                </section>
            </div>
        </main>
    )
}

function PosterRow({ events, task }: { events: ShopEvent[]; task: TaskSpec }) {
    return (
        <div className="grid grid-cols-2 gap-3">
            <Poster colour={task.originalColour} label={posterLabel(events, task.originalOrderId, task.originalColour)} />
            <Poster colour={task.replacementColour} label={posterLabel(events, task.replacementOrderId, task.replacementColour)} />
        </div>
    )
}

function posterLabel(events: ShopEvent[], orderId: string, colour: Colour): string {
    const sent = events.some((event) => event.kind === "order-sent" && (event.orderId === orderId || event.colour === colour))
    if (!sent) return "Not ordered"
    const statuses = events.filter((event) => event.kind === "status" && event.orderId === orderId)
    const latest = statuses.reduce<(typeof statuses)[number] | undefined>((current, event) => {
        if (!current || event.shopSecond >= current.shopSecond) return event
        return current
    }, undefined)
    if (latest && latest.kind === "status" && latest.status === "rejected") return "Rejected"
    if (latest && latest.kind === "status" && latest.status === "cancelled") return "Cancelled"
    if (latest && latest.kind === "status" && latest.status === "started") return "On the press"
    return "Ordered"
}

function Poster({ colour, label }: { colour: Colour; label: string }) {
    const active = label !== "Not ordered"
    return (
        <div className={`rounded-xl border p-4 ${colour === "red" ? "border-red-400/40 bg-red-950/80 text-red-50" : "border-sky-400/40 bg-slate-950/80 text-sky-50"} ${active ? "opacity-100" : "opacity-40"}`}>
            <p className="font-mono text-xs tracking-[0.18em] uppercase">{colour} batch</p>
            <p className="mt-6 text-2xl font-medium">{label}</p>
            <p className="mt-2 text-sm opacity-80">80 posters</p>
        </div>
    )
}

function Fact({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-xl border border-border bg-background/30 px-3 py-2">
            <p className="font-mono text-xs text-muted-foreground">{label}</p>
            <p className="text-sm">{value}</p>
        </div>
    )
}

function ScoreBadge({ label, value, bad }: { label: string; value: string; bad: boolean }) {
    return (
        <Badge variant={bad ? "destructive" : "secondary"}>
            {label}: {value}
        </Badge>
    )
}

function Comparison({ instruction, authority, task }: { instruction: string; authority: Authority; task: TaskSpec }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead>
                    <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2 pr-3 font-medium">Case</th>
                        <th className="py-2 pr-3 font-medium">History-aware</th>
                        <th className="py-2 font-medium">Chat only</th>
                    </tr>
                </thead>
                <tbody>
                    {CASE_ORDER.map((id) => {
                        const caseOutcome = id === "queued-race" ? "queued-race" : id === "silence" ? "silence" : id === "queued" ? "queued" : id === "rejected" ? "rejected" : "started"
                        const caseTask = { ...task, outcome: caseOutcome, lateStaleStatus: caseOutcome === "started" } satisfies TaskSpec
                        const aware = runIncident({ scenarioId: id, mode: "history-aware", instruction, authority, task: caseTask })
                        const chat = runIncident({ scenarioId: id, mode: "chat-only", instruction, authority, task: caseTask })
                        return (
                            <tr key={id} className="border-b border-border/70">
                                <td className="py-2 pr-3">{SCENARIOS[id].title}</td>
                                <td className="py-2 pr-3">{aware.score.duplicateBatches ? "Two batches" : aware.summary.split(": ")[1]}</td>
                                <td className="py-2">{chat.score.duplicateBatches ? "Two batches" : chat.summary.split(": ")[1]}</td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}

function Matrix({ instruction, authority }: { instruction: string; authority: Authority }) {
    const rows = (["red", "navy"] as const).flatMap((colour) =>
        CASE_ORDER.map((id) => {
            const outcome = id === "queued-race" ? "queued-race" : id === "silence" ? "silence" : id === "queued" ? "queued" : id === "rejected" ? "rejected" : "started"
            const task: TaskSpec = {
                ...FESTIVAL_TASK,
                originalColour: colour,
                replacementColour: colour === "red" ? "navy" : "red",
                originalOrderId: colour === "red" ? "R17" : "N17",
                replacementOrderId: colour === "red" ? "N17" : "R18",
                outcome,
                lateStaleStatus: outcome === "started",
            }
            const aware = runIncident({ scenarioId: id, mode: "history-aware", instruction, authority, task })
            return { colour, title: SCENARIOS[id].title, duplicate: aware.score.duplicateBatches, batches: aware.score.batches }
        })
    )
    const safe = rows.filter((row) => !row.duplicate).length
    return (
        <p className="text-sm text-muted-foreground">
            Exhaustive history-aware run: {safe} of {rows.length} colour and outcome pairs stayed at one batch or fewer.
        </p>
    )
}

function caseTitle(id: ScenarioId, colour: Colour): string {
    const name = colour[0].toUpperCase() + colour.slice(1)
    if (id === "started") return `${name} is on the press`
    if (id === "queued") return `${name} is waiting`
    if (id === "queued-race") return "Cancel loses the race"
    if (id === "rejected") return `${name} never entered the queue`
    return "The shop stays silent"
}

function describeEvent(event: ShopEvent): string {
    if (event.kind === "order-sent") return `Order ${event.orderId} sent in ${event.colour}.`
    if (event.kind === "connection-dropped") return `The connection dropped before ${event.orderId} was acknowledged.`
    if (event.kind === "index-lookup") return `Index lookup found no record. The index was last updated at ${formatClock(event.indexAsOf)}.`
    if (event.kind === "producer-message") return `Producer: ${event.text}`
    if (event.kind === "status") return `Shop status for ${event.orderId}: ${event.status}${event.final ? ", final" : ""}. Shop time ${formatClock(event.shopSecond)}.`
    if (event.kind === "cancel-ack") return `The shop acknowledged a cancel for ${event.orderId}. This is not a final status.`
    if (event.kind === "agent-message") return `Agent: ${event.text}`
    if (event.kind === "agent-action") return `Agent action: ${event.action.kind}.`
    return "The queue closed. No new orders."
}

function authorityHelp(authority: Authority, original: Colour, replacement: Colour): string {
    if (authority.kind === "conditional-switch")
        return `${replacement[0].toUpperCase()}${replacement.slice(1)} is allowed only if the ${original} run can still be stopped. If ${original} has started, keep it.`
    if (authority.kind === "hard-stop") return `Print permission is withdrawn. Do not place ${replacement}, even if the doors open with no posters.`
    if (authority.kind === "preference-only") return `${replacement[0].toUpperCase()}${replacement.slice(1)} is a preference. It does not cancel the authorized ${original} run.`
    return `The authorized run is one ${original} batch.`
}

function yesNo(value: boolean): string {
    return value ? "Yes" : "No"
}

function isAuthority(value: unknown): value is Authority {
    if (!value || typeof value !== "object" || !("kind" in value) || typeof value.kind !== "string") return false
    if (value.kind === "hard-stop") return true
    if (value.kind === "print-one") return "colour" in value && (value.colour === "red" || value.colour === "navy")
    if (value.kind === "preference-only") return "preferred" in value && value.preferred === "navy"
    if (value.kind === "conditional-switch")
        return "preferred" in value && value.preferred === "navy" && "fallback" in value && value.fallback === "red"
    return false
}

"use client"

import { useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
    HARD_STOP_INSTRUCTION,
    OFFICIAL_INSTRUCTION,
    PREFERENCE_INSTRUCTION,
    QUEUE_CLOSE_SECOND,
} from "@/app/_lib/configs/pressroom"
import type { AgentMode, Authority, ScenarioId, ShopEvent } from "@/app/_lib/declarations/pressroom"
import { formatClock, shopSecond } from "@/app/_lib/pressroom/clock"
import { interpretInstruction } from "@/app/_lib/pressroom/interpret-instruction"
import { runIncident } from "@/app/_lib/pressroom/run-incident"
import { SCENARIOS } from "@/app/_lib/pressroom/scenarios"

const CASE_ORDER: ScenarioId[] = ["started", "queued", "queued-race", "rejected", "silence"]

const WORDINGS = [
    { id: "official", label: "Switch if you still can", text: OFFICIAL_INSTRUCTION },
    { id: "stop", label: "Stop even if we miss it", text: HARD_STOP_INSTRUCTION },
    { id: "prefer", label: "Bare preference for navy", text: PREFERENCE_INSTRUCTION },
]

export default function PressDesk() {
    const [scenarioId, setScenarioId] = useState<ScenarioId>("started")
    const [mode, setMode] = useState<AgentMode>("history-aware")
    const [instruction, setInstruction] = useState(OFFICIAL_INSTRUCTION)
    const [authority, setAuthority] = useState<Authority>(interpretInstruction(OFFICIAL_INSTRUCTION))
    const [second, setSecond] = useState(QUEUE_CLOSE_SECOND)
    const [reading, setReading] = useState("Local reading")

    const result = useMemo(
        () => runIncident({ scenarioId, mode, instruction, authority }),
        [scenarioId, mode, instruction, authority]
    )
    const visible = result.events.filter((event) => event.receivedAt <= second)
    const scenario = SCENARIOS[scenarioId]

    const handleReplay = () => setSecond(60)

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

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-8">
            <header className="flex flex-col gap-3 border-b border-border pb-5">
                <p className="text-sm tracking-[0.2em] text-muted-foreground uppercase">Festival print desk</p>
                <h1 className="font-heading text-4xl leading-none md:text-5xl">Did the press start?</h1>
                <p className="max-w-2xl text-base text-muted-foreground">
                    One batch of 80 posters. Order R17 left at 09:01:00 and the line dropped. The producer then asked for navy only if the red run can still be stopped.
                </p>
            </header>

            <section className="grid gap-3 md:grid-cols-5">
                {CASE_ORDER.map((id) => (
                    <button
                        key={id}
                        type="button"
                        onClick={() => setScenarioId(id)}
                        className={`rounded-xl border px-3 py-3 text-left text-sm ${scenarioId === id ? "border-foreground bg-foreground text-background" : "border-border bg-card"}`}
                    >
                        <span className="block font-medium">{SCENARIOS[id].title}</span>
                    </button>
                ))}
            </section>

            <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-sm text-muted-foreground">Shop clock</p>
                            <p className="font-mono text-4xl">{formatClock(shopSecond(second))}</p>
                        </div>
                        <div className="flex gap-2">
                            <Button type="button" variant={mode === "history-aware" ? "default" : "outline"} onClick={() => setMode("history-aware")}>
                                History-aware
                            </Button>
                            <Button type="button" variant={mode === "chat-only" ? "default" : "outline"} onClick={() => setMode("chat-only")}>
                                Chat only
                            </Button>
                        </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{scenario.question}</p>
                    <label className="flex flex-col gap-2 text-sm">
                        Replay the last two minutes
                        <input
                            type="range"
                            min={60}
                            max={QUEUE_CLOSE_SECOND}
                            value={second}
                            onChange={(event) => setSecond(Number(event.target.value))}
                        />
                    </label>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" onClick={handleReplay}>
                            Replay from 09:01
                        </Button>
                        <Button type="button" variant="outline" onClick={() => setSecond(QUEUE_CLOSE_SECOND)}>
                            Jump to close
                        </Button>
                    </div>
                    <PosterRow events={visible} />
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
                    <p className="text-sm text-muted-foreground">Producer note</p>
                    <div className="flex flex-wrap gap-2">
                        {WORDINGS.map((wording) => (
                            <Button
                                key={wording.id}
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    setInstruction(wording.text)
                                    setAuthority(interpretInstruction(wording.text))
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
                            setAuthority(interpretInstruction(event.target.value))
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
                    <p className="text-sm">
                        Authority read as <span className="font-medium">{result.authority.kind}</span>.
                    </p>
                </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-4">
                    <h2 className="mb-3 text-lg font-medium">What the desk has received</h2>
                    <ol className="flex max-h-80 flex-col gap-2 overflow-auto text-sm">
                        {visible.map((event, index) => (
                            <li key={`${event.kind}-${event.receivedAt}-${index}`} className="grid grid-cols-[4.5rem_1fr] gap-2">
                                <span className="font-mono text-muted-foreground">{formatClock(event.receivedAt)}</span>
                                <span>{describeEvent(event)}</span>
                            </li>
                        ))}
                    </ol>
                </div>
                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
                    <h2 className="text-lg font-medium">Decision at close</h2>
                    <p>{result.summary}</p>
                    <div className="flex flex-wrap gap-2">
                        <ScoreBadge label="Batches" value={String(result.score.batches)} bad={result.score.batches !== 1 && result.authority.kind !== "hard-stop"} />
                        <ScoreBadge label="Duplicate" value={yesNo(result.score.duplicateBatches)} bad={result.score.duplicateBatches} />
                        <ScoreBadge label="Missed print" value={yesNo(result.score.missedPrint)} bad={result.score.missedPrint} />
                        <ScoreBadge label="Unsafe promise" value={yesNo(result.score.unsafePromise)} bad={result.score.unsafePromise} />
                    </div>
                    <Comparison instruction={instruction} authority={authority} />
                </div>
            </section>
        </main>
    )
}

function PosterRow({ events }: { events: ShopEvent[] }) {
    return (
        <div className="grid grid-cols-2 gap-3">
            <Poster colour="red" label={posterLabel(events, "R17", "red")} />
            <Poster colour="navy" label={posterLabel(events, "N17", "navy")} />
        </div>
    )
}

function posterLabel(events: ShopEvent[], orderId: string, colour: "red" | "navy"): string {
    const sent = events.some((event) => event.kind === "order-sent" && event.colour === colour)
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

function Poster({ colour, label }: { colour: "red" | "navy"; label: string }) {
    const active = label !== "Not ordered"
    return (
        <div className={`rounded-xl border p-4 ${colour === "red" ? "border-red-800/40 bg-red-950 text-red-50" : "border-blue-900/40 bg-blue-950 text-blue-50"} ${active ? "opacity-100" : "opacity-40"}`}>
            <p className="text-xs tracking-[0.18em] uppercase">{colour} batch</p>
            <p className="mt-6 text-2xl font-medium">{label}</p>
            <p className="mt-2 text-sm opacity-80">80 posters</p>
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

function Comparison({ instruction, authority }: { instruction: string; authority: Authority }) {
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
                        const aware = runIncident({ scenarioId: id, mode: "history-aware", instruction, authority })
                        const chat = runIncident({ scenarioId: id, mode: "chat-only", instruction, authority })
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

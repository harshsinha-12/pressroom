"use client"

import { ArrowUpIcon, CheckIcon, ChevronDownIcon, CopyIcon, SparkleIcon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import type { Authority, Colour, ScenarioId, TaskSpec } from "@/app/_lib/declarations/pressroom"
import { QUEUE_CLOSE_SECOND } from "@/app/_lib/configs/pressroom"
import { formatClock } from "@/app/_lib/pressroom/clock"
import { actionResult, type DeskAction, type DeskActionId } from "@/app/_lib/pressroom/desk-actions"
import type { FollowUp } from "@/app/_lib/pressroom/follow-ups"
import { FESTIVAL_TASK, jobView } from "@/app/_lib/pressroom/reconcile"
import { runIncident } from "@/app/_lib/pressroom/run-incident"
import type { UseCase } from "@/app/_lib/pressroom/parse-use-case"
import { playSound } from "@/app/_lib/sound"
import DeskTour from "@/app/_components/press-desk/DeskTour"
import ResultPanel from "@/app/_components/press-desk/ResultPanel"
import { RunCard, runState } from "@/app/_components/press-desk/RunCard"
import { describeEvent, isScenarioId } from "@/app/_components/press-desk/desk-copy"
import SiteHeader from "@/app/_components/site-header"

const EXAMPLES: FollowUp[] = [
    {
        label: "Festival posters, connection dropped, red already printing",
        text: "We ordered 80 festival posters in red at 09:01. The connection dropped before the shop answered. The shop list looked empty, but it was last updated at 09:00:50. The producer then said switch to navy if you still can, and keep red if it has started. The shop later said red is already printing. What should we do?",
    },
    {
        label: "Team shirts still waiting, producer wants white",
        text: "We ordered 40 team shirts in black. The shop says the run is still waiting in the queue, so a cancel can still land. The producer wants white only if black can still be stopped, and we can only afford one run. Can we cancel black and place white?",
    },
    {
        label: "Dinner menus, shop never answered",
        text: "We ordered 120 dinner menus on cream stock. The connection dropped and the shop never answered before the queue closed. The producer asked for kraft if we still can. Should we place a second order, or wait?",
    },
]

const THOUGHT_STEPS = ["Parsing your job", "Reading the shop record", "Checking the one-run rule", "Drafting the plan"]

function clockMs(): number {
    return Date.now()
}

type Turn = {
    id: string
    question: string
    thoughtOpen: boolean
    thoughtMs: number
    step: number
    status: "thinking" | "ready" | "error"
    payload: DeskPayload | null
    chosen: DeskActionId | null
    feedback: "up" | "down" | null
    copied: boolean
    showRecord: boolean
}

type DeskPayload = {
    source: "local" | "model"
    useCase: UseCase
    authority: Authority
    plan: string
    reports: { agent: string; finding: string }[]
    reply: string
    actions: DeskAction[]
}

export default function ChatDesk() {
    const searchParams = useSearchParams()
    const requestedCase = searchParams.get("case")
    const [draft, setDraft] = useState("")
    const [turns, setTurns] = useState<Turn[]>([])
    const [followUps, setFollowUps] = useState<FollowUp[]>(EXAMPLES)
    const [followSource, setFollowSource] = useState<"starter" | "local" | "model">("starter")
    const [busy, setBusy] = useState(false)
    const [tourStep, setTourStep] = useState<number | null>(searchParams.get("tour") === "1" ? 0 : null)
    const latestTurnRef = useRef<HTMLDivElement>(null)
    const pillRowRef = useRef<HTMLDivElement>(null)
    const startedCase = useRef(false)
    const turnSeq = useRef(0)
    const turnCount = turns.length

    useEffect(() => {
        void fetch("/api/session")
    }, [])

    useEffect(() => {
        if (turnCount === 0) return
        latestTurnRef.current?.scrollIntoView({ block: "start" })
    }, [turnCount])

    useEffect(() => {
        if (pillRowRef.current) pillRowRef.current.scrollLeft = 0
    }, [followUps])

    const send = async (text: string) => {
        const question = text.trim()
        if (!question || busy) return
        turnSeq.current += 1
        const id = `turn-${turnSeq.current}`
        const started = clockMs()
        setBusy(true)
        setDraft("")
        await fetch("/api/session")
        setTurns((current) => [
            ...current,
            {
                id,
                question,
                thoughtOpen: true,
                thoughtMs: 0,
                step: 0,
                status: "thinking",
                payload: null,
                chosen: null,
                feedback: null,
                copied: false,
                showRecord: false,
            },
        ])

        const ticker = window.setInterval(() => {
            setTurns((current) =>
                current.map((turn) => (turn.id === id && turn.status === "thinking" ? { ...turn, thoughtMs: clockMs() - started } : turn))
            )
        }, 100)
        const stepper = window.setInterval(() => {
            setTurns((current) =>
                current.map((turn) =>
                    turn.id === id && turn.status === "thinking" ? { ...turn, step: Math.min(turn.step + 1, THOUGHT_STEPS.length - 1) } : turn
                )
            )
        }, 700)

        try {
            const response = await fetch("/api/desk", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: question }),
            })
            const body: unknown = response.ok ? await response.json() : null
            const wait = Math.max(0, 2800 - (clockMs() - started))
            if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait))
            window.clearInterval(ticker)
            window.clearInterval(stepper)
            if (!isDeskPayload(body)) {
                setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, status: "error", thoughtMs: clockMs() - started, thoughtOpen: false } : turn)))
                playSound("error")
                return
            }
            setTurns((current) =>
                current.map((turn) =>
                    turn.id === id
                        ? { ...turn, status: "ready", payload: body, thoughtMs: clockMs() - started, step: THOUGHT_STEPS.length - 1, thoughtOpen: false }
                        : turn
                )
            )
            playSound("success")
            void loadFollowUps(question, body.useCase)
        } catch {
            window.clearInterval(ticker)
            window.clearInterval(stepper)
            setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, status: "error", thoughtMs: clockMs() - started, thoughtOpen: false } : turn)))
            playSound("error")
        } finally {
            setBusy(false)
        }
    }

    const loadFollowUps = async (question: string, useCase: UseCase) => {
        try {
            const response = await fetch("/api/followups", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ question, useCase }),
            })
            const body: unknown = response.ok ? await response.json() : null
            if (!body || typeof body !== "object" || !("questions" in body) || !Array.isArray(body.questions)) return
            const questions = body.questions.flatMap((item) => {
                if (!item || typeof item !== "object" || !("label" in item) || !("text" in item)) return []
                if (typeof item.label !== "string" || typeof item.text !== "string") return []
                return [{ label: item.label, text: item.text }]
            })
            if (questions.length === 0) return
            setFollowUps(questions)
            setFollowSource("source" in body && body.source === "model" ? "model" : "local")
        } catch {
            // Keep the previous pills if the follow-up call fails.
        }
    }

    useEffect(() => {
        if (startedCase.current || !isScenarioId(requestedCase)) return
        startedCase.current = true
        void send(caseExample(requestedCase))
        // The case query should start one chat turn when the desk opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requestedCase])

    const updateTurn = (id: string, patch: Partial<Turn>) => {
        setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)))
    }

    return (
        <div className="flex min-h-dvh flex-col bg-background">
            <SiteHeader onStartTour={() => setTourStep(0)} />
            <main id="main" className="mx-auto flex w-full max-w-3xl flex-col px-4 pt-6 pb-4 md:px-6">
                {tourStep !== null ? (
                    <DeskTour
                        step={tourStep}
                        onBack={() => setTourStep(Math.max(tourStep - 1, 0))}
                        onNext={() => setTourStep(tourStep >= 2 ? null : tourStep + 1)}
                        onSkip={() => setTourStep(null)}
                    />
                ) : null}

                <div className="flex flex-col gap-8" aria-live="polite">
                    {turns.length === 0 ? (
                        <div className="pt-10">
                            <h1 className="text-3xl font-semibold tracking-[-0.04em]">What job should we check?</h1>
                            <p className="mt-3 max-w-xl text-base leading-7 text-muted-foreground">
                                Ask in your own words. Pressroom reads the job, shows its thinking, and builds the desk for that run.
                            </p>
                        </div>
                    ) : null}

                    {turns.map((turn, index) => (
                        <div key={turn.id} ref={index === turns.length - 1 ? latestTurnRef : undefined} className="scroll-mt-20">
                        <TurnView
                            turn={turn}
                            onToggleThought={() => updateTurn(turn.id, { thoughtOpen: !turn.thoughtOpen })}
                            onToggleRecord={() => updateTurn(turn.id, { showRecord: !turn.showRecord })}
                            onChoose={(action) => {
                                updateTurn(turn.id, { chosen: action.id })
                                playSound(action.safe ? "success" : "error")
                                window.setTimeout(() => document.getElementById(`result-${turn.id}`)?.scrollIntoView({ block: "center" }), 50)
                            }}
                            onCopy={async () => {
                                const text = turn.payload?.reply ?? turn.question
                                try {
                                    await navigator.clipboard.writeText(text)
                                    updateTurn(turn.id, { copied: true })
                                    playSound("success")
                                } catch {
                                    playSound("error")
                                }
                            }}
                            onFeedback={(feedback) => updateTurn(turn.id, { feedback })}
                        />
                        </div>
                    ))}
                </div>

                <div className="sticky bottom-0 mt-6 bg-background pt-2 pb-3">
                    <div className="mb-2">
                        <p className="mb-2 text-xs text-muted-foreground">
                            {busy ? "Reading the job" : followSource === "starter" ? "Start with a job" : followSource === "model" ? "Follow-ups from this question" : "Related questions"}
                        </p>
                        <div ref={pillRowRef} className="flex flex-wrap gap-2">
                            {followUps.map((item) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    data-sound="select"
                                    disabled={busy}
                                    title={item.text}
                                    className="pressable max-w-full rounded-full border bg-background px-3 py-1.5 text-left text-sm whitespace-normal hover:bg-secondary disabled:opacity-50"
                                    onClick={() => void send(item.text)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <form
                        className="rounded-2xl border bg-background px-3 py-3 shadow-[0_8px_30px_rgb(16_19_28/8%)]"
                        onSubmit={(event) => {
                            event.preventDefault()
                            void send(draft)
                        }}
                    >
                        <label className="sr-only" htmlFor="pressroom-ask">
                            Ask Pressroom about a job
                        </label>
                        <textarea
                            id="pressroom-ask"
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter" && !event.shiftKey) {
                                    event.preventDefault()
                                    void send(draft)
                                }
                            }}
                            placeholder="Ask Pressroom about a job"
                            rows={2}
                            maxLength={1200}
                            className="w-full resize-none bg-transparent text-base outline-none placeholder:text-muted-foreground"
                        />
                        <div className="mt-2 flex items-center justify-between">
                            <p className="text-xs text-muted-foreground">
                                Timed replay:{" "}
                                <Link href="/desk/replay" className="font-medium text-foreground underline-offset-2 hover:underline">
                                    open the clock desk
                                </Link>
                            </p>
                            <Button type="submit" size="icon-lg" data-sound="play" disabled={busy || !draft.trim()} aria-label="Send the job" className="rounded-full">
                                <ArrowUpIcon />
                            </Button>
                        </div>
                    </form>
                    <p className="mt-2 text-center text-xs text-muted-foreground">Pressroom can miss a shop fact. Check the record before a second order.</p>
                </div>
            </main>
        </div>
    )
}

function TurnView({
    turn,
    onToggleThought,
    onToggleRecord,
    onChoose,
    onCopy,
    onFeedback,
}: {
    turn: Turn
    onToggleThought: () => void
    onToggleRecord: () => void
    onChoose: (action: DeskAction) => void
    onCopy: () => void
    onFeedback: (feedback: "up" | "down") => void
}) {
    const seconds = Math.max(turn.thoughtMs / 1000, 0.1).toFixed(1)
    return (
        <article className="flex flex-col gap-4">
            <div className="flex items-start justify-end gap-2">
                <button type="button" className="mt-2 text-muted-foreground hover:text-foreground" aria-label="Copy the question" onClick={onCopy}>
                    <CopyIcon className="size-4" />
                </button>
                <p className="max-w-[85%] rounded-2xl bg-secondary px-4 py-2.5 text-sm leading-6">{turn.question}</p>
            </div>

            <ThoughtCard open={turn.thoughtOpen || turn.status === "thinking"} seconds={seconds} step={turn.step} thinking={turn.status === "thinking"} onToggle={onToggleThought} />

            {turn.status === "error" ? <p className="text-sm text-destructive">The job could not be read. Ask again.</p> : null}

            {turn.status === "ready" && turn.payload ? (
                <>
                    <p className="text-base leading-7">{answerFor(turn.payload)}</p>
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <IconButton label={turn.copied ? "Copied" : "Copy the answer"} onClick={onCopy}>
                            <CopyIcon className="size-4" />
                        </IconButton>
                        <IconButton label="Helpful" pressed={turn.feedback === "up"} onClick={() => onFeedback("up")}>
                            <ThumbsUpIcon className="size-4" />
                        </IconButton>
                        <IconButton label="Not helpful" pressed={turn.feedback === "down"} onClick={() => onFeedback("down")}>
                            <ThumbsDownIcon className="size-4" />
                        </IconButton>
                    </div>
                    <JobCard turn={turn} onChoose={onChoose} onToggleRecord={onToggleRecord} />
                </>
            ) : null}
        </article>
    )
}

function ThoughtCard({
    open,
    seconds,
    step,
    thinking,
    onToggle,
}: {
    open: boolean
    seconds: string
    step: number
    thinking: boolean
    onToggle: () => void
}) {
    return (
        <section className="rounded-2xl border bg-background">
            <button type="button" className="flex w-full items-center justify-between px-4 py-3 text-left" aria-expanded={open} onClick={onToggle}>
                <span className="flex items-center gap-2 text-sm font-medium">
                    <SparkleIcon className="size-4 text-primary" />
                    Thought for {seconds}s
                </span>
                <ChevronDownIcon className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open ? (
                <ol className="border-t px-4 py-3">
                    {THOUGHT_STEPS.map((label, index) => {
                        const done = !thinking || index < step
                        const current = thinking && index === step
                        return (
                            <li key={label} className="relative flex gap-3 py-1.5 text-sm">
                                {index < THOUGHT_STEPS.length - 1 ? <span className="absolute top-6 left-[7px] h-[calc(100%-8px)] w-px bg-border" /> : null}
                                <span className={`relative z-10 mt-0.5 grid size-4 place-items-center rounded-full ${done ? "bg-safe text-white" : current ? "bg-primary" : "bg-secondary"}`}>
                                    {done ? <CheckIcon className="size-2.5" /> : <span className="size-1.5 rounded-full bg-white" />}
                                </span>
                                <span className={done || current ? "text-foreground" : "text-muted-foreground"}>{label}</span>
                            </li>
                        )
                    })}
                </ol>
            ) : null}
        </section>
    )
}

function JobCard({ turn, onChoose, onToggleRecord }: { turn: Turn; onChoose: (action: DeskAction) => void; onToggleRecord: () => void }) {
    const payload = turn.payload
    const task = useMemo(() => (payload ? taskFromUseCase(payload.useCase) : null), [payload])
    const result = useMemo(() => {
        if (!payload || !task) return null
        return runIncident({
            scenarioId: payload.useCase.outcome,
            mode: "history-aware",
            instruction: payload.useCase.note,
            authority: payload.authority,
            task,
        })
    }, [payload, task])
    if (!payload || !task || !result) return null
    const view = jobView(task)
    const opening = result.events.filter((event) => isOpeningFact(event, task))
    const chosen = payload.actions.find((action) => action.id === turn.chosen)
    const events = chosen?.safe ? result.events : opening
    const record = chosen?.safe ? result.events : opening
    const safeCount = payload.actions.filter((action) => action.safe).length
    const riskCount = payload.actions.filter((action) => !action.safe).length

    return (
        <section className="rise-in overflow-clip rounded-2xl border bg-surface">
            <div className="flex items-start justify-between gap-3 px-5 pt-5">
                <div>
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{view.jobName}</p>
                    <h2 className="mt-1 text-xl font-semibold tracking-tight">
                        {view.quantity} {view.unit}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {view.originalLabel} first, {view.replacementLabel} if the first run can still stop.
                    </p>
                </div>
                <p className="shrink-0 rounded-full bg-background px-2.5 py-1 text-xs font-medium whitespace-nowrap text-muted-foreground">{payload.source === "model" ? "Luna and Terra" : "Local rules"}</p>
            </div>
            <div className="mt-4 grid gap-4 px-5 sm:grid-cols-[1fr_auto] sm:items-end">
                <DecisionMeter outcome={payload.useCase.outcome} />
                <dl className="grid grid-cols-3 gap-4 text-center">
                    <div>
                        <dt className="text-xs text-muted-foreground">Safe</dt>
                        <dd className="text-2xl font-semibold tabular-nums">{safeCount}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted-foreground">Open</dt>
                        <dd className="text-2xl font-semibold tabular-nums">{payload.useCase.outcome === "silence" ? 1 : 0}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted-foreground">Risk</dt>
                        <dd className="text-2xl font-semibold tabular-nums">{riskCount}</dd>
                    </div>
                </dl>
            </div>
            <div className="mt-4 grid gap-2 px-5">
                <p className="text-sm font-semibold">Key readings</p>
                <ul className="flex flex-col gap-1.5 text-sm leading-6 text-muted-foreground">
                    <li>First run: {view.originalLabel}. Replacement: {view.replacementLabel}.</li>
                    <li>Shop outcome: {outcomeReading(payload.useCase.outcome, view.originalLabel)}.</li>
                    <li>Rule: {payload.authority.kind === "conditional-switch" ? `Switch to ${view.replacementLabel} only while ${view.originalLabel} can still stop.` : payload.plan}</li>
                </ul>
            </div>
            <div className="mt-4 grid gap-3 px-5 sm:grid-cols-2">
                <RunCard colour={task.originalColour} state={runState(events, task.originalColour)} label={view.originalLabel} quantity={view.quantity} unit={view.unit} />
                <RunCard colour={task.replacementColour} state={runState(events, task.replacementColour)} label={view.replacementLabel} quantity={view.quantity} unit={view.unit} />
            </div>
            <div className="mt-4 px-5">
                <p className="text-sm font-semibold">Action bar</p>
                <div className="mt-2 flex flex-col gap-2">
                    {payload.actions.map((action) => (
                        <Button
                            key={action.id}
                            type="button"
                            variant={action.recommended ? "default" : "outline"}
                            className="h-auto justify-start px-3 py-2 text-left whitespace-normal"
                            data-sound="select"
                            disabled={Boolean(chosen)}
                            onClick={() => onChoose(action)}
                        >
                            {action.label}
                            {action.recommended ? " · recommended" : ""}
                            {chosen?.id === action.id ? " · chosen" : ""}
                        </Button>
                    ))}
                </div>
            </div>
            {chosen ? (
                <div id={`result-${turn.id}`} className="mt-4 scroll-mt-24 px-5">
                    <p className="text-sm leading-6">
                        {chosen.safe
                            ? actionResult(chosen.id, view.originalLabel, view.replacementLabel, view.quantity, view.unit)
                            : `${actionResult(chosen.id, view.originalLabel, view.replacementLabel, view.quantity, view.unit)} The careful agent would not do that.`}
                    </p>
                    <div className="mt-3 rounded-xl border bg-background p-4">
                        <ResultPanel
                            score={chosen.safe ? result.score : { ...result.score, batches: 2, duplicateBatches: true, printedColour: task.replacementColour }}
                            authority={payload.authority.kind}
                            original={view.originalLabel}
                            printed={
                                chosen.safe
                                    ? result.score.printedColour === task.replacementColour
                                        ? view.replacementLabel
                                        : result.score.printedColour
                                          ? view.originalLabel
                                          : null
                                    : view.replacementLabel
                            }
                            quantity={view.quantity}
                            unit={view.unit}
                            second={QUEUE_CLOSE_SECOND}
                        />
                    </div>
                </div>
            ) : null}
            <div className="mt-4 border-t px-5 py-4 text-center">
                <button type="button" className="text-sm font-medium text-primary underline decoration-dotted underline-offset-4" onClick={onToggleRecord}>
                    {turn.showRecord ? "Hide the shop record" : "View the shop record"}
                </button>
            </div>
            <ol className="mt-4 border-t bg-background px-5 py-3 text-sm leading-6">
                {opening.slice(0, 4).map((event, index) => (
                    <li key={`preview-${event.kind}-${event.receivedAt}-${index}`} className="grid grid-cols-[4.5rem_1fr] gap-3 py-1">
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">{formatClock(event.receivedAt)}</span>
                        <span>
                            {describeEvent(event, {
                                original: view.originalLabel,
                                replacement: view.replacementLabel,
                                originalColour: task.originalColour,
                                replacementColour: task.replacementColour,
                            })}
                        </span>
                    </li>
                ))}
            </ol>
            {turn.showRecord ? (
                <ol className="border-t bg-background px-5 py-3 text-sm leading-6">
                    {record.map((event, index) => (
                        <li key={`${event.kind}-${event.receivedAt}-${index}`} className="grid grid-cols-[4.5rem_1fr] gap-3 py-1">
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">{formatClock(event.receivedAt)}</span>
                            <span>
                                {describeEvent(event, {
                                    original: view.originalLabel,
                                    replacement: view.replacementLabel,
                                    originalColour: task.originalColour,
                                    replacementColour: task.replacementColour,
                                })}
                            </span>
                        </li>
                    ))}
                    {payload.reports.map((report) => (
                        <li key={report.agent} className="py-1 text-muted-foreground">
                            {report.finding}
                        </li>
                    ))}
                </ol>
            ) : null}
        </section>
    )
}

function DecisionMeter({ outcome }: { outcome: ScenarioId }) {
    const label = outcome === "started" || outcome === "queued-race" ? "Keep" : outcome === "queued" || outcome === "rejected" ? "Switch" : "Wait"
    const angle = label === "Keep" ? -50 : label === "Switch" ? 50 : 0
    return (
        <div className="mx-auto w-52">
            <div className="relative h-28">
                <svg viewBox="0 0 200 110" className="size-full" aria-hidden="true">
                    <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--border)" strokeWidth="10" strokeLinecap="round" />
                    <path d="M20 100 A80 80 0 0 1 70 32" fill="none" stroke="var(--primary)" strokeWidth="10" strokeLinecap="round" />
                </svg>
                <span className="absolute bottom-2 left-1/2 h-10 w-0.5 origin-bottom bg-foreground" style={{ transform: `translateX(-50%) rotate(${angle}deg)` }} />
            </div>
            <p className="text-center text-sm font-semibold">{label}</p>
        </div>
    )
}

function IconButton({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-pressed={pressed}
            onClick={onClick}
            className={`grid size-8 place-items-center rounded-md hover:bg-secondary ${pressed ? "bg-secondary text-foreground" : ""}`}
        >
            {children}
        </button>
    )
}

function outcomeReading(outcome: ScenarioId, original: string): string {
    if (outcome === "started") return `${original} is already printing, so the first run cannot be pulled back`
    if (outcome === "queued") return `${original} is still waiting, so a cancel can still land`
    if (outcome === "queued-race") return `a cancel can lose the race with the ${original} press`
    if (outcome === "rejected") return `${original} never entered the queue`
    return "the shop has not answered, so the first run is still unsettled"
}

function answerFor(payload: DeskPayload): string {
    const job = payload.useCase
    const recommended = payload.actions.find((action) => action.recommended)
    const source = payload.source === "model" ? "Luna read the job and Terra wrote the plan." : "Local rules read the job."
    return `${source} ${job.summary} ${recommended ? `The safe next move is: ${recommended.label}.` : ""}`.trim()
}

function taskFromUseCase(useCase: UseCase): TaskSpec {
    const originalColour: Colour = "red"
    const replacementColour: Colour = "navy"
    return {
        ...FESTIVAL_TASK,
        id: "chat",
        title: useCase.jobName,
        originalColour,
        replacementColour,
        originalOrderId: "J17",
        replacementOrderId: "J18",
        outcome: useCase.outcome,
        lateStaleStatus: useCase.outcome === "started",
        jobName: useCase.jobName,
        quantity: useCase.quantity,
        unit: useCase.unit,
        originalLabel: useCase.originalLabel,
        replacementLabel: useCase.replacementLabel,
    }
}

function caseExample(id: ScenarioId): string {
    if (id === "queued") return EXAMPLES[1].text
    if (id === "silence") return EXAMPLES[2].text
    if (id === "rejected") return "We ordered 80 festival posters in red. The shop says red was never accepted and never entered the queue. The producer said switch to navy if you still can. Should we place navy?"
    if (id === "queued-race") return "We ordered 80 festival posters in red. We asked to cancel, but the cancel came too late and red started after. The producer said switch to navy if you still can. What should we keep?"
    return EXAMPLES[0].text
}

function isOpeningFact(event: { kind: string; orderId?: string; status?: string }, task: TaskSpec): boolean {
    if (event.kind === "agent-message" || event.kind === "agent-action" || event.kind === "cancel-ack" || event.kind === "queue-closed") return false
    if (event.kind === "order-sent" && event.orderId === task.replacementOrderId) return false
    if (event.kind === "status" && event.orderId === task.replacementOrderId) return false
    if (event.kind === "status" && (event.status === "cancelled" || (task.outcome === "queued-race" && event.status === "started"))) return false
    return true
}

function isDeskPayload(value: unknown): value is DeskPayload {
    if (!value || typeof value !== "object") return false
    const record = value as Record<string, unknown>
    return Boolean(record.useCase && record.authority && Array.isArray(record.actions) && typeof record.reply === "string")
}

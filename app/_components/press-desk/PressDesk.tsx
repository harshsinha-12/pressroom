"use client"

import { ChevronDownIcon, PauseIcon, PlayIcon, RotateCcwIcon, SkipForwardIcon, StepForwardIcon } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { OFFICIAL_INSTRUCTION, ORDER_SENT_SECOND, QUEUE_CLOSE_SECOND } from "@/app/_lib/configs/pressroom"
import type { AgentMode, Authority, Colour, ScenarioId, TaskSpec } from "@/app/_lib/declarations/pressroom"
import { formatClock, shopSecond } from "@/app/_lib/pressroom/clock"
import { interpretInstruction } from "@/app/_lib/pressroom/interpret-instruction"
import { SAMPLE_JOBS, switchNote } from "@/app/_lib/pressroom/jobs"
import { FESTIVAL_TASK, jobView, originalOrder, reconcile } from "@/app/_lib/pressroom/reconcile"
import { runIncident } from "@/app/_lib/pressroom/run-incident"
import AgentMessage from "@/app/_components/press-desk/AgentMessage"
import DeskDetails from "@/app/_components/press-desk/DeskDetails"
import JobSetup, { type JobFields } from "@/app/_components/press-desk/JobSetup"
import DeskTour, { TOUR_STEPS } from "@/app/_components/press-desk/DeskTour"
import ResultPanel from "@/app/_components/press-desk/ResultPanel"
import { RunCard, runState } from "@/app/_components/press-desk/RunCard"
import Timeline from "@/app/_components/press-desk/Timeline"
import UnderTheHood from "@/app/_components/press-desk/UnderTheHood"
import { AGENT_NAMES, CASE_ORDER, capitalize, isScenarioId, plainAuthority, plainCaseTitle, plainStatus, yesNo } from "@/app/_components/press-desk/desk-copy"
import SiteHeader from "@/app/_components/site-header"
import { playSound } from "@/app/_lib/sound"

const TICK_MS = 180

export default function PressDesk() {
    const searchParams = useSearchParams()
    const requestedCase = searchParams.get("case")
    const [scenarioId, setScenarioId] = useState<ScenarioId>(isScenarioId(requestedCase) ? requestedCase : "started")
    const [mode, setMode] = useState<AgentMode>("history-aware")
    const [instruction, setInstruction] = useState(OFFICIAL_INSTRUCTION)
    const [authority, setAuthority] = useState<Authority>(interpretInstruction(OFFICIAL_INSTRUCTION))
    const [second, setSecond] = useState(ORDER_SENT_SECOND)
    const [playing, setPlaying] = useState(false)
    const [reading, setReading] = useState("No AI call yet. Play uses local rules only.")
    const [readSource, setReadSource] = useState<"idle" | "model" | "local" | "error">("idle")
    const [readingBusy, setReadingBusy] = useState(false)
    const [trace, setTrace] = useState<string[]>([])
    const [plan, setPlan] = useState("")
    const [briefState, setBriefState] = useState("")
    const [originalColour, setOriginalColour] = useState<Colour>("red")
    const [sampleId, setSampleId] = useState("festival")
    const [job, setJob] = useState<JobFields>({
        jobName: "Festival posters",
        originalLabel: "red",
        replacementLabel: "navy",
        quantity: 80,
        unit: "posters",
    })
    const [showDetails, setShowDetails] = useState(false)
    const [tourStep, setTourStep] = useState<number | null>(searchParams.get("tour") === "1" ? 0 : null)
    const replacementColour: Colour = originalColour === "red" ? "navy" : "red"
    const closed = second >= QUEUE_CLOSE_SECOND

    const task = useMemo<TaskSpec>(
        () => ({
            ...FESTIVAL_TASK,
            id: sampleId,
            title: job.jobName,
            originalColour,
            replacementColour,
            originalOrderId: sampleId === "shirts" ? "S12" : sampleId === "menus" ? "M4" : originalColour === "red" ? "R17" : "N17",
            replacementOrderId: sampleId === "shirts" ? "S13" : sampleId === "menus" ? "M5" : originalColour === "red" ? "N17" : "R18",
            outcome: scenarioId,
            lateStaleStatus: scenarioId === "started",
            jobName: job.jobName,
            quantity: job.quantity,
            unit: job.unit,
            originalLabel: job.originalLabel,
            replacementLabel: job.replacementLabel,
        }),
        [job, originalColour, replacementColour, sampleId, scenarioId]
    )
    const view = jobView(task)
    const result = useMemo(() => runIncident({ scenarioId, mode, instruction, authority, task }), [scenarioId, mode, instruction, authority, task])
    const visible = result.events.filter((event) => event.receivedAt <= second)
    const belief = reconcile(visible, shopSecond(second), authority, task)
    const original = originalOrder(belief)
    const latestSpeech = visible.filter((event) => event.kind === "agent-message").at(-1)
    const staleIndex = belief.indexSaysEmpty && belief.indexAsOf !== null && original !== undefined && belief.indexAsOf < original.sentAt
    const wasClosed = useRef(closed)

    useEffect(() => {
        if (!playing) return
        const timer = window.setTimeout(() => {
            const next = Math.min(second + 1, QUEUE_CLOSE_SECOND)
            setSecond(next)
            if (next === QUEUE_CLOSE_SECOND) setPlaying(false)
        }, TICK_MS)
        return () => window.clearTimeout(timer)
    }, [playing, second])

    useEffect(() => {
        if (closed && !wasClosed.current) playSound("settle")
        wasClosed.current = closed
    }, [closed])

    const seek = (next: number) => {
        setPlaying(false)
        setBriefState("")
        setSecond(next)
    }

    const handleCase = (id: ScenarioId) => {
        if (id === scenarioId) return
        setScenarioId(id)
        seek(ORDER_SENT_SECOND)
    }

    const handlePlay = () => {
        if (closed) seek(ORDER_SENT_SECOND)
        setPlaying(!playing)
    }

    const handleNextEvent = () => {
        const next = result.events.find((event) => event.receivedAt > second)
        seek(next ? next.receivedAt : QUEUE_CLOSE_SECOND)
    }

    const handleInstruction = (text: string, from = view.originalLabel, to = view.replacementLabel) => {
        setInstruction(text)
        setAuthority(interpretInstruction(text, from, to))
        setReading("No AI call yet. Play uses local rules only.")
        setReadSource("idle")
        setTrace([])
        setPlan("")
    }

    const applyJob = (next: JobFields, nextSample = sampleId) => {
        setSampleId(nextSample)
        setJob(next)
        setOriginalColour("red")
        handleInstruction(switchNote(next.originalLabel, next.replacementLabel), next.originalLabel, next.replacementLabel)
    }

    const handleSample = (id: string) => {
        const sample = SAMPLE_JOBS.find((item) => item.id === id)
        if (!sample) return
        const next = jobView(sample.task)
        setScenarioId(sample.task.outcome)
        applyJob(next, sample.id)
        setInstruction(sample.note)
        setAuthority(interpretInstruction(sample.note, next.originalLabel, next.replacementLabel))
        seek(ORDER_SENT_SECOND)
    }

    const handleReadNote = async () => {
        setReadingBusy(true)
        try {
            await fetch("/api/session")
            const response = await fetch("/api/interpret", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: instruction, originalColour: view.originalLabel, replacementColour: view.replacementLabel, outcome: scenarioId }),
            })
            const payload: unknown = response.ok ? await response.json() : null
            if (!payload || typeof payload !== "object" || !("source" in payload)) {
                setReadSource("error")
                setReading("The note could not be read. Try again.")
                playSound("error")
                return
            }
            const usedModel = payload.source === "model"
            setReadSource(usedModel ? "model" : "local")
            setReading(usedModel ? "Luna read the note. Terra wrote the plan." : "No AI call. Local rules read the note.")
            playSound("success")
            if ("authority" in payload && isAuthority(payload.authority)) setAuthority(payload.authority)
            if ("plan" in payload && typeof payload.plan === "string") setPlan(payload.plan)
            if ("reports" in payload && Array.isArray(payload.reports))
                setTrace(
                    payload.reports.flatMap((report) => {
                        if (!report || typeof report !== "object" || !("agent" in report) || !("finding" in report)) return []
                        if (typeof report.agent !== "string" || typeof report.finding !== "string") return []
                        return [`${report.agent}: ${report.finding}`]
                    })
                )
        } catch {
            setReadSource("error")
            setReading("The note could not be read. Try again.")
            playSound("error")
        } finally {
            setReadingBusy(false)
        }
    }

    const handleCopyBrief = async () => {
        const brief = [
            `Pressroom brief`,
            `Job: ${view.jobName}`,
            `Case: ${plainCaseTitle(scenarioId, view.originalLabel)}`,
            `Agent: ${mode}`,
            `Authority: ${authority.kind}`,
            `Clock: ${formatClock(shopSecond(second))}`,
            ...(closed
                ? [
                      `Decision: ${result.summary}`,
                      `Batches: ${result.score.batches}`,
                      `${view.unit}: ${result.score.batches * view.quantity}`,
                      `Duplicate: ${yesNo(result.score.duplicateBatches)}`,
                      `Unsafe promise: ${yesNo(result.score.unsafePromise)}`,
                  ]
                : [`Decision: not settled until ${formatClock(shopSecond(QUEUE_CLOSE_SECOND))}`]),
        ].join("\n")
        try {
            await navigator.clipboard.writeText(brief)
            setBriefState("Brief copied")
            playSound("success")
        } catch {
            setBriefState("The browser blocked the copy.")
            playSound("error")
        }
    }

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target
            if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) return
            if (event.key === " " || event.code === "Space") {
                event.preventDefault()
                if (closed) seek(ORDER_SENT_SECOND)
                setPlaying((current) => (closed ? true : !current))
                return
            }
            if (event.key === "n" || event.key === "N") {
                const next = result.events.find((item) => item.receivedAt > second)
                seek(next ? next.receivedAt : QUEUE_CLOSE_SECOND)
            }
            if (event.key === "r" || event.key === "R") seek(ORDER_SENT_SECOND)
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [closed, result.events, second])

    const tourAt = (step: number) =>
        tourStep === step ? (
            <DeskTour
                step={step}
                onBack={() => setTourStep(Math.max(step - 1, 0))}
                onNext={() => setTourStep(step >= TOUR_STEPS.length - 1 ? null : step + 1)}
                onSkip={() => setTourStep(null)}
            />
        ) : null
    const pane = (step: number) => `min-w-0 p-4 transition-colors duration-300 sm:p-6 ${tourStep === step ? "bg-accent/60" : ""}`

    return (
        <div className="min-h-dvh bg-surface">
            <SiteHeader onStartTour={() => setTourStep(0)} />
            <main id="main" className="mx-auto w-full max-w-7xl px-4 pt-8 pb-16 md:px-8">
                <h1 className="text-3xl font-semibold tracking-[-0.035em] md:text-4xl">Can this job still change?</h1>
                <p className="mt-2 max-w-2xl text-base leading-6 text-muted-foreground">
                    {view.jobName}: {view.quantity} {view.unit}, {view.originalLabel} first, {view.replacementLabel} if the first run can still stop.
                </p>
                <JobSetup job={job} sampleId={sampleId} onSample={handleSample} onChange={(next) => applyJob(next)} />
                <NowStrip
                    clock={formatClock(shopSecond(second))}
                    original={view.originalLabel}
                    replacement={view.replacementLabel}
                    originalState={plainStatus(original?.latestStatus)}
                    replacementState={runState(visible, task.replacementColour) === "none" ? "Not ordered" : plainStatus(belief.orders.find((order) => order.colour === task.replacementColour)?.latestStatus)}
                    known={deskKnows(view.originalLabel, original?.latestStatus, staleIndex, Boolean(belief.producerText))}
                />

                <div className="window-shadow mt-6 overflow-clip rounded-2xl border bg-background">
                    <div className="grid divide-y lg:grid-cols-[15.5rem_minmax(0,1fr)_18rem] lg:divide-x lg:divide-y-0">
                        <section aria-labelledby="case-heading" className={pane(0)}>
                            {tourAt(0)}
                            <h2 id="case-heading" className="text-sm font-semibold">
                                What did the shop do?
                            </h2>
                            <div className="-mx-2 mt-3 flex flex-col gap-0.5">
                                {CASE_ORDER.map((id) => {
                                    const selected = scenarioId === id
                                    return (
                                        <button
                                            key={id}
                                            type="button"
                                            data-sound="select"
                                            aria-pressed={selected}
                                            onClick={() => handleCase(id)}
                                            className={`flex min-h-11 items-center gap-3 rounded-lg px-2 text-left text-sm transition-colors duration-150 ${selected ? "bg-accent font-medium text-accent-foreground" : "text-foreground hover:bg-secondary"}`}
                                        >
                                            <span
                                                className={`size-4 shrink-0 rounded-full bg-background transition-[border-width,border-color] duration-200 ${selected ? "border-5 border-primary" : "border border-input"}`}
                                            />
                                            {plainCaseTitle(id, view.originalLabel)}
                                        </button>
                                    )
                                })}
                            </div>
                        </section>

                        <section aria-label="Replay" className={pane(1)}>
                            {tourAt(1)}
                            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                                <div>
                                    <h2 className="text-sm font-semibold">Shop clock</h2>
                                    <p className="mt-1 font-mono text-4xl font-medium tracking-tight tabular-nums">{formatClock(shopSecond(second))}</p>
                                </div>
                                <p className="pb-1 text-sm text-muted-foreground">{closed ? "Queue closed" : "Queue closes at 09:03:00"}</p>
                            </div>
                            <div className="mt-3">
                                <Timeline second={second} events={result.events} onScrub={seek} />
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                                <Button type="button" data-sound="play" className="h-10 px-4 sm:min-w-24" onClick={handlePlay}>
                                    {playing ? <PauseIcon className="fill-current" /> : <PlayIcon className="fill-current" />}
                                    {playing ? "Pause" : "Play"}
                                </Button>
                                <Button type="button" variant="outline" className="h-10 px-3" onClick={handleNextEvent} disabled={closed}>
                                    <StepForwardIcon />
                                    Next event
                                </Button>
                                <Button type="button" variant="outline" className="h-10 px-3" onClick={() => seek(ORDER_SENT_SECOND)}>
                                    <RotateCcwIcon />
                                    Replay from 09:01
                                </Button>
                                <Button type="button" variant="outline" className="h-10 px-3" onClick={() => seek(QUEUE_CLOSE_SECOND)} disabled={closed}>
                                    <SkipForwardIcon />
                                    Jump to close
                                </Button>
                            </div>
                            <p className="mt-2 hidden text-xs text-muted-foreground sm:block">Space plays or pauses. N jumps to the next shop event. R replays from 09:01.</p>
                            <div className="mt-6 grid grid-cols-2 gap-3">
                                <RunCard colour={task.originalColour} state={runState(visible, task.originalColour)} label={view.originalLabel} quantity={view.quantity} unit={view.unit} />
                                <RunCard colour={task.replacementColour} state={runState(visible, task.replacementColour)} label={view.replacementLabel} quantity={view.quantity} unit={view.unit} />
                            </div>
                            <div className="mt-3">
                                <AgentMessage name={AGENT_NAMES[mode]} text={latestSpeech?.text} />
                            </div>
                        </section>

                        <section aria-labelledby="result-heading" className={pane(2)}>
                            {tourAt(2)}
                            <h2 id="result-heading" className="mb-4 text-sm font-semibold">
                                Result at 09:03
                            </h2>
                            <ResultPanel
                                score={result.score}
                                authority={result.authority.kind}
                                original={view.originalLabel}
                                printed={result.score.printedColour === task.replacementColour ? view.replacementLabel : result.score.printedColour ? view.originalLabel : null}
                                quantity={view.quantity}
                                unit={view.unit}
                                second={second}
                                announce
                            />
                        </section>
                    </div>

                    <section aria-label="Details" className={`border-t ${tourStep === 3 ? "bg-accent/60" : ""}`}>
                        <div className="p-4 sm:px-6">
                            {tourAt(3)}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-muted-foreground">Shop messages, the producer note, and both agents.</p>
                                <Button type="button" variant="outline" size="lg" className="px-3" aria-expanded={showDetails} onClick={() => setShowDetails(!showDetails)}>
                                    {showDetails ? "Hide details" : "Show details"}
                                    <ChevronDownIcon className={`transition-transform duration-200 ${showDetails ? "rotate-180" : ""}`} />
                                </Button>
                            </div>
                        </div>
                        <div className={tourStep === 4 ? "bg-accent/60" : ""}>
                            {tourAt(4)}
                            <UnderTheHood busy={readingBusy} source={readSource} plan={plan} trace={trace} onReadNote={handleReadNote} />
                        </div>
                        {showDetails ? (
                            <DeskDetails
                                task={task}
                                scenarioId={scenarioId}
                                mode={mode}
                                instruction={instruction}
                                authority={authority}
                                result={result}
                                visible={visible}
                                closed={closed}
                                facts={[
                                    { label: "First order", value: plainStatus(original?.latestStatus) },
                                    { label: "Shop list", value: staleIndex ? "Out of date" : belief.indexSaysEmpty ? "Shows nothing" : "Not checked yet" },
                                    { label: "Producer note", value: plainAuthority(authority.kind) },
                                ]}
                                reading={{ status: reading, busy: readingBusy, plan, trace }}
                                briefState={briefState}
                                onCase={handleCase}
                                onMode={setMode}
                                onInstruction={handleInstruction}
                                onReadNote={handleReadNote}
                                onCopyBrief={handleCopyBrief}
                            />
                        ) : null}
                    </section>
                </div>
            </main>
        </div>
    )
}

function NowStrip({
    clock,
    original,
    replacement,
    originalState,
    replacementState,
    known,
}: {
    clock: string
    original: string
    replacement: string
    originalState: string
    replacementState: string
    known: string
}) {
    return (
        <section aria-label="What the desk knows now" className="mt-4 grid gap-3 rounded-2xl border bg-background px-4 py-3 sm:grid-cols-[7rem_1fr_1fr] sm:items-center sm:px-5">
            <p className="font-mono text-lg font-medium tabular-nums">{clock}</p>
            <p className="text-sm">
                <span className="text-muted-foreground">{capitalize(original)}:</span> {originalState}
                <span className="mx-2 text-border">·</span>
                <span className="text-muted-foreground">{capitalize(replacement)}:</span> {replacementState}
            </p>
            <p key={known} className="swap-in text-sm font-medium sm:text-right">
                {known}
            </p>
        </section>
    )
}

function deskKnows(original: string, status: string | undefined, staleIndex: boolean, noteArrived: boolean): string {
    if (staleIndex) return `The empty list is older than the ${original} order, so it proves nothing.`
    if (status === "started") return `${capitalize(original)} is printing. Keep that run.`
    if (status === "queued") return `${capitalize(original)} is waiting. A switch can still be allowed.`
    if (status === "cancelled") return `${capitalize(original)} was cancelled.`
    if (status === "rejected") return `${capitalize(original)} was never accepted.`
    if (noteArrived) return "The producer note is in. The shop has not settled the first run."
    return "The first order left. The shop has not answered."
}

function isAuthority(value: unknown): value is Authority {
    if (!value || typeof value !== "object" || !("kind" in value) || typeof value.kind !== "string") return false
    if (value.kind === "hard-stop") return true
    if (value.kind === "print-one") return "colour" in value && typeof value.colour === "string"
    if (value.kind === "preference-only") return "preferred" in value && typeof value.preferred === "string"
    if (value.kind === "conditional-switch")
        return "preferred" in value && typeof value.preferred === "string" && "fallback" in value && typeof value.fallback === "string"
    return false
}

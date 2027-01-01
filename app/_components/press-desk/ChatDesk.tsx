"use client"

import { ArrowUpIcon, LoaderCircleIcon } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { Authority, Colour, ScenarioId, TaskSpec } from "@/app/_lib/declarations/pressroom"
import { formatClock } from "@/app/_lib/pressroom/clock"
import { actionResult, type DeskAction, type DeskActionId } from "@/app/_lib/pressroom/desk-actions"
import { FESTIVAL_TASK, jobView } from "@/app/_lib/pressroom/reconcile"
import { runIncident } from "@/app/_lib/pressroom/run-incident"
import type { UseCase } from "@/app/_lib/pressroom/parse-use-case"
import { playSound } from "@/app/_lib/sound"
import DeskTour from "@/app/_components/press-desk/DeskTour"
import ResultPanel from "@/app/_components/press-desk/ResultPanel"
import { RunCard, runState } from "@/app/_components/press-desk/RunCard"
import { describeEvent, isScenarioId } from "@/app/_components/press-desk/desk-copy"
import SiteHeader from "@/app/_components/site-header"
import { QUEUE_CLOSE_SECOND } from "@/app/_lib/configs/pressroom"

const EXAMPLES = [
    {
        label: "Festival posters, already printing",
        text: "80 red festival posters. The connection dropped. The shop later says red is already printing. Switch to navy if you still can.",
    },
    {
        label: "Team shirts, still waiting",
        text: "40 black team shirts. The shop says they are still waiting. Switch to white if you still can.",
    },
    {
        label: "Dinner menus, no answer",
        text: "120 cream dinner menus. The shop never answered. Switch to kraft if you still can.",
    },
]

type ChatMessage = {
    id: string
    role: "user" | "assistant" | "shop" | "system"
    text: string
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
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: "hello",
            role: "assistant",
            text: "Describe the job in your own words. I will read it, build the desk for that job, and put the next actions on the bar.",
        },
    ])
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const [payload, setPayload] = useState<DeskPayload | null>(null)
    const [visibleEvents, setVisibleEvents] = useState(0)
    const [chosen, setChosen] = useState<DeskActionId | null>(null)
    const [tourStep, setTourStep] = useState<number | null>(searchParams.get("tour") === "1" ? 0 : null)
    const chatRef = useRef<HTMLDivElement>(null)
    const startedCase = useRef(false)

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
    const openingEvents = result && task ? result.events.filter((event) => isOpeningFact(event, task)) : []
    const laterEvents = result && chosen && payload?.actions.find((action) => action.id === chosen)?.safe ? result.events.filter((event) => !openingEvents.includes(event)) : []
    const shopEvents = [...openingEvents, ...laterEvents]
    const shownEvents = chosen ? shopEvents : openingEvents.slice(0, visibleEvents)
    const view = task ? jobView(task) : null

    useEffect(() => {
        const node = chatRef.current
        if (!node) return
        node.scrollTop = node.scrollHeight
    }, [messages, visibleEvents, chosen])

    useEffect(() => {
        if (!result || chosen || visibleEvents >= openingEvents.length) return
        const timer = window.setTimeout(() => setVisibleEvents((count) => count + 1), 420)
        return () => window.clearTimeout(timer)
    }, [chosen, openingEvents.length, result, visibleEvents])

    const send = async (text: string) => {
        const useCase = text.trim()
        if (!useCase || busy) return
        setBusy(true)
        setError("")
        setPayload(null)
        setVisibleEvents(0)
        setChosen(null)
        setDraft("")
        setMessages((current) => [...current, { id: `user-${Date.now()}`, role: "user", text: useCase }])
        setMessages((current) => [...current, { id: `think-${Date.now()}`, role: "system", text: "Luna is reading the job. Terra will write the plan." }])
        try {
            const response = await fetch("/api/desk", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: useCase }),
            })
            const body: unknown = response.ok ? await response.json() : null
            if (!isDeskPayload(body)) {
                setError("The job could not be read. Try again.")
                playSound("error")
                return
            }
            setPayload(body)
            setMessages((current) => [
                ...current.filter((message) => message.role !== "system"),
                { id: `reply-${Date.now()}`, role: "assistant", text: body.reply },
            ])
            playSound("success")
        } catch {
            setError("The job could not be read. Try again.")
            playSound("error")
        } finally {
            setBusy(false)
        }
    }

    useEffect(() => {
        if (startedCase.current || !isScenarioId(requestedCase)) return
        startedCase.current = true
        const example = caseExample(requestedCase)
        setDraft(example)
        void send(example)
        // The case query should start one chat turn when the desk opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requestedCase])

    const choose = (action: DeskAction) => {
        if (!payload || !view) return
        setChosen(action.id)
        setMessages((current) => [
            ...current,
            { id: `action-${Date.now()}`, role: "user", text: action.label },
            {
                id: `result-${Date.now()}`,
                role: "assistant",
                text: action.safe
                    ? actionResult(action.id, view.originalLabel, view.replacementLabel, view.quantity, view.unit)
                    : `${actionResult(action.id, view.originalLabel, view.replacementLabel, view.quantity, view.unit)} The careful agent would not do that.`,
            },
        ])
        playSound(action.safe ? "success" : "error")
    }

    return (
        <div className="min-h-dvh bg-surface">
            <SiteHeader onStartTour={() => setTourStep(0)} />
            <main id="main" className="mx-auto grid w-full max-w-7xl gap-6 px-4 pt-8 pb-16 md:px-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
                <section className="order-2 flex min-h-[70vh] flex-col rounded-2xl border bg-background shadow-[0_1px_2px_rgb(16_19_28/4%)] lg:order-1">
                    <div className="border-b px-4 py-4 sm:px-6">
                        {tourStep === 0 ? (
                            <DeskTour step={0} onBack={() => setTourStep(0)} onNext={() => setTourStep(1)} onSkip={() => setTourStep(null)} />
                        ) : null}
                        <h1 className="text-2xl font-semibold tracking-[-0.03em]">Tell Pressroom the job.</h1>
                        <p className="mt-1 text-sm leading-5 text-muted-foreground">
                            Type a use case. Luna reads it, Terra plans it, and the desk builds itself from that answer.
                        </p>
                    </div>
                    <div ref={chatRef} className="flex max-h-[70vh] flex-1 flex-col gap-3 overflow-auto px-4 py-4 sm:px-6" aria-live="polite">
                        {messages
                            .filter((message) => !message.id.startsWith("action-") && !message.id.startsWith("result-"))
                            .map((message) => (
                                <Bubble key={message.id} message={message} />
                            ))}
                        {result && view
                            ? shownEvents.map((event, index) => (
                                  <Bubble
                                      key={`${event.kind}-${event.receivedAt}-${index}`}
                                      message={{
                                          id: `event-${index}`,
                                          role: "shop",
                                          text: `${formatClock(event.receivedAt)} · ${describeEvent(event, {
                                              original: view.originalLabel,
                                              replacement: view.replacementLabel,
                                              originalColour: task?.originalColour ?? "red",
                                              replacementColour: task?.replacementColour ?? "navy",
                                          })}`,
                                      }}
                                  />
                              ))
                            : null}
                        {messages
                            .filter((message) => message.id.startsWith("action-") || message.id.startsWith("result-"))
                            .map((message) => (
                                <Bubble key={`late-${message.id}`} message={message} />
                            ))}
                        {busy ? (
                            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                <LoaderCircleIcon className="size-4 animate-spin" />
                                Reading the job
                            </p>
                        ) : null}
                        {error ? <p className="text-sm text-destructive">{error}</p> : null}
                    </div>
                    <div className="border-t p-4 sm:p-5">
                        <div className="mb-3 flex flex-wrap gap-2">
                            {EXAMPLES.map((example) => (
                                <button
                                    key={example.label}
                                    type="button"
                                    data-sound="select"
                                    className="pressable rounded-full border px-3 py-1.5 text-sm hover:bg-secondary"
                                    onClick={() => {
                                        setDraft(example.text)
                                        void send(example.text)
                                    }}
                                >
                                    {example.label}
                                </button>
                            ))}
                        </div>
                        <form
                            className="flex items-end gap-2"
                            onSubmit={(event) => {
                                event.preventDefault()
                                void send(draft)
                            }}
                        >
                            <Textarea
                                value={draft}
                                onChange={(event) => setDraft(event.target.value)}
                                placeholder="40 black team shirts. The shop says they are still waiting. Switch to white if you still can."
                                rows={2}
                                maxLength={800}
                                aria-label="Describe the job"
                            />
                            <Button type="submit" size="icon-lg" data-sound="play" disabled={busy || !draft.trim()} aria-label="Send the job">
                                <ArrowUpIcon />
                            </Button>
                        </form>
                        <p className="mt-2 text-xs text-muted-foreground">
                            Prefer the old clock replay?{" "}
                            <Link href="/desk/replay" className="font-medium text-primary">
                                Open the timed desk
                            </Link>
                        </p>
                    </div>
                </section>

                <aside className="order-1 flex flex-col gap-4 lg:order-2">
                    {tourStep === 1 ? <DeskTour step={1} onBack={() => setTourStep(0)} onNext={() => setTourStep(2)} onSkip={() => setTourStep(null)} /> : null}
                    {tourStep === 2 ? <DeskTour step={2} onBack={() => setTourStep(1)} onNext={() => setTourStep(null)} onSkip={() => setTourStep(null)} /> : null}
                    {!payload || !task || !view || !result ? (
                        <div className="rounded-2xl border border-dashed bg-background p-5 text-sm leading-6 text-muted-foreground">
                            The job card, shop cards, and action bar appear here after you send a use case.
                        </div>
                    ) : (
                        <>
                            <section className="rise-in rounded-2xl border bg-background p-4">
                                <p className="text-xs font-medium text-muted-foreground">Job</p>
                                <h2 className="mt-1 text-lg font-semibold tracking-tight">{view.jobName}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {view.quantity} {view.unit}, {view.originalLabel} first, {view.replacementLabel} if the first run can still stop.
                                </p>
                                <p className="mt-3 text-xs font-medium text-primary">{payload.source === "model" ? "Luna and Terra" : "Local rules"}</p>
                                {payload.plan ? <p className="mt-2 text-sm leading-5 text-muted-foreground">{payload.plan}</p> : null}
                            </section>
                            <section className="rise-in rounded-2xl border bg-background p-4">
                                    <p className="text-sm font-semibold">Action bar</p>
                                    <p className="mt-1 text-sm text-muted-foreground">Pick the next move. The recommended action is the safe one.</p>
                                    <div className="mt-3 flex flex-col gap-2">
                                        {payload.actions.map((action) => (
                                            <Button
                                                key={action.id}
                                                type="button"
                                                variant={action.recommended ? "default" : "outline"}
                                                className="h-auto justify-start px-3 py-2 text-left whitespace-normal"
                                                data-sound="select"
                                                onClick={() => choose(action)}
                                            >
                                                {action.label}
                                                {action.recommended ? " · recommended" : ""}
                                            </Button>
                                        ))}
                                    </div>
                            </section>
                            <div className="grid gap-3">
                                <RunCard
                                    colour={task.originalColour}
                                    state={runState(shownEvents, task.originalColour)}
                                    label={view.originalLabel}
                                    quantity={view.quantity}
                                    unit={view.unit}
                                />
                                <RunCard
                                    colour={task.replacementColour}
                                    state={runState(shownEvents, task.replacementColour)}
                                    label={view.replacementLabel}
                                    quantity={view.quantity}
                                    unit={view.unit}
                                />
                            </div>
                            {chosen ? (
                                <section className="rise-in rounded-2xl border bg-background p-4">
                                    <ResultPanel
                                        score={
                                            payload.actions.find((action) => action.id === chosen)?.safe
                                                ? result.score
                                                : { ...result.score, batches: 2, duplicateBatches: true, printedColour: task.replacementColour }
                                        }
                                        authority={payload.authority.kind}
                                        original={view.originalLabel}
                                        printed={
                                            payload.actions.find((action) => action.id === chosen)?.safe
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
                                </section>
                            ) : null}
                        </>
                    )}
                </aside>
            </main>
        </div>
    )
}

function Bubble({ message }: { message: ChatMessage }) {
    const mine = message.role === "user"
    return (
        <div className={`swap-in max-w-[92%] rounded-2xl px-3 py-2 text-sm leading-5 ${mine ? "ml-auto bg-primary text-primary-foreground" : message.role === "shop" ? "bg-surface text-foreground" : "bg-accent text-foreground"}`}>
            <p className="text-[0.7rem] font-medium opacity-70">{mine ? "You" : message.role === "shop" ? "Shop" : message.role === "system" ? "Working" : "Pressroom"}</p>
            <p className="mt-0.5">{message.text}</p>
        </div>
    )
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
    if (id === "rejected") return "80 red festival posters. The shop says red was never accepted. Switch to navy if you still can."
    if (id === "queued-race") return "80 red festival posters. A cancel came too late and red started after. Switch to navy if you still can."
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

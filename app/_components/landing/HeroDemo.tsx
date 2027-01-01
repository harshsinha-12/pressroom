"use client"

import { PauseIcon, PlayIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { QUEUE_CLOSE_SECOND } from "@/app/_lib/configs/pressroom"
import type { ScenarioId } from "@/app/_lib/declarations/pressroom"
import { formatClock, shopSecond } from "@/app/_lib/pressroom/clock"
import { LANDING_CASES, officialRun } from "@/app/_components/landing/runs"
import AgentMessage from "@/app/_components/press-desk/AgentMessage"
import ResultPanel from "@/app/_components/press-desk/ResultPanel"
import { RunCard, runState } from "@/app/_components/press-desk/RunCard"
import Timeline from "@/app/_components/press-desk/Timeline"
import { AGENT_NAMES, CASE_ORDER } from "@/app/_components/press-desk/desk-copy"

const TICK_MS = 170
const HOLD_MS = 3800
/** Just before the producer note lands, so each loop opens on the part that matters. */
const LOOP_START = 76
/** Just before the shop answers, so the press starts soon after the page loads. */
const FIRST_FRAME = 94

const RUNS = new Map(CASE_ORDER.map((id) => [id, officialRun(id)]))

export default function HeroDemo() {
    const ref = useRef<HTMLDivElement>(null)
    const [scenarioId, setScenarioId] = useState<ScenarioId>("started")
    const [second, setSecond] = useState(FIRST_FRAME)
    const [playing, setPlaying] = useState(true)
    const [inView, setInView] = useState(false)
    const run = RUNS.get(scenarioId) ?? officialRun(scenarioId)
    const visible = run.events.filter((event) => event.receivedAt <= second)
    const speech = visible.filter((event) => event.kind === "agent-message").at(-1)

    useEffect(() => {
        const node = ref.current
        if (!node) return
        let reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        const observer = new IntersectionObserver(
            ([entry]) => {
                setInView(entry?.isIntersecting ?? false)
                if (!reduceMotion) return
                reduceMotion = false
                setPlaying(false)
                setSecond(QUEUE_CLOSE_SECOND)
            },
            { threshold: 0.1 }
        )
        observer.observe(node)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        if (!playing || !inView) return
        const closed = second >= QUEUE_CLOSE_SECOND
        const timer = window.setTimeout(
            () => {
                if (!closed) {
                    setSecond(second + 1)
                    return
                }
                setScenarioId(CASE_ORDER[(CASE_ORDER.indexOf(scenarioId) + 1) % CASE_ORDER.length])
                setSecond(LOOP_START)
            },
            closed ? HOLD_MS : TICK_MS
        )
        return () => window.clearTimeout(timer)
    }, [playing, inView, second, scenarioId])

    const handleCase = (id: ScenarioId) => {
        setScenarioId(id)
        setSecond(LOOP_START)
        setPlaying(true)
    }

    return (
        <div ref={ref} className="window-shadow overflow-clip rounded-2xl border bg-background text-left" role="group" aria-label="Live replay of the desk">
            <div className="flex h-12 items-center justify-between gap-3 border-b px-3 sm:px-4">
                <p className="flex items-center gap-2 text-sm font-medium">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-safe-soft px-2 py-0.5 text-xs font-medium text-safe">
                        <span className="size-1.5 rounded-full bg-safe pulse-dot" />
                        Live
                    </span>
                    Festival posters <span className="ml-1 font-normal text-muted-foreground max-sm:hidden">Order R17</span>
                </p>
                <div className="flex items-center gap-3">
                    <span className="font-mono text-sm tabular-nums">{formatClock(shopSecond(second))}</span>
                    <Button type="button" variant="outline" size="icon" data-sound="play" aria-label={playing ? "Pause the replay" : "Play the replay"} onClick={() => setPlaying(!playing)}>
                        {playing ? <PauseIcon className="fill-current" /> : <PlayIcon className="fill-current" />}
                    </Button>
                </div>
            </div>
            <div className="grid md:grid-cols-[minmax(0,1fr)_15.5rem] lg:grid-cols-[13rem_minmax(0,1fr)_17rem]">
                <div className="flex flex-wrap gap-1 border-b p-3 md:col-span-2 lg:col-span-1 lg:flex-col lg:border-r lg:border-b-0">
                    {LANDING_CASES.map((item) => {
                        const selected = item.id === scenarioId
                        return (
                            <button
                                key={item.id}
                                type="button"
                                data-sound="select"
                                aria-pressed={selected}
                                onClick={() => handleCase(item.id)}
                                className={`min-h-9 rounded-lg px-2.5 text-left text-[0.8125rem] transition-colors duration-200 lg:min-h-10 lg:text-sm ${selected ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
                            >
                                {item.title}
                            </button>
                        )
                    })}
                </div>
                <div className="flex min-w-0 flex-col gap-3 p-3 sm:p-5">
                    <Timeline second={second} events={run.events} />
                    <div className="mt-1 grid grid-cols-2 gap-3">
                        <RunCard colour="red" state={runState(visible, "red")} label="red" quantity={80} unit="posters" />
                        <RunCard colour="navy" state={runState(visible, "navy")} label="navy" quantity={80} unit="posters" />
                    </div>
                    <AgentMessage name={AGENT_NAMES["history-aware"]} text={speech?.text} />
                </div>
                <div className="border-t bg-surface p-4 sm:p-5 md:border-t-0 md:border-l">
                    <ResultPanel score={run.score} authority={run.authority.kind} original="red" printed={run.score.printedColour} quantity={80} unit="posters" second={second} />
                </div>
            </div>
        </div>
    )
}

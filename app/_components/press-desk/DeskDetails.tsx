"use client"

import { CopyIcon, LoaderCircleIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { HARD_STOP_INSTRUCTION } from "@/app/_lib/configs/pressroom"
import { AGENT_MODES } from "@/app/_lib/declarations/pressroom"
import type { AgentMode, Authority, Colour, IncidentResult, ScenarioId, ShopEvent, TaskSpec } from "@/app/_lib/declarations/pressroom"
import { formatClock } from "@/app/_lib/pressroom/clock"
import { FESTIVAL_TASK, jobView } from "@/app/_lib/pressroom/reconcile"
import { runIncident } from "@/app/_lib/pressroom/run-incident"
import { AGENT_NAMES, CASE_ORDER, authorityHelp, describeEvent, plainCaseTitle, yesNo } from "@/app/_components/press-desk/desk-copy"

const COLOUR_ITEMS: { value: Colour; label: string }[] = [
    { value: "red", label: "Red" },
    { value: "navy", label: "Navy" },
]

const OUTCOME_ITEMS: { value: ScenarioId; label: string }[] = [
    { value: "started", label: "Started" },
    { value: "queued", label: "Queued" },
    { value: "queued-race", label: "Cancel loses the race" },
    { value: "rejected", label: "Rejected" },
    { value: "silence", label: "Silent" },
]

function wordings(original: string, replacement: string) {
    return [
        { label: "Switch if you still can", text: `Switch to ${replacement} if you still can. If ${original} has started, keep it. We can only afford one run.` },
        { label: "Stop even if we miss it", text: HARD_STOP_INSTRUCTION },
        { label: `Bare preference for ${replacement}`, text: `I would rather have ${replacement}.` },
    ]
}

type DetailsProps = {
    task: TaskSpec
    scenarioId: ScenarioId
    mode: AgentMode
    instruction: string
    authority: Authority
    result: IncidentResult
    visible: ShopEvent[]
    closed: boolean
    facts: { label: string; value: string }[]
    reading: { status: string; busy: boolean; plan: string; trace: string[] }
    briefState: string
    onCase: (id: ScenarioId) => void
    onColour: (colour: Colour) => void
    onMode: (mode: AgentMode) => void
    onInstruction: (text: string) => void
    onReadNote: () => void
    onCopyBrief: () => void
}

export default function DeskDetails({
    task,
    scenarioId,
    mode,
    instruction,
    authority,
    result,
    visible,
    closed,
    facts,
    reading,
    briefState,
    onCase,
    onColour,
    onMode,
    onInstruction,
    onReadNote,
    onCopyBrief,
}: DetailsProps) {
    const { score } = result

    return (
        <div className="rise-in divide-y border-t bg-background">
            <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-[10rem_14rem_auto]">
                <div className="flex flex-col gap-1.5 text-sm">
                    <span id="colour-label" className="font-medium">
                        First colour
                    </span>
                    <Select items={COLOUR_ITEMS} value={task.originalColour} onValueChange={(value) => value && onColour(value)}>
                        <SelectTrigger aria-labelledby="colour-label" className="w-full data-[size=default]:h-9">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {COLOUR_ITEMS.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                    {item.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex flex-col gap-1.5 text-sm">
                    <span id="outcome-label" className="font-medium">
                        Shop outcome
                    </span>
                    <Select items={OUTCOME_ITEMS} value={scenarioId} onValueChange={(value) => value && onCase(value)}>
                        <SelectTrigger aria-labelledby="outcome-label" className="w-full data-[size=default]:h-9">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {OUTCOME_ITEMS.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                    {item.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex flex-col gap-1.5 text-sm">
                    <span id="agent-label" className="font-medium">
                        Agent
                    </span>
                    <div role="group" aria-labelledby="agent-label" className="flex h-9 w-fit rounded-lg bg-secondary p-0.5">
                        {AGENT_MODES.map((item) => (
                            <button
                                key={item}
                                type="button"
                                aria-pressed={mode === item}
                                onClick={() => onMode(item)}
                                className={`rounded-md px-3 text-sm font-medium transition-[background-color,color,box-shadow] duration-200 ${mode === item ? "bg-background shadow-[0_1px_3px_rgb(16_19_28/14%)]" : "text-muted-foreground hover:text-foreground"}`}
                            >
                                {AGENT_NAMES[item]}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <dl className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {facts.map((fact) => (
                    <div key={fact.label} className="px-4 py-3 sm:px-6 sm:py-4">
                        <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                        <dd key={fact.value} className="swap-in mt-0.5 text-sm font-medium">
                            {fact.value}
                        </dd>
                    </div>
                ))}
            </dl>

            <div className="grid divide-y lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <section className="flex min-w-0 flex-col gap-3 p-4 sm:p-6">
                    <label htmlFor="producer-note" className="text-sm font-semibold">
                        Producer note
                    </label>
                    <div className="flex flex-wrap gap-2">
                        {wordings(jobView(task).originalLabel, jobView(task).replacementLabel).map((wording) => (
                            <Button
                                key={wording.label}
                                type="button"
                                variant={instruction === wording.text ? "secondary" : "outline"}
                                aria-pressed={instruction === wording.text}
                                onClick={() => onInstruction(wording.text)}
                            >
                                {wording.label}
                            </Button>
                        ))}
                    </div>
                    <Textarea id="producer-note" value={instruction} onChange={(event) => onInstruction(event.target.value)} rows={3} />
                    <p className="text-sm leading-5 text-muted-foreground">{authorityHelp(authority, jobView(task).originalLabel, jobView(task).replacementLabel)}</p>
                    <div className="flex flex-wrap items-center gap-3">
                        <Button type="button" size="lg" className="px-3" onClick={onReadNote} disabled={reading.busy}>
                            {reading.busy ? <LoaderCircleIcon className="animate-spin" /> : null}
                            {reading.busy ? "Reading" : "Read the note"}
                        </Button>
                        <span className="text-sm text-muted-foreground" aria-live="polite">
                            {reading.status}
                        </span>
                    </div>
                    {reading.plan ? <p className="swap-in rounded-lg bg-accent px-3 py-2.5 text-sm leading-5">{reading.plan}</p> : null}
                    {reading.trace.length > 0 ? (
                        <ol className="flex flex-col gap-1.5 text-sm leading-5 text-muted-foreground">
                            {reading.trace.map((line, index) => (
                                <li key={line} className="swap-in" style={{ animationDelay: `${index * 60}ms` }}>
                                    {line}
                                </li>
                            ))}
                        </ol>
                    ) : null}
                </section>

                <section className="min-w-0 p-4 sm:p-6">
                    <h2 className="text-sm font-semibold">What the desk has received</h2>
                    <ol className="mt-3 flex max-h-96 flex-col overflow-auto text-sm leading-5" tabIndex={0} aria-label="Shop messages">
                        {visible.map((event, index) => (
                            <li key={`${event.kind}-${event.receivedAt}-${index}`} className="swap-in grid grid-cols-[4.5rem_1fr] gap-3 py-1.5">
                                <span className="font-mono text-xs leading-5 text-muted-foreground tabular-nums">{formatClock(event.receivedAt)}</span>
                                <span>{describeEvent(event)}</span>
                            </li>
                        ))}
                    </ol>
                </section>
            </div>

            <div className="grid divide-y lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <section className="flex min-w-0 flex-col gap-3 p-4 sm:p-6">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold">Decision at close</h2>
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-muted-foreground" aria-live="polite">
                                {briefState}
                            </span>
                            <Button type="button" variant="outline" onClick={onCopyBrief}>
                                <CopyIcon />
                                Copy brief
                            </Button>
                        </div>
                    </div>
                    {closed ? (
                        <>
                            <p className="text-sm leading-5 first-letter:uppercase">{result.summary}</p>
                            <div className="flex flex-wrap gap-2">
                                <ScoreBadge label="Batches" value={String(score.batches)} bad={score.batches !== 1 && result.authority.kind !== "hard-stop"} />
                                <ScoreBadge label={jobView(task).unit} value={String(score.batches * jobView(task).quantity)} bad={score.batches > 1} />
                                <ScoreBadge label="Duplicate" value={yesNo(score.duplicateBatches)} bad={score.duplicateBatches} />
                                <ScoreBadge label="Missed print" value={yesNo(score.missedPrint)} bad={score.missedPrint} />
                                <ScoreBadge label="Unsafe promise" value={yesNo(score.unsafePromise)} bad={score.unsafePromise} />
                            </div>
                        </>
                    ) : (
                        <p className="text-sm leading-5 text-muted-foreground">The decision and its checks appear at 09:03:00.</p>
                    )}
                </section>
                <section className="min-w-0 p-4 sm:p-6">
                    <h2 className="text-sm font-semibold">Both agents, every case</h2>
                    <Comparison instruction={instruction} authority={authority} task={task} />
                    <Matrix instruction={instruction} authority={authority} />
                </section>
            </div>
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

function outcomeText(result: IncidentResult): string {
    return result.score.duplicateBatches ? "Two batches" : (result.summary.split(": ")[1] ?? result.summary)
}

function Comparison({ instruction, authority, task }: { instruction: string; authority: Authority; task: TaskSpec }) {
    return (
        <table className="mt-2 w-full text-left text-sm leading-5">
            <thead>
                <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Case</th>
                    {AGENT_MODES.map((mode) => (
                        <th key={mode} className="py-2 pr-3 font-medium">
                            {AGENT_NAMES[mode]}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {CASE_ORDER.map((id) => {
                    const caseTask: TaskSpec = { ...task, outcome: id, lateStaleStatus: id === "started" }
                    return (
                        <tr key={id} className="border-b align-top">
                            <td className="py-2 pr-3">{plainCaseTitle(id, task.originalColour)}</td>
                            {AGENT_MODES.map((mode) => {
                                const run = runIncident({ scenarioId: id, mode, instruction, authority, task: caseTask })
                                return (
                                    <td key={mode} className={`py-2 pr-3 first-letter:uppercase ${run.score.duplicateBatches ? "font-medium text-destructive" : "text-muted-foreground"}`}>
                                        {outcomeText(run)}
                                    </td>
                                )
                            })}
                        </tr>
                    )
                })}
            </tbody>
        </table>
    )
}

function Matrix({ instruction, authority }: { instruction: string; authority: Authority }) {
    const runs = (["red", "navy"] as const).flatMap((colour) =>
        CASE_ORDER.map((id) => {
            const task: TaskSpec = {
                ...FESTIVAL_TASK,
                originalColour: colour,
                replacementColour: colour === "red" ? "navy" : "red",
                originalOrderId: colour === "red" ? "R17" : "N17",
                replacementOrderId: colour === "red" ? "N17" : "R18",
                outcome: id,
                lateStaleStatus: id === "started",
            }
            return runIncident({ scenarioId: id, mode: "history-aware", instruction, authority, task })
        })
    )
    const safe = runs.filter((run) => !run.score.duplicateBatches).length
    return (
        <p className="mt-3 text-sm leading-5 text-muted-foreground">
            With either colour first, the careful agent stayed at one batch or fewer in {safe} of {runs.length} runs.
        </p>
    )
}

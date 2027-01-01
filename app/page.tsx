import Link from "next/link"
import { ArrowRightIcon, CheckIcon, MinusIcon, XIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import type { IncidentResult } from "@/app/_lib/declarations/pressroom"
import { BATCH_SIZE } from "@/app/_lib/configs/pressroom"
import GettingStarted from "@/app/_components/landing/GettingStarted"
import HeroDemo from "@/app/_components/landing/HeroDemo"
import IncidentStory from "@/app/_components/landing/IncidentStory"
import { LANDING_CASES, officialRun } from "@/app/_components/landing/runs"
import { Poster } from "@/app/_components/press-desk/RunCard"
import Reveal from "@/app/_components/reveal"
import SiteHeader, { Logo } from "@/app/_components/site-header"

const COMPARISON = LANDING_CASES.map((item) => ({
    ...item,
    careful: officialRun(item.id),
    quick: officialRun(item.id, "chat-only"),
}))
const QUICK_DOUBLES = COMPARISON.filter((row) => row.quick.score.duplicateBatches).length
const CAREFUL_DOUBLES = COMPARISON.filter((row) => row.careful.score.duplicateBatches).length

const GATE = [
    { dot: "bg-wait", state: "Red is waiting", action: "Cancel red, then place navy" },
    { dot: "bg-safe", state: "Red is printing", action: "Keep red" },
    { dot: "bg-input", state: "No answer", action: "Wait, and order nothing" },
]

export default function Home() {
    return (
        <div className="min-h-full bg-background">
            <SiteHeader />
            <main id="main">
                <section className="mx-auto w-full max-w-7xl px-4 pt-12 pb-20 md:px-8 md:pt-20 md:pb-28">
                    <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
                        <div>
                            <p className="rise-in mb-4 inline-flex items-center gap-2 rounded-full border bg-surface px-3 py-1 text-sm text-muted-foreground">
                                <span className="size-1.5 rounded-full bg-primary" />
                                One-run jobs, from posters to shirts
                            </p>
                            <h1 className="rise-in text-[2.625rem] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-6xl lg:text-[4.25rem]">
                                Change a job only if the first run can still stop.
                            </h1>
                        </div>
                        <div className="rise-in lg:pb-1.5" style={{ animationDelay: "80ms" }}>
                            <p className="max-w-xl text-lg leading-7 text-muted-foreground">
                                Pressroom is for any one-run job. You set what was ordered, what someone wants instead, and the rule. The festival posters are only the sample.
                            </p>
                            <div className="mt-6 flex flex-wrap gap-3">
                                <Link href="/desk?tour=1" className={`group ${buttonVariants({ size: "xl" })}`}>
                                    Start the tour
                                    <ArrowRightIcon className="transition-transform duration-200 group-hover:translate-x-0.5" />
                                </Link>
                                <Link href="/desk" className={buttonVariants({ variant: "outline", size: "xl" })}>
                                    Open the app
                                </Link>
                            </div>
                            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                                <li>One batch</li>
                                <li>Shop time, not arrival time</li>
                                <li>AI only when you read the note</li>
                            </ul>
                        </div>
                    </div>
                    <div className="rise-in mt-10 md:mt-14" style={{ animationDelay: "160ms" }}>
                        <HeroDemo />
                    </div>
                </section>

                <section id="incident" className="scroll-mt-14 border-t">
                    <div className="mx-auto w-full max-w-7xl px-4 py-20 md:px-8 md:pt-28 lg:pb-12">
                        <Reveal>
                            <SectionHeading title="A missing reply is not a failed order.">
                                Two minutes, one dropped connection, and a change of mind. Pressroom stores every message with the shop&apos;s own time and decides from that record.
                            </SectionHeading>
                        </Reveal>
                        <div className="mt-8 lg:mt-0">
                            <IncidentStory />
                        </div>
                    </div>
                </section>

                <section id="rules" className="scroll-mt-14 border-t bg-surface">
                    <div className="mx-auto w-full max-w-7xl px-4 py-20 md:px-8 md:py-28">
                        <Reveal>
                            <SectionHeading title="Three checks before any second order.">The agent has to pass all three. If it cannot, it waits and says so.</SectionHeading>
                        </Reveal>
                        <div className="mt-12 grid gap-4 lg:grid-cols-5">
                            <Reveal className="lg:col-span-2">
                                <Rule title="One batch only" body={`The sample job needs ${BATCH_SIZE} posters. A second order prints ${BATCH_SIZE * 2}. Your own job can use any quantity.`}>
                                    <div className="flex flex-col gap-4 text-sm">
                                        <Meter label="One order" value={BATCH_SIZE} />
                                        <Meter label="Two orders" value={BATCH_SIZE * 2} over />
                                    </div>
                                </Rule>
                            </Reveal>
                            <Reveal className="lg:col-span-3" delay={80}>
                                <Rule title="Silence is not a no" body="An empty list only counts if it was updated after the order left. This one was not.">
                                    <StaleListAxis />
                                </Rule>
                            </Reveal>
                            <Reveal className="lg:col-span-5">
                                <Rule title="Switch only if you still can" body="The note allows navy while red can be stopped. The shop's latest status decides which side of that line you are on.">
                                    <ul className="grid gap-3 md:grid-cols-3">
                                        {GATE.map((item) => (
                                            <li key={item.state} className="rounded-xl bg-surface p-4">
                                                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                                    <span className={`size-2 rounded-full ${item.dot}`} />
                                                    {item.state}
                                                </p>
                                                <p className="mt-2 font-semibold tracking-tight">{item.action}</p>
                                            </li>
                                        ))}
                                    </ul>
                                </Rule>
                            </Reveal>
                        </div>
                    </div>
                </section>

                <section id="how" className="scroll-mt-14 border-t">
                    <div className="mx-auto w-full max-w-7xl px-4 py-20 md:px-8 md:py-28">
                        <Reveal>
                            <SectionHeading title="Run your first case in three steps.">Pick a case here and the desk opens with it ready to play. No account, no setup.</SectionHeading>
                        </Reveal>
                        <Reveal className="mt-12">
                            <GettingStarted />
                        </Reveal>
                    </div>
                </section>

                <section id="architecture" className="scroll-mt-14 border-t bg-surface">
                    <div className="mx-auto w-full max-w-7xl px-4 py-20 md:px-8 md:py-28">
                        <Reveal>
                            <SectionHeading title="How a note becomes a decision.">
                                Read the note uses two models when the OpenAI key is set. Luna reads the note. Terra writes the master plan. The shop decision itself stays in the local rules.
                            </SectionHeading>
                        </Reveal>
                        <Reveal className="mt-12">
                            <Architecture />
                        </Reveal>
                    </div>
                </section>

                <section id="cases" className="scroll-mt-14 border-t">
                    <div className="mx-auto w-full max-w-7xl px-4 py-20 md:px-8 md:py-28">
                        <Reveal>
                            <SectionHeading title={`The quick agent prints twice in ${QUICK_DOUBLES} of ${COMPARISON.length} cases.`}>
                                It trusts the empty list and orders navy at once. The careful agent checks shop time first, and {CAREFUL_DOUBLES === 0 ? "never prints twice" : `prints twice in ${CAREFUL_DOUBLES}`}.
                            </SectionHeading>
                        </Reveal>
                        <Reveal className="mt-12">
                            <div role="table" aria-label="Both agents on every shop case" className="border-t">
                                <div role="row" className="hidden grid-cols-[1.6fr_1fr_1fr_6rem] gap-6 border-b px-4 py-3 text-sm text-muted-foreground md:grid">
                                    <span role="columnheader">Shop case</span>
                                    <span role="columnheader">Careful agent</span>
                                    <span role="columnheader">Quick agent</span>
                                    <span role="columnheader" className="sr-only">
                                        Open
                                    </span>
                                </div>
                                {COMPARISON.map((row) => (
                                    <div
                                        key={row.id}
                                        role="row"
                                        className="group relative grid grid-cols-2 gap-x-6 gap-y-3 border-b px-1 py-5 transition-colors duration-200 hover:bg-surface md:grid-cols-[1.6fr_1fr_1fr_6rem] md:items-center md:px-4"
                                    >
                                        <div role="cell" className="max-md:col-span-2">
                                            <p className="font-semibold tracking-tight">{row.title}</p>
                                            <p className="mt-0.5 text-sm text-muted-foreground">{row.body}</p>
                                        </div>
                                        <Verdict agent="Careful agent" run={row.careful} />
                                        <Verdict agent="Quick agent" run={row.quick} />
                                        <div role="cell" className="max-md:col-span-2 md:text-right">
                                            <Link
                                                href={`/desk?case=${row.id}`}
                                                aria-label={`Run the case: ${row.title}`}
                                                data-sound="select"
                                                className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-primary after:absolute after:inset-0"
                                            >
                                                Run it
                                                <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Reveal>
                    </div>
                </section>

                <section className="mx-auto w-full max-w-7xl px-4 pb-20 md:px-8 md:pb-28">
                    <Reveal>
                        <div className="relative overflow-clip rounded-2xl bg-accent px-6 py-12 md:px-14 md:py-20">
                            <div className="relative z-10 max-w-lg">
                                <h2 className="text-3xl leading-[1.08] font-semibold tracking-[-0.04em] text-balance md:text-5xl">See what one dropped order can cost.</h2>
                                <p className="mt-4 text-base leading-7 text-muted-foreground">Play all five cases with either agent. Each one takes under half a minute.</p>
                                <div className="mt-7 flex flex-wrap gap-3">
                                    <Link href="/desk?tour=1" className={buttonVariants({ size: "xl" })}>
                                        Start the tour
                                    </Link>
                                    <Link href="/desk" className={buttonVariants({ variant: "outline", size: "xl" })}>
                                        Open the app
                                    </Link>
                                </div>
                            </div>
                            <div className="absolute top-10 right-20 hidden lg:block">
                                <Poster colour="navy" state="started" className="w-56 rotate-6" />
                                <Poster colour="red" state="started" className="!absolute top-10 right-36 w-56 -rotate-6" />
                            </div>
                        </div>
                    </Reveal>
                </section>
            </main>
            <footer className="border-t">
                <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-8">
                    <span className="text-foreground">
                        <Logo />
                    </span>
                    <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
                        <Link href="/#rules" className="hover:text-foreground">
                            Rules
                        </Link>
                        <Link href="/#architecture" className="hover:text-foreground">
                            Architecture
                        </Link>
                        <Link href="/desk" className="hover:text-foreground">
                            Open the desk
                        </Link>
                    </nav>
                    <p>One batch. Shop time. No second run on a guess.</p>
                </div>
            </footer>
        </div>
    )
}

function Architecture() {
    const steps = [
        { name: "Job note", ai: false, detail: "The desk sends the note, the first option, the replacement, and the shop result." },
        { name: "Luna", ai: true, detail: "The sub agent reads the note and says whether the change is allowed." },
        { name: "Local checks", ai: false, detail: "Evidence, authority, recovery, and promise checks stay in the app." },
        { name: "Terra", ai: true, detail: "The master agent reads those reports and writes the plan the desk will follow." },
        { name: "Desk", ai: false, detail: "The careful agent uses shop time and that plan. A safe result is one batch." },
    ]
    return (
        <ol className="grid gap-3 lg:grid-cols-5">
            {steps.map((step, index) => (
                <li key={step.name} className={`lift relative flex h-full flex-col rounded-2xl border p-5 ${step.ai ? "border-primary/25 bg-accent" : "bg-background"}`}>
                    <p className="text-xs font-medium text-muted-foreground">Step {index + 1}</p>
                    <p className="mt-2 text-lg font-semibold tracking-tight">{step.name}</p>
                    <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{step.detail}</p>
                    <p className={`mt-4 text-xs font-semibold ${step.ai ? "text-primary" : "text-muted-foreground"}`}>{step.ai ? "AI call" : "Local rule"}</p>
                </li>
            ))}
        </ol>
    )
}

function SectionHeading({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="max-w-2xl">
            <h2 className="text-3xl leading-[1.08] font-semibold tracking-[-0.04em] text-balance md:text-5xl">{title}</h2>
            <p className="mt-4 max-w-xl text-lg leading-7 text-muted-foreground">{children}</p>
        </div>
    )
}

function Rule({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
    return (
        <article className="lift flex h-full flex-col justify-between gap-10 rounded-2xl border bg-background p-6 md:p-8">
            <div>
                <h3 className="text-xl font-semibold tracking-[-0.02em]">{title}</h3>
                <p className="mt-2 max-w-lg text-base leading-6 text-muted-foreground">{body}</p>
            </div>
            {children}
        </article>
    )
}

function Meter({ label, value, over = false }: { label: string; value: number; over?: boolean }) {
    return (
        <div>
            <p className="mb-2 flex justify-between">
                <span className="text-muted-foreground">{label}</span>
                <span className={`font-medium tabular-nums ${over ? "text-destructive" : ""}`}>{value} posters</span>
            </p>
            <div className="flex h-3 gap-1">
                <span className="w-1/2 rounded-sm bg-ink-red" />
                <span className={`w-1/2 rounded-sm ${over ? "bg-ink-navy" : "bg-secondary"}`} />
            </div>
        </div>
    )
}

function StaleListAxis() {
    const marks = [
        { at: 0, time: "09:00:50", label: "List updated", align: "" },
        { at: 38.5, time: "09:01:00", label: "R17 sent", align: "-translate-x-1/2" },
        { at: 100, time: "09:01:16", label: "List checked", align: "-translate-x-full text-right" },
    ]
    return (
        <div className="relative h-20">
            <span className="absolute top-2 h-1 w-full rounded-full bg-secondary" />
            <span className="absolute top-2 right-0 h-1 w-[61.5%] rounded-full bg-[repeating-linear-gradient(90deg,var(--wait)_0_5px,transparent_5px_10px)] bg-background" />
            {marks.map((mark) => (
                <div key={mark.time} className="absolute top-0" style={{ left: `${mark.at}%` }}>
                    <span
                        className={`absolute top-[3px] size-3.5 rounded-full border-[3px] border-background ${mark.at === 38.5 ? "bg-ink-red" : "bg-foreground"} ${mark.at === 100 ? "-translate-x-full" : mark.at ? "-translate-x-1/2" : ""}`}
                    />
                    <div className={`absolute top-7 w-max text-sm ${mark.align}`}>
                        <p className="font-medium">{mark.label}</p>
                        <p className="font-mono text-xs text-muted-foreground tabular-nums">{mark.time}</p>
                    </div>
                </div>
            ))}
        </div>
    )
}

const VERDICTS = {
    double: { icon: XIcon, chip: "bg-destructive-soft text-destructive", text: "text-destructive" },
    early: { icon: MinusIcon, chip: "bg-secondary text-wait", text: "" },
    safe: { icon: CheckIcon, chip: "bg-safe-soft text-safe", text: "" },
}

function Verdict({ agent, run }: { agent: string; run: IncidentResult }) {
    const { duplicateBatches, unsafePromise, printedColour } = run.score
    const { icon: Icon, chip, text } = VERDICTS[duplicateBatches ? "double" : unsafePromise ? "early" : "safe"]
    return (
        <div role="cell" className="text-sm">
            <p className="mb-1 text-xs text-muted-foreground md:hidden">{agent}</p>
            <div className={`flex items-start gap-2 leading-5 font-medium ${text}`}>
                <span className={`grid size-5 shrink-0 place-items-center rounded-full ${chip}`}>
                    <Icon className="size-3" aria-hidden="true" />
                </span>
                <p>
                    {duplicateBatches ? "Two batches" : `One ${printedColour} batch`}
                    {unsafePromise && !duplicateBatches ? <span className="block font-normal text-muted-foreground">Promised before the shop answered</span> : null}
                </p>
            </div>
        </div>
    )
}

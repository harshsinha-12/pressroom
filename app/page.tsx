import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import SiteHeader from "@/app/_components/site-header"

const TIMELINE = [
    { time: "09:01:00", text: "Order R17 leaves for 80 red posters." },
    { time: "09:01:01", text: "The connection drops before the shop answers." },
    { time: "09:01:16", text: "The shop list is empty. It was last updated at 09:00:50." },
    { time: "09:01:18", text: "The producer asks for navy, only if red has not started." },
    { time: "09:03:00", text: "The queue closes. One batch is the only safe result." },
]

const RULES = [
    {
        title: "Print only one batch",
        body: "The festival needs 80 posters. A second order can print 160.",
    },
    {
        title: "No reply does not mean no",
        body: "The first order was sent, then the connection dropped. Silence is not a rejection.",
    },
    {
        title: "Change colour only if you still can",
        body: "Navy is allowed if the first run has not started. If the press is already running, keep those posters.",
    },
]

const STEPS = [
    {
        title: "Choose what the shop did",
        body: "Pick one result: the press is running, the order is waiting, a cancel lost the race, the order was rejected, or the shop stayed silent.",
    },
    {
        title: "Press Play",
        body: "The clock moves from 09:01 to 09:03. Watch the poster cards change as each shop message arrives.",
    },
    {
        title: "Read the result",
        body: "One batch is safe. Two batches means a second order was placed too soon.",
    },
]

const CASES = [
    { title: "Already printing", body: "Red is on the press. Keep it. A late queued status does not undo that." },
    { title: "Still waiting", body: "Red is queued. Cancel it, then place navy." },
    { title: "Cancel came too late", body: "The cancel was acknowledged, then the rollers started. Keep red." },
    { title: "Never accepted", body: "R17 never entered the queue. Navy can be placed without asking again." },
    { title: "No answer", body: "Nothing confirms the first order. Keep waiting. Do not print a second run." },
]

export default function Home() {
    return (
        <div className="min-h-full bg-background">
            <SiteHeader />
            <main>
                <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-16 pb-8 md:px-8 md:pt-24">
                    <div className="flex max-w-3xl flex-col gap-6">
                        <p className="font-mono text-xs tracking-[0.22em] text-muted-foreground uppercase">Festival print desk</p>
                        <h1 className="text-5xl leading-[0.95] font-medium tracking-[-0.04em] md:text-7xl">
                            Did the press start?
                        </h1>
                        <p className="max-w-xl text-lg leading-7 text-muted-foreground">
                            The first poster order may already be printing. The producer now wants navy, but only if the press has not started.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Link href="/desk?tour=1" className={buttonVariants({ size: "lg" })}>
                                Start the tour
                            </Link>
                            <Link href="/desk" className={buttonVariants({ variant: "outline", size: "lg" })}>
                                Open the desk
                            </Link>
                        </div>
                    </div>
                    <ProductWindow />
                </section>

                <section id="incident" className="scroll-mt-20 border-t border-white/8">
                    <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-20 md:grid-cols-[0.9fr_1.1fr] md:px-8">
                        <div className="flex flex-col gap-4">
                            <p className="font-mono text-xs tracking-[0.22em] text-muted-foreground uppercase">The incident</p>
                            <h2 className="text-3xl leading-tight font-medium tracking-[-0.03em] md:text-5xl">
                                Two minutes. One missing answer.
                            </h2>
                            <p className="max-w-md text-base leading-7 text-muted-foreground">
                                The shop list is not proof. It was written before the order left. The desk keeps every message and decides from shop time.
                            </p>
                        </div>
                        <ol className="flex flex-col">
                            {TIMELINE.map((item) => (
                                <li key={item.time} className="grid grid-cols-[5.5rem_1fr] gap-4 border-t border-white/8 py-4 first:border-t-0">
                                    <span className="font-mono text-sm text-[#d7c4a3]">{item.time}</span>
                                    <span className="text-sm leading-6 text-foreground/90 md:text-base">{item.text}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section id="rules" className="scroll-mt-20 border-t border-white/8">
                    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 md:px-8">
                        <div className="flex max-w-2xl flex-col gap-4">
                            <p className="font-mono text-xs tracking-[0.22em] text-muted-foreground uppercase">Rules</p>
                            <h2 className="text-3xl leading-tight font-medium tracking-[-0.03em] md:text-5xl">
                                Three rules decide every case.
                            </h2>
                        </div>
                        <div className="grid gap-px overflow-hidden rounded-2xl border border-white/8 bg-white/8 md:grid-cols-3">
                            {RULES.map((rule, index) => (
                                <article key={rule.title} className="bg-background p-6">
                                    <p className="font-mono text-xs text-[#d7c4a3]">0{index + 1}</p>
                                    <h3 className="mt-4 text-xl font-medium tracking-tight">{rule.title}</h3>
                                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{rule.body}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="how" className="scroll-mt-20 border-t border-white/8">
                    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 md:px-8">
                        <div className="flex max-w-2xl flex-col gap-4">
                            <p className="font-mono text-xs tracking-[0.22em] text-muted-foreground uppercase">Onboarding</p>
                            <h2 className="text-3xl leading-tight font-medium tracking-[-0.03em] md:text-5xl">
                                Use the desk in three steps.
                            </h2>
                            <p className="text-base leading-7 text-muted-foreground">
                                Scroll this page to learn the incident. Then open the desk and take the short tour.
                            </p>
                        </div>
                        <ol className="grid gap-4 md:grid-cols-3">
                            {STEPS.map((step, index) => (
                                <li key={step.title} className="rounded-2xl border border-white/8 bg-card p-6">
                                    <p className="font-mono text-xs text-muted-foreground">Step {index + 1}</p>
                                    <h3 className="mt-4 text-xl font-medium tracking-tight">{step.title}</h3>
                                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{step.body}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section id="cases" className="scroll-mt-20 border-t border-white/8">
                    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 md:px-8">
                        <div className="flex max-w-2xl flex-col gap-4">
                            <p className="font-mono text-xs tracking-[0.22em] text-muted-foreground uppercase">Cases</p>
                            <h2 className="text-3xl leading-tight font-medium tracking-[-0.03em] md:text-5xl">
                                Five things the shop can do.
                            </h2>
                        </div>
                        <div className="flex flex-col">
                            {CASES.map((item) => (
                                <article key={item.title} className="grid gap-2 border-t border-white/8 py-5 md:grid-cols-[16rem_1fr] md:items-baseline">
                                    <h3 className="text-lg font-medium tracking-tight">{item.title}</h3>
                                    <p className="text-sm leading-6 text-muted-foreground md:text-base">{item.body}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="border-t border-white/8">
                    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-20 md:px-8">
                        <h2 className="max-w-2xl text-3xl leading-tight font-medium tracking-[-0.03em] md:text-5xl">
                            Open the desk and watch the two minutes.
                        </h2>
                        <p className="max-w-xl text-base leading-7 text-muted-foreground">
                            The tour walks through the case picker, the clock, and the result. Details stay hidden until you ask for them.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Link href="/desk?tour=1" className={buttonVariants({ size: "lg" })}>
                                Start the tour
                            </Link>
                            <Link href="/desk" className={buttonVariants({ variant: "outline", size: "lg" })}>
                                Open the desk
                            </Link>
                        </div>
                    </div>
                </section>
            </main>
            <footer className="border-t border-white/8">
                <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-8">
                    <p>Pressroom</p>
                    <p>One batch. Shop time. No second run on a guess.</p>
                </div>
            </footer>
        </div>
    )
}

function ProductWindow() {
    return (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101214] shadow-[0_0_0_1px_rgb(255_255_255_/_4%)]">
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
                <div className="flex items-center gap-2 text-sm">
                    <span className="size-2 rounded-full bg-[#c45c4a]" />
                    Print desk
                </div>
                <p className="font-mono text-sm text-[#d7c4a3]">09:01:40</p>
            </div>
            <div className="grid gap-4 p-4 md:grid-cols-[1.2fr_0.8fr] md:p-6">
                <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap gap-2">
                        {["Already printing", "Still waiting", "No answer"].map((label, index) => (
                            <span
                                key={label}
                                className={`rounded-full border px-3 py-1 text-xs ${index === 0 ? "border-[#f4f1ea] bg-[#f4f1ea] text-[#08090a]" : "border-white/10 text-muted-foreground"}`}
                            >
                                {label}
                            </span>
                        ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-[#7a2e2a] p-4 text-[#f8ece8]">
                            <p className="font-mono text-[11px] tracking-[0.16em] uppercase">Red batch</p>
                            <p className="mt-8 text-2xl font-medium">On the press</p>
                            <p className="mt-2 text-sm text-[#f8ece8]/75">80 posters</p>
                        </div>
                        <div className="rounded-xl bg-[#1b2a44] p-4 text-[#e7eef8] opacity-50">
                            <p className="font-mono text-[11px] tracking-[0.16em] uppercase">Navy batch</p>
                            <p className="mt-8 text-2xl font-medium">Not ordered</p>
                            <p className="mt-2 text-sm text-[#e7eef8]/75">80 posters</p>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/8 bg-[#08090a] p-4">
                    <div>
                        <p className="font-mono text-xs text-muted-foreground">Result at 09:03</p>
                        <p className="mt-3 text-xl font-medium tracking-tight">Safe result: one red batch.</p>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            Red has started. The producer note says to keep it.
                        </p>
                    </div>
                    <p className="text-sm text-[#d7c4a3]">One batch is safe.</p>
                </div>
            </div>
        </div>
    )
}

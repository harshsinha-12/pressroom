import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import Reveal from "@/app/_components/reveal"
import SiteHeader from "@/app/_components/site-header"

const TIMELINE = [
    { time: "09:01:00", text: "Order R17 leaves for 80 red posters." },
    { time: "09:01:01", text: "The connection drops before the shop answers." },
    { time: "09:01:16", text: "The shop list is empty. It was last updated at 09:00:50." },
    { time: "09:01:18", text: "The producer asks for navy, only if red has not started." },
    { time: "09:03:00", text: "The queue closes. One batch is the only safe result." },
]

const RULES = [
    { title: "One batch only", body: "The festival needs 80 posters. A second order can print 160." },
    { title: "Silence is not a no", body: "The first order was sent, then the connection dropped. An empty list is not a rejection." },
    { title: "Switch only if you still can", body: "Navy is allowed if the first run has not started. If the press is running, keep those posters." },
]

const STEPS = [
    { title: "Choose the shop result", body: "Pick printing, waiting, a late cancel, a rejection, or silence." },
    { title: "Play the two minutes", body: "The clock moves from 09:01 to 09:03 while each shop message arrives." },
    { title: "Read the decision", body: "One batch is safe. Two batches means a second order was placed too soon." },
]

const CASES = [
    { title: "Already printing", body: "Red is on the press. Keep it.", result: "Keep red" },
    { title: "Still waiting", body: "Red is queued. Cancel it, then place navy.", result: "Switch" },
    { title: "Cancel came too late", body: "The rollers started after the cancel.", result: "Keep red" },
    { title: "Never accepted", body: "R17 never entered the queue.", result: "Place navy" },
    { title: "No answer", body: "Nothing confirms the first order.", result: "Wait" },
]

export default function Home() {
    return (
        <div className="min-h-full bg-background">
            <SiteHeader />
            <main>
                <section className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 pt-16 pb-10 text-center md:px-8 md:pt-20">
                    <p className="rise-in rounded-full border border-[#1d4ed8]/15 bg-[#eef3ff] px-3 py-1 text-xs font-medium text-[#1d4ed8]">
                        Print operations for a festival desk
                    </p>
                    <h1 className="rise-in mt-5 max-w-3xl text-5xl leading-[0.95] font-semibold tracking-[-0.05em] md:text-6xl">
                        Know whether the press has started.
                    </h1>
                    <p className="rise-in mt-5 max-w-2xl text-lg leading-7 text-[#5c6573]">
                        Pressroom replays a dropped order, reads the producer note, and decides whether a colour change is still allowed.
                    </p>
                    <div className="rise-in mt-7 flex flex-wrap justify-center gap-3">
                        <Link href="/desk?tour=1" className={`${buttonVariants({ size: "lg" })} lift`}>
                            Start the tour
                        </Link>
                        <Link href="/desk" className={`${buttonVariants({ variant: "outline", size: "lg" })} lift`}>
                            Open the app
                        </Link>
                    </div>
                    <div className="rise-in mt-12 w-full">
                        <ProductWindow />
                    </div>
                </section>

                <section id="incident" className="scroll-mt-16 border-t border-[#111318]/8 bg-white">
                    <Reveal className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:px-8">
                        <div>
                            <p className="text-sm font-medium text-[#1d4ed8]">Product</p>
                            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">The desk keeps the full incident.</h2>
                            <p className="mt-4 max-w-md text-base leading-7 text-[#5c6573]">
                                A missing reply is not proof that the order failed. Pressroom stores each message with shop time and decides from that record.
                            </p>
                        </div>
                        <ol className="rounded-2xl border border-[#111318]/8 bg-[#f7f8fa] p-2">
                            {TIMELINE.map((item) => (
                                <li key={item.time} className="lift grid grid-cols-[5.5rem_1fr] gap-3 rounded-xl px-3 py-3 hover:bg-white">
                                    <span className="font-mono text-sm text-[#1d4ed8]">{item.time}</span>
                                    <span className="text-sm leading-6">{item.text}</span>
                                </li>
                            ))}
                        </ol>
                    </Reveal>
                </section>

                <section id="rules" className="scroll-mt-16 border-t border-[#111318]/8">
                    <Reveal className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-16 md:px-8">
                        <div>
                            <p className="text-sm font-medium text-[#1d4ed8]">Rules</p>
                            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Three checks before any second order.</h2>
                        </div>
                        <div className="grid gap-4 md:grid-cols-3">
                            {RULES.map((rule) => (
                                <article key={rule.title} className="lift rounded-2xl border border-[#111318]/8 bg-white p-5 hover:shadow-[0_12px_30px_rgb(17_19_24_/_6%)]">
                                    <h3 className="text-lg font-semibold tracking-tight">{rule.title}</h3>
                                    <p className="mt-2 text-sm leading-6 text-[#5c6573]">{rule.body}</p>
                                </article>
                            ))}
                        </div>
                    </Reveal>
                </section>

                <section id="how" className="scroll-mt-16 border-t border-[#111318]/8 bg-white">
                    <Reveal className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-16 md:px-8">
                        <div>
                            <p className="text-sm font-medium text-[#1d4ed8]">How it works</p>
                            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">From a dropped order to one safe batch.</h2>
                        </div>
                        <ol className="grid gap-4 md:grid-cols-3">
                            {STEPS.map((step, index) => (
                                <li key={step.title} className="lift rounded-2xl border border-[#111318]/8 bg-[#f7f8fa] p-5">
                                    <p className="text-xs font-medium text-[#1d4ed8]">Step {index + 1}</p>
                                    <h3 className="mt-3 text-lg font-semibold tracking-tight">{step.title}</h3>
                                    <p className="mt-2 text-sm leading-6 text-[#5c6573]">{step.body}</p>
                                </li>
                            ))}
                        </ol>
                    </Reveal>
                </section>

                <section id="cases" className="scroll-mt-16 border-t border-[#111318]/8">
                    <Reveal className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-16 md:px-8">
                        <div>
                            <p className="text-sm font-medium text-[#1d4ed8]">Cases</p>
                            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Every shop outcome has a decision.</h2>
                        </div>
                        <div className="overflow-hidden rounded-2xl border border-[#111318]/8 bg-white">
                            {CASES.map((item) => (
                                <article key={item.title} className="lift grid gap-2 border-t border-[#111318]/8 px-5 py-4 first:border-t-0 hover:bg-[#f7f8fa] md:grid-cols-[14rem_1fr_7rem] md:items-center">
                                    <h3 className="font-medium">{item.title}</h3>
                                    <p className="text-sm text-[#5c6573]">{item.body}</p>
                                    <p className="text-sm font-medium text-[#1d4ed8] md:text-right">{item.result}</p>
                                </article>
                            ))}
                        </div>
                    </Reveal>
                </section>

                <section className="border-t border-[#111318]/8 bg-white">
                    <Reveal className="mx-auto flex w-full max-w-6xl flex-col items-start gap-5 px-4 py-16 md:px-8">
                        <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Open the desk and run a case.</h2>
                        <p className="max-w-xl text-base leading-7 text-[#5c6573]">
                            The tour covers the case picker, the clock, and the result. Extra detail stays behind Show details.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Link href="/desk?tour=1" className={`${buttonVariants({ size: "lg" })} lift`}>
                                Start the tour
                            </Link>
                            <Link href="/desk" className={`${buttonVariants({ variant: "outline", size: "lg" })} lift`}>
                                Open the app
                            </Link>
                        </div>
                    </Reveal>
                </section>
            </main>
            <footer className="border-t border-[#111318]/8 bg-white">
                <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-[#5c6573] md:flex-row md:items-center md:justify-between md:px-8">
                    <p>Pressroom</p>
                    <p>One batch. Shop time. No second run on a guess.</p>
                </div>
            </footer>
        </div>
    )
}

function ProductWindow() {
    return (
        <div className="overflow-hidden rounded-2xl border border-[#111318]/10 bg-white text-left shadow-[0_24px_60px_rgb(17_19_24_/_8%)]">
            <div className="flex items-center justify-between border-b border-[#111318]/8 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                    <span className="size-2 rounded-full bg-[#1d4ed8]" />
                    Pressroom desk
                </div>
                <p className="font-mono text-sm text-[#5c6573]">09:01:40</p>
            </div>
            <div className="grid gap-4 p-4 md:grid-cols-[1.2fr_0.8fr]">
                <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#1d4ed8] px-3 py-1 text-xs font-medium text-white">Already printing</span>
                        <span className="rounded-full border border-[#111318]/10 px-3 py-1 text-xs text-[#5c6573]">Still waiting</span>
                        <span className="rounded-full border border-[#111318]/10 px-3 py-1 text-xs text-[#5c6573]">No answer</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="lift rounded-xl bg-[#9d2f2a] p-4 text-white">
                            <p className="text-xs text-white/70">Red batch</p>
                            <p className="mt-8 text-2xl font-semibold">On the press</p>
                            <p className="mt-2 text-sm text-white/70">80 posters</p>
                        </div>
                        <div className="rounded-xl bg-[#1e3358] p-4 text-white opacity-50">
                            <p className="text-xs text-white/70">Navy batch</p>
                            <p className="mt-8 text-2xl font-semibold">Not ordered</p>
                            <p className="mt-2 text-sm text-white/70">80 posters</p>
                        </div>
                    </div>
                </div>
                <div className="rounded-xl border border-[#111318]/8 bg-[#f7f8fa] p-4">
                    <p className="text-xs font-medium text-[#5c6573]">Decision</p>
                    <p className="mt-3 text-xl font-semibold tracking-tight">Keep the red batch.</p>
                    <p className="mt-2 text-sm leading-6 text-[#5c6573]">The press has started, so the colour change is no longer allowed.</p>
                    <p className="mt-6 text-sm font-medium text-[#1d4ed8]">One batch is safe.</p>
                </div>
            </div>
        </div>
    )
}

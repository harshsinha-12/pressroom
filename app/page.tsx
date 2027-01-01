import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

const STEPS = [
    {
        title: "Print only one batch",
        body: "The festival needs 80 posters. A second order can print 160.",
    },
    {
        title: "No reply does not mean no",
        body: "The first order was sent, then the connection dropped. The shop list was last updated before that order.",
    },
    {
        title: "Change colour only if you still can",
        body: "Navy is allowed if the first run has not started. If the press is already running, keep those posters.",
    },
]

export default function Home() {
    return (
        <main className="desk-grid min-h-full">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 md:px-8">
                <div className="overflow-hidden rounded-2xl border border-primary/30">
                    <img src="/og.jpg" alt="Pressroom print control room" className="h-44 w-full object-cover md:h-64" />
                </div>

                <header className="flex flex-col gap-4">
                    <p className="font-mono text-xs tracking-[0.28em] text-primary uppercase">Pressroom</p>
                    <h1 className="max-w-3xl text-4xl leading-none md:text-6xl">Did the press start?</h1>
                    <p className="max-w-2xl text-base text-muted-foreground md:text-lg">
                        The first poster order may already be printing. The producer now wants a different colour, but only if the press has not started.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Link href="/desk?tour=1" className={buttonVariants()}>
                            Start the tour
                        </Link>
                        <Link href="/desk" className={buttonVariants({ variant: "outline" })}>
                            Open the desk
                        </Link>
                    </div>
                </header>

                <section className="grid gap-3 md:grid-cols-3">
                    {STEPS.map((step, index) => (
                        <article key={step.title} className="rounded-2xl border border-border bg-card/90 p-4">
                            <p className="font-mono text-xs text-primary">0{index + 1}</p>
                            <h2 className="mt-2 text-lg font-medium">{step.title}</h2>
                            <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
                        </article>
                    ))}
                </section>

                <section className="rounded-2xl border border-border bg-card/90 p-4">
                    <h2 className="text-lg font-medium">Three steps</h2>
                    <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm text-muted-foreground">
                        <li>Choose what the shop did with the first order.</li>
                        <li>Press Play and watch the two minutes.</li>
                        <li>Read the result. One batch is safe. Two batches is a mistake.</li>
                    </ol>
                </section>
            </div>
        </main>
    )
}

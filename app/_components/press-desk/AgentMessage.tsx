import { SparkleIcon } from "lucide-react"

export default function AgentMessage({ name, text }: { name: string; text: string | undefined }) {
    return (
        <div className="flex min-h-24 gap-3 rounded-xl border bg-background p-3 shadow-[0_1px_2px_rgb(16_19_28/3%)] sm:min-h-20 sm:p-4">
            <span className={`grid size-7 shrink-0 place-items-center rounded-full ${text ? "bg-accent text-primary" : "bg-secondary text-muted-foreground"}`}>
                <SparkleIcon className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 text-sm leading-5">
                <p className="font-medium">{name}</p>
                <p key={text} className={`swap-in mt-0.5 ${text ? "" : "text-muted-foreground"}`}>
                    {text ?? "Speaks when the producer note arrives at 09:01:18."}
                </p>
            </div>
        </div>
    )
}

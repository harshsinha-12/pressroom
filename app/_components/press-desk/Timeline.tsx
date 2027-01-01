import type { ShopEvent } from "@/app/_lib/declarations/pressroom"
import { ORDER_SENT_SECOND, QUEUE_CLOSE_SECOND } from "@/app/_lib/configs/pressroom"
import { formatClock, shopSecond } from "@/app/_lib/pressroom/clock"

const THUMB = 18

function position(second: number): string {
    const ratio = (second - ORDER_SENT_SECOND) / (QUEUE_CLOSE_SECOND - ORDER_SENT_SECOND)
    return `calc(${THUMB / 2}px + ${ratio} * (100% - ${THUMB}px))`
}

export default function Timeline({ second, events, onScrub }: { second: number; events: ShopEvent[]; onScrub?: (second: number) => void }) {
    const moments = [...new Set(events.map((event) => Number(event.receivedAt)))]
    return (
        <div>
            <div className="relative h-8">
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-secondary" />
                <span className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary" style={{ width: position(second) }} />
                {moments.map((moment) => (
                    <span
                        key={moment}
                        className={`absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background transition-[background-color,scale] duration-300 ${moment <= second ? "scale-125 bg-primary" : "bg-input"}`}
                        style={{ left: position(moment) }}
                    />
                ))}
                {onScrub ? (
                    <input
                        type="range"
                        aria-label="Replay the last two minutes"
                        aria-valuetext={formatClock(shopSecond(second))}
                        className="scrubber"
                        min={ORDER_SENT_SECOND}
                        max={QUEUE_CLOSE_SECOND}
                        value={second}
                        onChange={(event) => onScrub(Number(event.target.value))}
                    />
                ) : null}
            </div>
            <div className="flex justify-between font-mono text-xs text-muted-foreground">
                <span>{formatClock(shopSecond(ORDER_SENT_SECOND))}</span>
                <span>{formatClock(shopSecond(QUEUE_CLOSE_SECOND))}</span>
            </div>
        </div>
    )
}

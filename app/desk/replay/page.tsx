import type { Metadata } from "next"
import { Suspense } from "react"
import PressDesk from "@/app/_components/press-desk/PressDesk"

export const metadata: Metadata = {
    title: "Timed desk | Pressroom",
}

export default function ReplayPage() {
    return (
        <Suspense fallback={<div className="min-h-dvh bg-surface" role="status" aria-label="Opening the timed desk" />}>
            <PressDesk />
        </Suspense>
    )
}

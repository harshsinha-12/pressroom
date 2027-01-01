import type { Metadata } from "next"
import { Suspense } from "react"
import PressDesk from "@/app/_components/press-desk/PressDesk"

export const metadata: Metadata = {
    title: "Desk | Pressroom",
}

export default function DeskPage() {
    return (
        <Suspense fallback={<DeskSkeleton />}>
            <PressDesk />
        </Suspense>
    )
}

function DeskSkeleton() {
    return (
        <div id="main" className="min-h-dvh bg-surface" role="status" aria-label="Opening the desk">
            <div className="h-14 border-b bg-background" />
            <div className="mx-auto w-full max-w-7xl animate-pulse px-4 pt-8 md:px-8">
                <div className="h-10 w-72 rounded-lg bg-secondary" />
                <div className="mt-3 h-5 w-full max-w-md rounded-md bg-secondary" />
                <div className="mt-6 h-36 rounded-2xl border bg-background" />
                <div className="mt-6 h-[34rem] rounded-2xl border bg-background" />
            </div>
        </div>
    )
}

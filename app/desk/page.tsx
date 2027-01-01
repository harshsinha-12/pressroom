import type { Metadata } from "next"
import { Suspense } from "react"
import ChatDesk from "@/app/_components/press-desk/ChatDesk"

export const metadata: Metadata = {
    title: "Desk | Pressroom",
}

export default function DeskPage() {
    return (
        <Suspense fallback={<DeskSkeleton />}>
            <ChatDesk />
        </Suspense>
    )
}

function DeskSkeleton() {
    return (
        <div id="main" className="min-h-dvh bg-surface" role="status" aria-label="Opening the desk">
            <div className="h-14 border-b bg-background" />
            <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 pt-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
                <div className="h-[70vh] animate-pulse rounded-2xl border bg-background" />
                <div className="h-64 animate-pulse rounded-2xl border bg-background" />
            </div>
        </div>
    )
}

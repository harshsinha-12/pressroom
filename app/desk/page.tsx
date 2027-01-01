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
        <div id="main" className="min-h-dvh bg-background" role="status" aria-label="Opening the desk">
            <div className="h-14 border-b" />
            <div className="mx-auto w-full max-w-3xl animate-pulse px-4 pt-10">
                <div className="h-10 w-72 rounded-lg bg-secondary" />
                <div className="mt-4 h-5 w-full max-w-md rounded-md bg-secondary" />
                <div className="mt-16 h-28 rounded-2xl border bg-secondary/60" />
            </div>
        </div>
    )
}

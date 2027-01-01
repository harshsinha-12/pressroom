import { Suspense } from "react"
import PressDesk from "@/app/_components/press-desk/PressDesk"

export default function DeskPage() {
    return (
        <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Opening the desk.</p>}>
            <PressDesk />
        </Suspense>
    )
}

"use client"

import { Volume2Icon, VolumeXIcon } from "lucide-react"
import { useEffect, useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"
import { isSoundOn, loadSoundPreference, playSound, setSoundOn, subscribeSound, type SoundKind } from "@/app/_lib/sound"

const KINDS = new Set<SoundKind>(["click", "select", "toggle", "play", "success", "error", "settle"])

function soundKind(value: string | null): SoundKind {
    return value && KINDS.has(value as SoundKind) ? (value as SoundKind) : "click"
}

export function SoundProvider({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        loadSoundPreference()
        const onPointer = (event: PointerEvent) => {
            if (event.button !== 0) return
            const target = event.target
            if (!(target instanceof Element)) return
            if (target.closest("input, textarea, select, [contenteditable='true']")) return
            const hit = target.closest("button, a[href], [role='button'], [role='tab'], summary")
            if (!hit) return
            if (hit instanceof HTMLButtonElement && hit.disabled) return
            if (hit.getAttribute("aria-disabled") === "true") return
            playSound(soundKind(hit.getAttribute("data-sound")))
        }
        document.addEventListener("pointerdown", onPointer, true)
        return () => document.removeEventListener("pointerdown", onPointer, true)
    }, [])

    return children
}

export function SoundToggle() {
    const on = useSyncExternalStore(
        (listener) => subscribeSound(() => listener()),
        isSoundOn,
        () => true
    )

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            data-sound="toggle"
            aria-pressed={on}
            aria-label="Click sounds"
            onClick={() => setSoundOn(!on)}
        >
            {on ? <Volume2Icon /> : <VolumeXIcon />}
        </Button>
    )
}

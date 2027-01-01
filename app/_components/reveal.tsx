"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

export default function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
    const ref = useRef<HTMLDivElement>(null)
    const [state, setState] = useState<"static" | "wait" | "in">("static")

    useEffect(() => {
        const node = ref.current
        if (!node) return
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        if (node.getBoundingClientRect().top < window.innerHeight) return
        setState("wait")
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry?.isIntersecting) return
                setState("in")
                observer.disconnect()
            },
            { rootMargin: "0px 0px -8% 0px" }
        )
        observer.observe(node)
        return () => observer.disconnect()
    }, [])

    return (
        <div
            ref={ref}
            className={`${state === "wait" ? "reveal-wait" : state === "in" ? "rise-in" : ""} ${className}`}
            style={state === "in" && delay ? { animationDelay: `${delay}ms` } : undefined}
        >
            {children}
        </div>
    )
}

"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null)
    const [shown, setShown] = useState(true)

    useEffect(() => {
        const node = ref.current
        if (!node) return
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const rect = node.getBoundingClientRect()
        if (rect.top < window.innerHeight * 0.92) return
        setShown(false)
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    setShown(true)
                    observer.disconnect()
                }
            },
            { threshold: 0.16 }
        )
        observer.observe(node)
        return () => observer.disconnect()
    }, [])

    return (
        <div ref={ref} className={`${shown ? "reveal-in" : "reveal-wait"} ${className}`}>
            {children}
        </div>
    )
}

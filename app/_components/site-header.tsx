"use client"

import Link from "next/link"
import { MenuIcon, XIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"

const LINKS = [
    { href: "/#incident", label: "Product" },
    { href: "/#rules", label: "Rules" },
    { href: "/#how", label: "How it works" },
    { href: "/#architecture", label: "Architecture" },
    { href: "/#cases", label: "Cases" },
]

export function Logo() {
    return (
        <span className="flex items-center gap-2 text-[0.9375rem] font-semibold tracking-tight">
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
                <rect x="7" y="2" width="14" height="18" rx="2.5" fill="var(--ink-red)" />
                <rect x="3" y="5" width="14" height="17" rx="2.5" fill="var(--primary)" stroke="#fff" strokeWidth="1.5" />
            </svg>
            Pressroom
        </span>
    )
}

/** The desk passes onStartTour because a link to /desk?tour=1 does nothing when that page is already open. */
export default function SiteHeader({ onStartTour }: { onStartTour?: () => void }) {
    const desk = onStartTour !== undefined
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLElement>(null)
    const toggleRef = useRef<HTMLButtonElement>(null)
    const menuLinks = [...LINKS, desk ? { href: "/", label: "Home" } : { href: "/desk", label: "Open app" }]

    useEffect(() => {
        if (!open) return
        const handleKey = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return
            setOpen(false)
            toggleRef.current?.focus()
        }
        const handlePointer = (event: PointerEvent) => {
            if (event.target instanceof Node && !ref.current?.contains(event.target)) setOpen(false)
        }
        document.addEventListener("keydown", handleKey)
        document.addEventListener("pointerdown", handlePointer)
        return () => {
            document.removeEventListener("keydown", handleKey)
            document.removeEventListener("pointerdown", handlePointer)
        }
    }, [open])

    return (
        <header ref={ref} className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 md:grid md:grid-cols-[1fr_auto_1fr] md:px-8">
                <Link href="/" className="w-fit rounded-md" aria-label="Pressroom home">
                    <Logo />
                </Link>
                <nav aria-label="Main" className="hidden items-center gap-1 text-sm text-muted-foreground md:flex">
                    {LINKS.map((link) => (
                        <Link key={link.href} href={link.href} className="rounded-md px-3 py-1.5 transition-colors hover:bg-secondary hover:text-foreground">
                            {link.label}
                        </Link>
                    ))}
                </nav>
                <div className="flex items-center justify-end gap-2">
                    <Link href={desk ? "/" : "/desk"} className={`${buttonVariants({ variant: "ghost", size: "lg" })} max-md:hidden`}>
                        {desk ? "Home" : "Open app"}
                    </Link>
                    {desk ? (
                        <Button type="button" size="lg" onClick={onStartTour}>
                            Take the tour
                        </Button>
                    ) : (
                        <Link href="/desk?tour=1" className={buttonVariants({ size: "lg" })}>
                            Start tour
                        </Link>
                    )}
                    <Button
                        ref={toggleRef}
                        type="button"
                        variant="outline"
                        size="icon-lg"
                        className="md:hidden"
                        aria-expanded={open}
                        aria-controls="mobile-menu"
                        aria-label={open ? "Close menu" : "Open menu"}
                        onClick={() => setOpen((current) => !current)}
                    >
                        {open ? <XIcon /> : <MenuIcon />}
                    </Button>
                </div>
            </div>
            {open ? (
                <nav
                    id="mobile-menu"
                    aria-label="Mobile"
                    className="swap-in absolute inset-x-0 top-full border-b bg-background px-4 pt-1 pb-3 shadow-[0_16px_32px_-12px_rgb(31_47_94/18%)] md:hidden"
                >
                    {menuLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setOpen(false)}
                            className="flex h-12 items-center border-b text-base font-medium last:border-b-0"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
            ) : null}
        </header>
    )
}

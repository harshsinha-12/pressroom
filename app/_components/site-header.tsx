import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

const LINKS = [
    { href: "/#incident", label: "Product" },
    { href: "/#rules", label: "Rules" },
    { href: "/#how", label: "How it works" },
    { href: "/#cases", label: "Cases" },
]

export default function SiteHeader({ desk = false }: { desk?: boolean }) {
    return (
        <header className="sticky top-0 z-30 border-b border-[#111318]/8 bg-white/90 backdrop-blur-md">
            <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
                <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                    <span className="grid size-6 place-items-center rounded-md bg-[#1d4ed8] text-[11px] font-semibold text-white">P</span>
                    Pressroom
                </Link>
                <nav className="hidden items-center gap-6 text-sm text-[#5c6573] md:flex">
                    {LINKS.map((link) => (
                        <Link key={link.href} href={link.href} className="transition-colors hover:text-[#111318]">
                            {link.label}
                        </Link>
                    ))}
                </nav>
                <div className="flex items-center gap-2">
                    {desk ? (
                        <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                            Home
                        </Link>
                    ) : (
                        <Link href="/desk" className={`${buttonVariants({ variant: "ghost", size: "sm" })} max-md:hidden`}>
                            Open app
                        </Link>
                    )}
                    <Link href="/desk?tour=1" className={buttonVariants({ size: "sm" })}>
                        Start tour
                    </Link>
                </div>
            </div>
        </header>
    )
}

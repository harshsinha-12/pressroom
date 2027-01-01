import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

const LINKS = [
    { href: "/#incident", label: "The incident" },
    { href: "/#rules", label: "Rules" },
    { href: "/#how", label: "How it works" },
    { href: "/#cases", label: "Cases" },
]

export default function SiteHeader({ desk = false }: { desk?: boolean }) {
    return (
        <header className="sticky top-0 z-30 border-b border-white/8 bg-[#08090a]/85 backdrop-blur-md">
            <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
                <Link href="/" className="flex items-center gap-2 text-sm font-medium tracking-tight">
                    <span className="size-2 rounded-full bg-[#c45c4a]" />
                    Pressroom
                </Link>
                <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
                    {LINKS.map((link) => (
                        <Link key={link.href} href={link.href} className="hover:text-foreground">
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
                        <Link href="/desk" className={`${buttonVariants({ variant: "ghost", size: "sm" })} hidden sm:inline-flex`}>
                            Open the desk
                        </Link>
                    )}
                    <Link href="/desk?tour=1" className={buttonVariants({ size: "sm" })}>
                        Start the tour
                    </Link>
                </div>
            </div>
        </header>
    )
}

import type { ShopSecond } from "../declarations/pressroom"

export function shopSecond(value: number): ShopSecond {
    if (!Number.isInteger(value) || value < 0) throw new Error("Shop time must be a whole second")
    return value as ShopSecond
}

export function formatClock(second: ShopSecond): string {
    const total = 9 * 3600 + second
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = total % 60
    return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":")
}

const COOKIE = "pressroom_vid"
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function readVisitorId(request: Request): string | null {
    const header = request.headers.get("cookie") ?? ""
    for (const part of header.split(";")) {
        const [name, ...rest] = part.trim().split("=")
        if (name !== COOKIE) continue
        const value = rest.join("=").trim()
        return ID.test(value) ? value : null
    }
    return null
}

export function newVisitorId(): string {
    return crypto.randomUUID()
}

export function visitorCookie(id: string): string {
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : ""
    return `${COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`
}

export function withVisitorCookie(response: Response, id: string, issued: boolean): Response {
    if (!issued) return response
    const headers = new Headers(response.headers)
    headers.append("Set-Cookie", visitorCookie(id))
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

import { newVisitorId, readVisitorId, visitorCookie } from "@/app/_lib/visitor"

export async function GET(request: Request): Promise<Response> {
    const site = request.headers.get("sec-fetch-site")
    if (site && site !== "same-origin" && site !== "none")
        return Response.json({ message: "Forbidden" }, { status: 403 })

    const existing = readVisitorId(request)
    const id = existing ?? newVisitorId()
    const headers = new Headers({ "Content-Type": "application/json" })
    if (!existing) headers.append("Set-Cookie", visitorCookie(id))
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers })
}

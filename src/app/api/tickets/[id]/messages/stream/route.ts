import { NextRequest } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import { publish, subscribe } from "@/lib/ticket-sse"

export const runtime = "nodejs"

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getServerSession(authOptions)
    if (!session) {
        return new Response("Unauthorized", { status: 401 })
    }

    const ticket = await db.ticket.findUnique({ where: { id: params.id } })
    if (!ticket) {
        return new Response("Not found", { status: 404 })
    }

    const isOwner = session.user.role === "OWNER"
    if (isOwner && ticket.userId !== session.user.id) {
        return new Response("Forbidden", { status: 403 })
    }

    // If owner and ticket is closed/resolved, block stream access
    if (isOwner && (ticket.status === "RESOLVED" || ticket.status === "CLOSED")) {
        return new Response("Ticket closed", { status: 403 })
    }

    const channel = `ticket:${params.id}`

    let hb: ReturnType<typeof setInterval> | undefined
    let unsub: (() => void) | undefined

    const cleanup = () => {
        if (hb) {
            clearInterval(hb)
            hb = undefined
        }
        if (unsub) {
            try { unsub() } catch { }
            unsub = undefined
        }
    }

    const stream = new ReadableStream({
        start(controller) {
            const encoder = new TextEncoder()
            const safeEnqueue = (chunk: string) => {
                try {
                    controller.enqueue(encoder.encode(chunk))
                } catch {
                    // controller already closed; ignore
                }
            }
            const send = (event: string, data: any) => {
                safeEnqueue(`event: ${event}\n`)
                safeEnqueue(`data: ${JSON.stringify(data)}\n\n`)
            }

            unsub = subscribe(channel, (msg) => send("message", msg))
            // heartbeat to keep connection alive
            hb = setInterval(() => safeEnqueue(`: keepalive\n\n`), 20000)

            // Send a ready signal
            send("ready", { ok: true })
        },
        cancel() {
            cleanup()
        }
    })

    // Also clean up on request abort (client disconnect)
    try {
        const abortHandler = () => cleanup()
        // @ts-ignore - NextRequest has .signal in runtime
        request.signal?.addEventListener?.("abort", abortHandler)
    } catch { }

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
        }
    })
}

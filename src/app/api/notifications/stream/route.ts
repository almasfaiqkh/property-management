import { NextRequest } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { subscribe } from "@/lib/ticket-sse"

export const runtime = "nodejs"

export async function GET(request: NextRequest) {
    const session = await getServerSession(authOptions)
    if (!session) {
        return new Response("Unauthorized", { status: 401 })
    }

    const userChannel = `user:${session.user.id}`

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
                try { controller.enqueue(encoder.encode(chunk)) } catch { }
            }
            const send = (event: string, data: any) => {
                safeEnqueue(`event: ${event}\n`)
                safeEnqueue(`data: ${JSON.stringify(data)}\n\n`)
            }

            unsub = subscribe(userChannel, (payload) => send("notify", payload))
            hb = setInterval(() => safeEnqueue(`: keepalive\n\n`), 20000)
            send("ready", { ok: true })
        },
        cancel() { cleanup() }
    })

    try {
        // @ts-ignore
        request.signal?.addEventListener?.("abort", () => cleanup())
    } catch { }

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
        }
    })
}

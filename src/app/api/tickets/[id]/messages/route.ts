import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import { publish } from "@/lib/ticket-sse"

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const ticket = await db.ticket.findUnique({ where: { id: params.id } })
        if (!ticket) {
            return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
        }

        const isOwner = session.user.role === "OWNER"
        if (isOwner && ticket.userId !== session.user.id) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        // If owner and ticket is closed/resolved, disallow sending messages
        if (isOwner && (ticket.status === "RESOLVED" || ticket.status === "CLOSED")) {
            return NextResponse.json({ error: "Ticket closed" }, { status: 403 })
        }

        // If owner and ticket is closed/resolved, disallow reading messages via API (UI redirects anyway)
        if (isOwner && (ticket.status === "RESOLVED" || ticket.status === "CLOSED")) {
            return NextResponse.json({ error: "Ticket closed" }, { status: 403 })
        }

        const messages = await db.ticketMessage.findMany({
            where: { ticketId: params.id },
            orderBy: { createdAt: "asc" },
            include: {
                sender: { select: { id: true, name: true, role: true } },
            },
        })

        return NextResponse.json(messages)
    } catch (error) {
        console.error("Ticket messages GET error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const ticket = await db.ticket.findUnique({ where: { id: params.id } })
        if (!ticket) {
            return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
        }

        const isOwner = session.user.role === "OWNER"
        if (isOwner && ticket.userId !== session.user.id) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const { content } = await request.json()
        if (!content || typeof content !== "string" || content.trim().length === 0) {
            return NextResponse.json({ error: "Content is required" }, { status: 400 })
        }

        const message = await db.ticketMessage.create({
            data: {
                ticketId: params.id,
                senderId: session.user.id,
                content: content.trim(),
            },
            include: {
                sender: { select: { id: true, name: true, role: true } },
            },
        })

        // Touch ticket updatedAt and optionally set status to IN_PROGRESS on first admin reply
        if (session.user.role === "ADMIN" && ticket.status === "OPEN") {
            await db.ticket.update({
                where: { id: params.id },
                data: { status: "IN_PROGRESS" },
            })
        } else {
            await db.ticket.update({ where: { id: params.id }, data: { updatedAt: new Date() } })
        }

        // Broadcast to ticket SSE subscribers
        try {
            publish(`ticket:${params.id}`, message)
        } catch { }

        // Owner notification: when admin replies, notify the ticket owner via user channel
        try {
            if (session.user.role === "ADMIN") {
                const t = await db.ticket.findUnique({ where: { id: params.id } })
                if (t) {
                    publish(`user:${t.userId}`, {
                        type: "notify",
                        ticketId: t.id,
                        title: t.title,
                        preview: content.toString().slice(0, 140),
                        at: new Date().toISOString(),
                    })
                }
            }
        } catch { }

        return NextResponse.json(message, { status: 201 })
    } catch (error) {
        console.error("Ticket messages POST error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}

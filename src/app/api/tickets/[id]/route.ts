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

    const ticket = await db.ticket.findUnique({
      where: { id: params.id },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    // Check if user has access to this ticket
    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && ticket.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    return NextResponse.json(ticket)
  } catch (error) {
    console.error("Ticket GET error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { title, description, status } = await request.json()

    // Check if ticket exists and user has access
    const existingTicket = await db.ticket.findUnique({
      where: { id: params.id }
    })

    if (!existingTicket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingTicket.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const ticket = await db.ticket.update({
      where: { id: params.id },
      data: {
        ...(title && { title }),
        ...(description && { description }),
        ...(status && { status: status.toUpperCase() })
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    // Broadcast status change to SSE subscribers
    if (status) {
      try {
        publish(`ticket:${params.id}`, { type: "status", status: ticket.status })
      } catch { }
    }

    return NextResponse.json(ticket)
  } catch (error) {
    console.error("Ticket PUT error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if ticket exists and user has access
    const existingTicket = await db.ticket.findUnique({
      where: { id: params.id }
    })

    if (!existingTicket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingTicket.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.ticket.delete({
      where: { id: params.id }
    })

    // Notify live clients that this ticket was deleted
    try {
      publish(`ticket:${params.id}`, { type: "deleted" })
    } catch { }

    return NextResponse.json({ message: "Ticket deleted successfully" })
  } catch (error) {
    console.error("Ticket DELETE error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
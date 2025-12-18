import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")

    const userRole = session.user.role
    const userId = session.user.id

    let whereClause: any = {}

    // If user is owner, only show their tickets
    if (userRole === "OWNER") {
      whereClause.userId = userId
    }

    // Filter by status if provided
    if (status) {
      whereClause.status = status.toUpperCase()
    }

    const tickets = await db.ticket.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(tickets)
  } catch (error) {
    console.error("Tickets GET error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { title, description } = await request.json()

    if (!title || !description) {
      return NextResponse.json(
        { error: "Title and description are required" },
        { status: 400 }
      )
    }

    const userId = session.user.id

    const ticket = await db.ticket.create({
      data: {
        title,
        description,
        userId,
        status: "OPEN"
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

    // Create the first message from the description as initial chat content
    try {
      await db.ticketMessage.create({
        data: {
          ticketId: ticket.id,
          senderId: userId,
          content: description,
        },
      })
    } catch (e) {
      console.error("Failed to create initial ticket message:", e)
    }

    return NextResponse.json(ticket, { status: 201 })
  } catch (error) {
    console.error("Tickets POST error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
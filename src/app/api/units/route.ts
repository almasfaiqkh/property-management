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
    const propertyId = searchParams.get("propertyId")

    const userRole = session.user.role
    const userId = session.user.id

    let whereClause: any = {}
    
    // If user is owner, only show their units
    if (userRole === "OWNER") {
      whereClause.property = {
        ownerId: userId
      }
    }

    // Filter by status if provided
    if (status) {
      whereClause.status = status.toUpperCase()
    }

    // Filter by property if provided
    if (propertyId) {
      whereClause.propertyId = propertyId
    }

    const units = await db.propertyUnit.findMany({
      where: whereClause,
      include: {
        property: {
          select: {
            id: true,
            name: true,
            type: true
          }
        },
        tenants: {
          where: {
            status: "ACTIVE"
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(units)
  } catch (error) {
    console.error("Units GET error:", error)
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

    const { propertyId, unitName, price, notes, status } = await request.json()

    if (!propertyId || !unitName || !price) {
      return NextResponse.json(
        { error: "PropertyId, unitName, and price are required" },
        { status: 400 }
      )
    }

    const userRole = session.user.role
    const userId = session.user.id

    // Check if property exists and user has access
    const property = await db.property.findUnique({
      where: { id: propertyId }
    })

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 })
    }

    if (userRole === "OWNER" && property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const unit = await db.propertyUnit.create({
      data: {
        propertyId,
        unitName,
        price: parseFloat(price),
        notes: notes || "",
        status: status ? status.toUpperCase() : "EMPTY"
      },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            type: true
          }
        }
      }
    })

    return NextResponse.json(unit, { status: 201 })
  } catch (error) {
    console.error("Units POST error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
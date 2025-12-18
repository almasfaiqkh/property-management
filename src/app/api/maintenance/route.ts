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
    
    // If user is owner, only show their maintenance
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

    const maintenance = await db.maintenance.findMany({
      where: whereClause,
      include: {
        property: {
          select: {
            id: true,
            name: true,
            type: true
          }
        },
        unit: {
          select: {
            id: true,
            unitName: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(maintenance)
  } catch (error) {
    console.error("Maintenance GET error:", error)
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

    const { propertyId, unitId, description, cost, status, beforePhoto, afterPhoto } = await request.json()

    if (!propertyId || !description) {
      return NextResponse.json(
        { error: "PropertyId and description are required" },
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

    // If unitId is provided, check if unit exists
    if (unitId) {
      const unit = await db.propertyUnit.findUnique({
        where: { id: unitId }
      })

      if (!unit) {
        return NextResponse.json({ error: "Unit not found" }, { status: 404 })
      }
    }

    const maintenance = await db.maintenance.create({
      data: {
        propertyId,
        unitId: unitId || null,
        description,
        cost: cost ? parseFloat(cost) : null,
        status: status ? status.toUpperCase() : "PENDING",
        beforePhoto,
        afterPhoto
      },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            type: true
          }
        },
        unit: {
          select: {
            id: true,
            unitName: true
          }
        }
      }
    })

    return NextResponse.json(maintenance, { status: 201 })
  } catch (error) {
    console.error("Maintenance POST error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
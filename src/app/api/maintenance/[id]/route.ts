import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const maintenance = await db.maintenance.findUnique({
      where: { id: params.id },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            type: true,
            ownerId: true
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

    if (!maintenance) {
      return NextResponse.json({ error: "Maintenance not found" }, { status: 404 })
    }

    // Check if user has access to this maintenance
    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && maintenance.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    return NextResponse.json(maintenance)
  } catch (error) {
    console.error("Maintenance GET error:", error)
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

    const { propertyId, unitId, description, cost, status, beforePhoto, afterPhoto } = await request.json()

    // Check if maintenance exists and user has access
    const existingMaintenance = await db.maintenance.findUnique({
      where: { id: params.id },
      include: {
        property: true
      }
    })

    if (!existingMaintenance) {
      return NextResponse.json({ error: "Maintenance not found" }, { status: 404 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingMaintenance.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // If propertyId is being changed, check access
    if (propertyId && propertyId !== existingMaintenance.propertyId) {
      const property = await db.property.findUnique({
        where: { id: propertyId }
      })

      if (!property) {
        return NextResponse.json({ error: "Property not found" }, { status: 404 })
      }

      if (userRole === "OWNER" && property.ownerId !== userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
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

    const maintenance = await db.maintenance.update({
      where: { id: params.id },
      data: {
        ...(propertyId && { propertyId }),
        ...(unitId !== undefined && { unitId: unitId || null }),
        ...(description && { description }),
        ...(cost !== undefined && { cost: cost ? parseFloat(cost) : null }),
        ...(status && { status: status.toUpperCase() }),
        ...(beforePhoto !== undefined && { beforePhoto }),
        ...(afterPhoto !== undefined && { afterPhoto })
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

    return NextResponse.json(maintenance)
  } catch (error) {
    console.error("Maintenance PUT error:", error)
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

    // Check if maintenance exists and user has access
    const existingMaintenance = await db.maintenance.findUnique({
      where: { id: params.id },
      include: {
        property: true
      }
    })

    if (!existingMaintenance) {
      return NextResponse.json({ error: "Maintenance not found" }, { status: 404 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingMaintenance.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.maintenance.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: "Maintenance deleted successfully" })
  } catch (error) {
    console.error("Maintenance DELETE error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
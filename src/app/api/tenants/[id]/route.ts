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

    const tenant = await db.tenant.findUnique({
      where: { id: params.id },
      include: {
        unit: {
          include: {
            property: true
          }
        }
      }
    })

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 })
    }

    // Check if user has access to this tenant
    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && tenant.unit.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    return NextResponse.json(tenant)
  } catch (error) {
    console.error("Tenant GET error:", error)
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

    const { name, phone, idCard, startDate, endDate, unitId } = await request.json()

    // Check if tenant exists and user has access
    const existingTenant = await db.tenant.findUnique({
      where: { id: params.id },
      include: {
        unit: {
          include: {
            property: true
          }
        }
      }
    })

    if (!existingTenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingTenant.unit.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // If unitId is being changed, check availability and permissions
    if (unitId && unitId !== existingTenant.unitId) {
      const newUnit = await db.propertyUnit.findUnique({
        where: { id: unitId },
        include: {
          property: true
        }
      })

      if (!newUnit) {
        return NextResponse.json({ error: "New unit not found" }, { status: 404 })
      }

      if (newUnit.status !== "EMPTY") {
        return NextResponse.json({ error: "New unit is not available" }, { status: 400 })
      }

      if (userRole === "OWNER" && newUnit.property.ownerId !== userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
    }

    const tenant = await db.$transaction(async (tx) => {
      // Update tenant
      const updatedTenant = await tx.tenant.update({
        where: { id: params.id },
        data: {
          ...(name && { name }),
          ...(phone && { phone }),
          ...(idCard && { idCard }),
          ...(startDate && { startDate: new Date(startDate) }),
          ...(endDate && { endDate: new Date(endDate) }),
          ...(unitId && { unitId })
        },
        include: {
          unit: {
            include: {
              property: {
                select: {
                  name: true,
                  type: true
                }
              }
            }
          }
        }
      })

      // If unit changed, update unit statuses
      if (unitId && unitId !== existingTenant.unitId) {
        // Set old unit to EMPTY
        await tx.propertyUnit.update({
          where: { id: existingTenant.unitId },
          data: { status: "EMPTY" }
        })

        // Set new unit to OCCUPIED
        await tx.propertyUnit.update({
          where: { id: unitId },
          data: { status: "OCCUPIED" }
        })
      }

      return updatedTenant
    })

    return NextResponse.json(tenant)
  } catch (error) {
    console.error("Tenant PUT error:", error)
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

    // Check if tenant exists and user has access
    const existingTenant = await db.tenant.findUnique({
      where: { id: params.id },
      include: {
        unit: {
          include: {
            property: true
          }
        }
      }
    })

    if (!existingTenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingTenant.unit.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.$transaction(async (tx) => {
      // Delete tenant
      await tx.tenant.delete({
        where: { id: params.id }
      })

      // Update unit status to EMPTY
      await tx.propertyUnit.update({
        where: { id: existingTenant.unitId },
        data: { status: "EMPTY" }
      })
    })

    return NextResponse.json({ message: "Tenant deleted successfully" })
  } catch (error) {
    console.error("Tenant DELETE error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
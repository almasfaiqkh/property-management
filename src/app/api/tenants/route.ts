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

    const userRole = session.user.role
    const userId = session.user.id

    let whereClause = {}
    
    // If user is owner, only show their tenants
    if (userRole === "OWNER") {
      whereClause = {
        unit: {
          property: {
            ownerId: userId
          }
        }
      }
    }

    const tenants = await db.tenant.findMany({
      where: whereClause,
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
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(tenants)
  } catch (error) {
    console.error("Tenants GET error:", error)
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

    const { name, phone, idCard, startDate, endDate, unitId } = await request.json()

    if (!name || !phone || !idCard || !startDate || !endDate || !unitId) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      )
    }

    const userRole = session.user.role
    const userId = session.user.id

    // Check if unit exists and is available
    const unit = await db.propertyUnit.findUnique({
      where: { id: unitId },
      include: {
        property: true
      }
    })

    if (!unit) {
      return NextResponse.json({ error: "Unit not found" }, { status: 404 })
    }

    if (unit.status !== "EMPTY") {
      return NextResponse.json({ error: "Unit is not available" }, { status: 400 })
    }

    // Check if user has access to this unit
    if (userRole === "OWNER" && unit.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Create tenant and update unit status in a transaction
    const result = await db.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name,
          phone,
          idCard,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          unitId,
          status: "ACTIVE"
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

      // Update unit status to OCCUPIED
      await tx.propertyUnit.update({
        where: { id: unitId },
        data: { status: "OCCUPIED" }
      })

      return tenant
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error("Tenants POST error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
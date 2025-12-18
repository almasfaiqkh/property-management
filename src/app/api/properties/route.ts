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

    // If user is owner, only show their properties
    if (userRole === "OWNER") {
      whereClause = {
        ownerId: userId
      }
    }

    const baseProperties = await db.property.findMany({
      where: whereClause,
      include: {
        owner: {
          select: {
            name: true,
            email: true
          }
        },
        _count: {
          select: {
            units: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    // Compute tenants count per property (via related units)
    const properties = await Promise.all(
      baseProperties.map(async (p) => {
        const tenantsCount = await db.tenant.count({
          where: { unit: { propertyId: p.id } }
        })
        return {
          ...p,
          _count: {
            ...p._count,
            tenants: tenantsCount,
          },
        }
      })
    )

    return NextResponse.json(properties)
  } catch (error) {
    console.error("Properties GET error:", error)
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

    const { name, type, address, description, totalUnit, ownerId: bodyOwnerId } = await request.json()

    if (!name || !type || !address || !totalUnit) {
      return NextResponse.json(
        { error: "Name, type, address, and totalUnit are required" },
        { status: 400 }
      )
    }

    const userRole = session.user.role
    const userId = session.user.id

    // Decide ownerId based on role and provided payload
    let ownerId = userId

    if (userRole === "ADMIN") {
      if (bodyOwnerId) {
        const owner = await db.user.findUnique({ where: { id: bodyOwnerId } })
        if (!owner) {
          return NextResponse.json({ error: "Owner not found" }, { status: 400 })
        }
        if (owner.role !== "OWNER") {
          return NextResponse.json({ error: "Selected user is not an owner" }, { status: 400 })
        }
        ownerId = owner.id
      } else {
        // Fallback to current user (existing behavior)
        ownerId = userId
      }
    }

    const created = await db.property.create({
      data: {
        name,
        type: type.toUpperCase(),
        address,
        description,
        totalUnit: parseInt(totalUnit),
        ownerId
      },
      include: {
        owner: {
          select: {
            name: true,
            email: true
          }
        },
        _count: {
          select: {
            units: true
          }
        }
      }
    })

    const tenantsCount = await db.tenant.count({ where: { unit: { propertyId: created.id } } })
    const property = { ...created, _count: { ...created._count, tenants: tenantsCount } }

    return NextResponse.json(property, { status: 201 })
  } catch (error) {
    console.error("Properties POST error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
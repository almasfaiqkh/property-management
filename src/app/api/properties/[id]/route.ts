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

    const property = await db.property.findUnique({
      where: { id: params.id },
      include: {
        owner: {
          select: {
            name: true,
            email: true
          }
        },
        units: {
          include: {
            tenants: {
              where: {
                status: "ACTIVE"
              }
            }
          }
        },
        _count: {
          select: {
            units: true
          }
        }
      }
    })

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 })
    }

    // Check if user has access to this property
    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const tenantsCount = await db.tenant.count({ where: { unit: { propertyId: params.id } } })
    const response = property ? { ...property, _count: { ...property._count, tenants: tenantsCount } } : null

    return NextResponse.json(response)
  } catch (error) {
    console.error("Property GET error:", error)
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

    const { name, type, address, description, totalUnit } = await request.json()

    // Check if property exists and user has access
    const existingProperty = await db.property.findUnique({
      where: { id: params.id }
    })

    if (!existingProperty) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingProperty.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const property = await db.property.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(type && { type: type.toUpperCase() }),
        ...(address && { address }),
        ...(description !== undefined && { description }),
        ...(totalUnit && { totalUnit: parseInt(totalUnit) })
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
    const tenantsCount = await db.tenant.count({ where: { unit: { propertyId: params.id } } })
    const response = { ...property, _count: { ...property._count, tenants: tenantsCount } }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Property PUT error:", error)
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

    // Check if property exists and user has access
    const existingProperty = await db.property.findUnique({
      where: { id: params.id }
    })

    if (!existingProperty) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingProperty.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.property.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: "Property deleted successfully" })
  } catch (error) {
    console.error("Property DELETE error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
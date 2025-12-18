import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function POST(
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

    if (existingTenant.status !== "ACTIVE") {
      return NextResponse.json({ error: "Tenant is not active" }, { status: 400 })
    }

    const userRole = session.user.role
    const userId = session.user.id

    if (userRole === "OWNER" && existingTenant.unit.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.$transaction(async (tx) => {
      // Update tenant status to CHECKOUT
      await tx.tenant.update({
        where: { id: params.id },
        data: { status: "CHECKOUT" }
      })

      // Update unit status to EMPTY
      await tx.propertyUnit.update({
        where: { id: existingTenant.unitId },
        data: { status: "EMPTY" }
      })
    })

    return NextResponse.json({ message: "Tenant checked out successfully" })
  } catch (error) {
    console.error("Tenant checkout error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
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
    const month = searchParams.get("month")
    const tenantId = searchParams.get("tenantId")

    const userRole = session.user.role
    const userId = session.user.id

    let whereClause: any = {}

    // If user is owner, only show their payments
    if (userRole === "OWNER") {
      whereClause.tenant = {
        unit: {
          property: {
            ownerId: userId
          }
        }
      }
    }

    // Filter by status if provided
    if (status) {
      whereClause.status = status.toUpperCase()
    }

    // Filter by month if provided
    if (month) {
      whereClause.month = month
    }

    // Filter by tenant if provided
    if (tenantId) {
      whereClause.tenantId = tenantId
    }

    const payments = await db.payment.findMany({
      where: whereClause,
      include: {
        tenant: {
          include: {
            unit: {
              include: {
                property: {
                  select: {
                    name: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(payments)
  } catch (error) {
    console.error("Payments GET error:", error)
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

    const { tenantId, amount, month, status, proofImage } = await request.json()

    if (!tenantId || !amount || !month || !status) {
      return NextResponse.json(
        { error: "TenantId, amount, month, and status are required" },
        { status: 400 }
      )
    }

    const userRole = session.user.role
    const userId = session.user.id

    // Check if tenant exists and user has access
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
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

    if (userRole === "OWNER" && tenant.unit.property.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Check if payment already exists for this tenant and month
    const existingPayment = await db.payment.findFirst({
      where: {
        tenantId,
        month
      }
    })

    if (existingPayment) {
      return NextResponse.json(
        { error: "Payment already exists for this tenant and month" },
        { status: 400 }
      )
    }

    const payment = await db.payment.create({
      data: {
        tenantId,
        unitId: tenant.unitId,
        amount: parseFloat(amount),
        month,
        status: status.toUpperCase(),
        proofImage
      },
      include: {
        tenant: {
          include: {
            unit: {
              include: {
                property: {
                  select: {
                    name: true
                  }
                }
              }
            }
          }
        }
      }
    })

    return NextResponse.json(payment, { status: 201 })
  } catch (error) {
    console.error("Payments POST error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
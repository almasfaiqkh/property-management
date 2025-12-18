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
    const year = searchParams.get("year") || new Date().getFullYear().toString()
    const propertyId = searchParams.get("propertyId")

    const userRole = session.user.role
    const userId = session.user.id

    let whereClause: any = {}
    
    // If user is owner, only show their properties
    if (userRole === "OWNER") {
      whereClause.ownerId = userId
    }

    // Filter by property if provided
    if (propertyId && propertyId !== "all") {
      whereClause.id = propertyId
    }

    // Get properties
    const properties = await db.property.findMany({
      where: whereClause,
      include: {
        units: {
          include: {
            tenants: {
              where: {
                status: "ACTIVE"
              }
            },
            payments: {
              where: {
                month: {
                  startsWith: year
                }
              }
            }
          }
        }
      }
    })

    // Calculate summary statistics
    let totalRevenue = 0
    let totalUnits = 0
    let occupiedUnits = 0
    let totalTenants = 0

    properties.forEach(property => {
      property.units.forEach(unit => {
        totalUnits++
        if (unit.status === "OCCUPIED") {
          occupiedUnits++
        }
        totalTenants += unit.tenants.length
        
        // Calculate revenue from payments in the selected year
        unit.payments.forEach(payment => {
          if (payment.status === "PAID") {
            totalRevenue += payment.amount
          }
        })
      })
    })

    const averageOccupancyRate = totalUnits > 0 ? (occupiedUnits / totalUnits * 100) : 0

    // Generate monthly revenue data
    const monthlyRevenue = []
    const occupancyRate = []

    for (let month = 1; month <= 12; month++) {
      const monthStr = `${year}-${month.toString().padStart(2, '0')}`
      let monthRevenue = 0
      let monthOccupiedUnits = 0
      let monthTotalUnits = 0

      properties.forEach(property => {
        property.units.forEach(unit => {
          monthTotalUnits++
          if (unit.status === "OCCUPIED") {
            monthOccupiedUnits++
          }
          
          // Add revenue from payments for this month
          unit.payments.forEach(payment => {
            if (payment.month === monthStr && payment.status === "PAID") {
              monthRevenue += payment.amount
            }
          })
        })
      })

      const monthOccupancyRate = monthTotalUnits > 0 ? (monthOccupiedUnits / monthTotalUnits * 100) : 0

      monthlyRevenue.push({
        month: monthStr,
        revenue: monthRevenue,
        property: "All Properties"
      })

      occupancyRate.push({
        month: monthStr,
        rate: monthOccupancyRate,
        property: "All Properties"
      })
    }

    // Generate property distribution data
    const propertyTypeCount: { [key: string]: number } = {}
    properties.forEach(property => {
      const type = property.type
      propertyTypeCount[type] = (propertyTypeCount[type] || 0) + property.units.length
    })

    const propertyDistribution = Object.entries(propertyTypeCount).map(([type, count]) => ({
      name: type,
      value: count,
      type
    }))

    // Generate payment status data for current month
    const currentMonth = new Date().toISOString().slice(0, 7)
    let paidCount = 0
    let pendingCount = 0
    let lateCount = 0

    properties.forEach(property => {
      property.units.forEach(unit => {
        unit.payments.forEach(payment => {
          if (payment.month === currentMonth) {
            switch (payment.status) {
              case "PAID":
                paidCount++
                break
              case "PENDING":
                pendingCount++
                break
              case "LATE":
                lateCount++
                break
            }
          }
        })
      })
    })

    const totalPayments = paidCount + pendingCount + lateCount
    const paymentStatus = [
      {
        status: "PAID",
        count: paidCount,
        percentage: totalPayments > 0 ? (paidCount / totalPayments * 100) : 0
      },
      {
        status: "PENDING",
        count: pendingCount,
        percentage: totalPayments > 0 ? (pendingCount / totalPayments * 100) : 0
      },
      {
        status: "LATE",
        count: lateCount,
        percentage: totalPayments > 0 ? (lateCount / totalPayments * 100) : 0
      }
    ]

    const reportData = {
      monthlyRevenue,
      occupancyRate,
      propertyDistribution,
      paymentStatus,
      summary: {
        totalRevenue,
        totalProperties: properties.length,
        totalUnits,
        occupiedUnits,
        averageOccupancyRate,
        totalTenants
      }
    }

    return NextResponse.json(reportData)
  } catch (error) {
    console.error("Reports GET error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
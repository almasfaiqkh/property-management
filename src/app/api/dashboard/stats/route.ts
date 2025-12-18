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

    // Get total properties
    const totalProperties = await db.property.count({
      where: whereClause
    })

    // Get properties with units for detailed stats
    const properties = await db.property.findMany({
      where: whereClause,
      include: {
        units: {
          include: {
            tenants: {
              where: {
                status: "ACTIVE"
              }
            }
          }
        }
      }
    })

    // Calculate stats
    let totalUnits = 0
    let occupiedUnits = 0
    let totalTenants = 0
    let monthlyRevenue = 0

    properties.forEach(property => {
      property.units.forEach(unit => {
        totalUnits++
        if (unit.status === "OCCUPIED") {
          occupiedUnits++
        }
        totalTenants += unit.tenants.length
        
        // Calculate monthly revenue from occupied units
        if (unit.status === "OCCUPIED") {
          monthlyRevenue += unit.price
        }
      })
    })

    // Get pending maintenance count
    const pendingMaintenance = await db.maintenance.count({
      where: {
        status: "PENDING",
        ...(userRole === "OWNER" && {
          property: {
            ownerId: userId
          }
        })
      }
    })

    const stats = {
      totalProperties,
      totalUnits,
      occupiedUnits,
      totalTenants,
      monthlyRevenue,
      pendingMaintenance
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error("Dashboard stats error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
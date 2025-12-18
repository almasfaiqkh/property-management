import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import bcrypt from "bcryptjs"

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)

        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // Only admins can list users
        if (session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const roleParam = searchParams.get("role")

        const where: any = {}
        if (roleParam) {
            where.role = roleParam.toUpperCase()
        }

        const users = await db.user.findMany({
            where,
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
            },
            orderBy: { name: "asc" }
        })

        return NextResponse.json(users)
    } catch (error) {
        console.error("Users GET error:", error)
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

        if (session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const { name, email, phone, password } = await request.json()

        if (!name || !email || !password) {
            return NextResponse.json({ error: "Name, email and password are required" }, { status: 400 })
        }

        const existing = await db.user.findUnique({ where: { email } })
        if (existing) {
            return NextResponse.json({ error: "Email already in use" }, { status: 400 })
        }

        const hashed = await bcrypt.hash(password, 10)
        const user = await db.user.create({
            data: {
                name,
                email,
                phone: phone || null,
                password: hashed,
                role: "OWNER",
            },
            select: { id: true, name: true, email: true, phone: true, role: true }
        })

        return NextResponse.json(user, { status: 201 })
    } catch (error) {
        console.error("Users POST error:", error)
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        )
    }
}

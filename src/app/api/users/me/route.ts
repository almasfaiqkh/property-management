import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import bcrypt from "bcryptjs"

export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const user = await db.user.findUnique({
            where: { id: session.user.id },
            select: { id: true, name: true, email: true, phone: true, role: true }
        })

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 })
        }

        return NextResponse.json(user)
    } catch (error) {
        console.error("Users ME GET error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}

export async function PUT(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { name, email, phone, password } = await request.json()

        const existing = await db.user.findUnique({ where: { id: session.user.id } })
        if (!existing) {
            return NextResponse.json({ error: "User not found" }, { status: 404 })
        }

        if (email && email !== existing.email) {
            const conflict = await db.user.findFirst({ where: { email, NOT: { id: session.user.id } } })
            if (conflict) {
                return NextResponse.json({ error: "Email already in use" }, { status: 400 })
            }
        }

        const data: any = {}
        if (name !== undefined) data.name = name
        if (email !== undefined) data.email = email
        if (phone !== undefined) data.phone = phone || null
        if (password) {
            data.password = await bcrypt.hash(password, 10)
        }

        const updated = await db.user.update({
            where: { id: session.user.id },
            data,
            select: { id: true, name: true, email: true, phone: true, role: true }
        })

        return NextResponse.json(updated)
    } catch (error) {
        console.error("Users ME PUT error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}

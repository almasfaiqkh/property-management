import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import bcrypt from "bcryptjs"

async function ensureAdmin() {
    const session = await getServerSession(authOptions)
    if (!session) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
    if (session.user.role !== "ADMIN") return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
    return { session }
}

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const check = await ensureAdmin()
    if ("error" in check) return check.error

    const user = await db.user.findUnique({
        where: { id: params.id },
        select: { id: true, name: true, email: true, phone: true, role: true }
    })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
    return NextResponse.json(user)
}

export async function PUT(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const check = await ensureAdmin()
    if ("error" in check) return check.error

    const { name, email, phone, password } = await request.json()

    const existing = await db.user.findUnique({ where: { id: params.id } })
    if (!existing) return NextResponse.json({ error: "User not found" }, { status: 404 })

    if (email) {
        const emailConflict = await db.user.findFirst({ where: { email, NOT: { id: params.id } } })
        if (emailConflict) {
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
        where: { id: params.id },
        data,
        select: { id: true, name: true, email: true, phone: true, role: true }
    })

    return NextResponse.json(updated)
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const check = await ensureAdmin()
    if ("error" in check) return check.error

    const ownerProps = await db.property.count({ where: { ownerId: params.id } })
    if (ownerProps > 0) {
        return NextResponse.json({ error: "Owner has properties. Reassign or delete properties first." }, { status: 400 })
    }

    await db.user.delete({ where: { id: params.id } })
    return NextResponse.json({ message: "User deleted" })
}

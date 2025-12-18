"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

interface ProfileData {
    id: string
    name: string
    email: string
    phone?: string | null
    role: string
}

export default function OwnerProfilePage() {
    const { data: session, status, update: updateSession } = useSession()
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
    })
    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login")
        }
    }, [status, router])

    useEffect(() => {
        if (session) {
            loadProfile()
        }
    }, [session])

    async function loadProfile() {
        try {
            const res = await fetch("/api/users/me")
            if (res.ok) {
                const data: ProfileData = await res.json()
                setForm({
                    name: data.name || "",
                    email: data.email || "",
                    phone: data.phone || "",
                    password: "",
                    confirmPassword: "",
                })
            } else {
                toast.error("Gagal memuat profil")
            }
        } catch (e) {
            console.error("Load profile error:", e)
            toast.error("Terjadi kesalahan saat memuat profil")
        } finally {
            setIsLoading(false)
        }
    }

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (form.password && form.password !== form.confirmPassword) {
            toast.error("Konfirmasi password tidak cocok")
            return
        }
        setSaving(true)
        try {
            const payload: any = {
                name: form.name,
                email: form.email,
                phone: form.phone || null,
            }
            if (form.password) payload.password = form.password

            const res = await fetch("/api/users/me", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (res.ok) {
                toast.success("Profil berhasil diperbarui")
                // Update NextAuth session so header name/email reflect immediately
                try {
                    await updateSession({ name: payload.name, email: payload.email })
                } catch (_) {
                    // ignore if update not available
                }
                // Refresh session name/email client-side without full reload
                // NextAuth will pick updated data on next sign-in; for now, we just update form
                setForm((f) => ({ ...f, password: "", confirmPassword: "" }))
                setLastSavedAt(new Date())
            } else {
                const err = await res.json().catch(() => ({ error: "Gagal menyimpan" }))
                toast.error(err.error || "Gagal menyimpan profil")
            }
        } catch (e) {
            console.error("Save profile error:", e)
            toast.error("Terjadi kesalahan. Coba lagi.")
        } finally {
            setSaving(false)
        }
    }

    if (status === "loading" || isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
            </div>
        )
    }

    if (!session) return null

    const isAdmin = session.user.role === "ADMIN"
    if (isAdmin) {
        // Optional: redirect admins to a different profile page if needed
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <h1 className="text-xl font-semibold text-gray-900">Profil Pemilik</h1>
                        <Button variant="outline" onClick={() => router.push("/dashboard")}>Kembali</Button>
                    </div>
                </div>
            </header>

            <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Data Personal</CardTitle>
                        <CardDescription>Perbarui informasi akun Anda</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={onSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Nama</Label>
                                    <Input
                                        id="name"
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="phone">Nomor HP</Label>
                                    <Input
                                        id="phone"
                                        value={form.phone}
                                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        placeholder="opsional"
                                    />
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={form.email}
                                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="password">Password Baru</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        value={form.password}
                                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                                        placeholder="kosongkan jika tidak diubah"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
                                    <Input
                                        id="confirmPassword"
                                        type="password"
                                        value={form.confirmPassword}
                                        onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                                        placeholder="ulangi password baru"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    {lastSavedAt && (
                                        <span>
                                            Status: berhasil diubah • {lastSavedAt.toLocaleTimeString("id-ID")}
                                        </span>
                                    )}
                                </p>
                                <Button type="submit" disabled={saving}>
                                    {saving ? "Menyimpan..." : "Simpan Perubahan"}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}

"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Users, Plus, Edit, Trash2 } from "lucide-react"

interface Owner {
    id: string
    name: string
    email: string
    phone?: string | null
    role: string
}

interface OwnerFormData {
    name: string
    email: string
    phone?: string
    password?: string
}

export default function OwnersPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [owners, setOwners] = useState<Owner[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [editingOwner, setEditingOwner] = useState<Owner | null>(null)
    const [formData, setFormData] = useState<OwnerFormData>({
        name: "",
        email: "",
        phone: "",
        password: "",
    })

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login")
        }
    }, [status, router])

    useEffect(() => {
        if (session) {
            if (session.user.role !== "ADMIN") {
                router.push("/dashboard")
            } else {
                fetchOwners()
            }
        }
    }, [session])

    const fetchOwners = async () => {
        try {
            const res = await fetch("/api/users?role=OWNER")
            if (res.ok) {
                const data = await res.json()
                setOwners(data)
            } else {
                toast.error("Gagal memuat pemilik")
            }
        } catch (e) {
            console.error("fetch owners error", e)
            toast.error("Gagal memuat pemilik")
        } finally {
            setIsLoading(false)
        }
    }

    const resetForm = () => {
        setFormData({ name: "", email: "", phone: "", password: "" })
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        try {
            const method = editingOwner ? "PUT" : "POST"
            const url = editingOwner ? `/api/users/${editingOwner.id}` : "/api/users"

            const body: any = {
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
            }
            if (!editingOwner) {
                body.password = formData.password
            } else if (formData.password) {
                body.password = formData.password // optional reset
            }

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            })

            if (res.ok) {
                toast.success(editingOwner ? "Pemilik diperbarui" : "Pemilik ditambahkan")
                setIsDialogOpen(false)
                setEditingOwner(null)
                resetForm()
                fetchOwners()
            } else {
                const err = await res.json()
                toast.error(err.error || "Gagal menyimpan pemilik")
            }
        } catch (e) {
            console.error("submit owner error", e)
            toast.error("Terjadi kesalahan. Silakan coba lagi.")
        }
    }

    const handleEdit = (owner: Owner) => {
        setEditingOwner(owner)
        setFormData({ name: owner.name, email: owner.email, phone: owner.phone || "", password: "" })
        setIsDialogOpen(true)
    }

    const handleDelete = async (ownerId: string) => {
        if (!confirm("Hapus akun pemilik ini? Jika masih memiliki properti, tidak bisa dihapus.")) return

        try {
            const res = await fetch(`/api/users/${ownerId}`, { method: "DELETE" })
            if (res.ok) {
                toast.success("Pemilik dihapus")
                fetchOwners()
            } else {
                const err = await res.json()
                toast.error(err.error || "Gagal menghapus pemilik")
            }
        } catch (e) {
            console.error("delete owner error", e)
            toast.error("Terjadi kesalahan. Silakan coba lagi.")
        }
    }

    if (status === "loading" || isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
            </div>
        )
    }

    if (!session || session.user.role !== "ADMIN") return null

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center">
                            <Users className="h-8 w-8 text-primary mr-3" />
                            <h1 className="text-xl font-semibold text-gray-900">Manajemen Pemilik</h1>
                        </div>
                        <Button onClick={() => router.push("/dashboard")}>Kembali ke Dashboard</Button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Daftar Pemilik</h2>
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button onClick={() => { setEditingOwner(null); resetForm() }}>
                                <Plus className="h-4 w-4 mr-2" /> Tambah Pemilik
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>{editingOwner ? "Edit Pemilik" : "Tambah Pemilik Baru"}</DialogTitle>
                                <DialogDescription>
                                    {editingOwner ? "Perbarui data pemilik" : "Isi detail akun pemilik baru"}
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Nama</Label>
                                    <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="phone">No. Telepon</Label>
                                    <Input id="phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="password">{editingOwner ? "Password Baru (opsional)" : "Password"}</Label>
                                    <Input id="password" type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} {...(editingOwner ? {} : { required: true })} />
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                                    <Button type="submit">{editingOwner ? "Perbarui" : "Simpan"}</Button>
                                </div>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Data Pemilik</CardTitle>
                        <CardDescription>Kelola akun pemilik properti</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Telepon</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {owners.map((o) => (
                                    <TableRow key={o.id}>
                                        <TableCell>{o.name}</TableCell>
                                        <TableCell>{o.email}</TableCell>
                                        <TableCell>{o.phone || '-'}</TableCell>
                                        <TableCell>
                                            <Badge className="bg-green-100 text-green-800">{o.role}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex space-x-2">
                                                <Button variant="outline" size="sm" onClick={() => handleEdit(o)}>
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(o.id)}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        {owners.length === 0 && (
                            <div className="text-center py-12">
                                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-lg font-medium text-gray-900 mb-2">Belum ada pemilik</h3>
                                <p className="text-gray-500 mb-4">Mulai dengan menambahkan pemilik pertama</p>
                                <Button onClick={() => setIsDialogOpen(true)}>
                                    <Plus className="h-4 w-4 mr-2" /> Tambah Pemilik
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}

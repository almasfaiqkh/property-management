"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Home, Users, Building2, ArrowLeft, Plus } from "lucide-react"
import { toast } from "sonner"

interface Unit {
    id: string
    unitName: string
    status: string
    price: number
    notes?: string
    tenants?: Array<{ id: string }>
    property?: {
        id: string
        name: string
        type: string
    }
}

export default function OwnerPropertyUnitsPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const params = useParams<{ id: string }>()
    const propertyId = params?.id

    const [units, setUnits] = useState<Unit[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)

    const [form, setForm] = useState({
        unitName: "",
        price: "",
        status: "EMPTY" as "EMPTY" | "OCCUPIED" | "MAINTENANCE" | "BOOKED",
        notes: "",
    })

    useEffect(() => {
        if (status === "unauthenticated") router.push("/login")
    }, [status, router])

    useEffect(() => {
        if (!propertyId || !session) return
        fetchUnits()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [propertyId, session])

    const fetchUnits = async () => {
        try {
            setIsLoading(true)
            const res = await fetch(`/api/units?propertyId=${propertyId}`)
            if (!res.ok) throw new Error("Gagal memuat unit")
            const data = await res.json()
            setUnits(data)
        } catch (e) {
            console.error(e)
            toast.error("Gagal memuat data unit")
        } finally {
            setIsLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const res = await fetch("/api/units", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    propertyId,
                    unitName: form.unitName,
                    price: Number(form.price),
                    notes: form.notes,
                    status: form.status,
                }),
            })
            if (!res.ok) {
                const err = await res.json().catch(() => ({}))
                throw new Error(err.error || "Gagal menambah unit")
            }
            toast.success("Unit berhasil ditambahkan")
            setIsDialogOpen(false)
            setForm({ unitName: "", price: "", status: "EMPTY", notes: "" })
            fetchUnits()
        } catch (e: any) {
            console.error(e)
            toast.error(e.message || "Terjadi kesalahan")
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

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center">
                            <Building2 className="h-8 w-8 text-primary mr-3" />
                            <h1 className="text-xl font-semibold text-gray-900">Unit Properti</h1>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => router.push("/owner/properties")}>
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Kembali
                            </Button>
                            {isAdmin && (
                                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                                    <DialogTrigger asChild>
                                        <Button>
                                            <Plus className="h-4 w-4 mr-2" />Tambah Unit
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-[425px]">
                                        <DialogHeader>
                                            <DialogTitle>Tambah Unit Baru</DialogTitle>
                                            <DialogDescription>Isi data unit di bawah ini</DialogDescription>
                                        </DialogHeader>
                                        <form onSubmit={handleSubmit} className="space-y-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="unitName">Nama Unit</Label>
                                                <Input id="unitName" value={form.unitName} onChange={(e) => setForm({ ...form, unitName: e.target.value })} required />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="price">Harga</Label>
                                                <Input id="price" type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="status">Status</Label>
                                                <Select value={form.status} onValueChange={(v: any) => setForm({ ...form, status: v })}>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Pilih status" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="EMPTY">Kosong</SelectItem>
                                                        <SelectItem value="OCCUPIED">Diisi</SelectItem>
                                                        <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                                                        <SelectItem value="BOOKED">Dipesan</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="notes">Catatan</Label>
                                                <Textarea id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                                            </div>
                                            <div className="flex justify-end gap-2">
                                                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                                                <Button type="submit">Simpan</Button>
                                            </div>
                                        </form>
                                    </DialogContent>
                                </Dialog>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Daftar Unit</CardTitle>
                        <CardDescription>Unit untuk properti ini</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama Unit</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Harga</TableHead>
                                    <TableHead>Penghuni Aktif</TableHead>
                                    <TableHead>Catatan</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {units.map(u => (
                                    <TableRow key={u.id}>
                                        <TableCell className="font-medium flex items-center gap-2">
                                            <Home className="h-4 w-4 text-gray-500" /> {u.unitName}
                                        </TableCell>
                                        <TableCell>{u.status}</TableCell>
                                        <TableCell>Rp {u.price.toLocaleString("id-ID")}</TableCell>
                                        <TableCell className="flex items-center gap-1">
                                            <Users className="h-4 w-4 text-gray-500" /> {u.tenants?.length || 0}
                                        </TableCell>
                                        <TableCell>{u.notes || "-"}</TableCell>
                                    </TableRow>
                                ))}
                                {units.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center text-gray-500">Belum ada unit{!isAdmin ? ", hubungi admin untuk menambahkan" : ""}</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}

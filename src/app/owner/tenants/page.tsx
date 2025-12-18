"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Users,
  Plus,
  Edit,
  Trash2,
  Eye,
  Phone,
  IdCard,
  Calendar,
  Home
} from "lucide-react"
import { toast } from "sonner"

interface Tenant {
  id: string
  name: string
  phone: string
  idCard: string
  startDate: string
  endDate: string
  status: string
  unit: {
    id: string
    unitName: string
    property: {
      name: string
      type: string
    }
  }
}

interface TenantFormData {
  name: string
  phone: string
  idCard: string
  startDate: string
  endDate: string
  unitId: string
}

interface PropertyUnit {
  id: string
  unitName: string
  status: string
  property: {
    id: string
    name: string
    type: string
  }
}

export default function TenantsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [availableUnits, setAvailableUnits] = useState<PropertyUnit[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null)
  const [formData, setFormData] = useState<TenantFormData>({
    name: "",
    phone: "",
    idCard: "",
    startDate: "",
    endDate: "",
    unitId: ""
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchTenants()
      fetchAvailableUnits()
    }
  }, [session])

  const fetchTenants = async () => {
    try {
      const response = await fetch("/api/tenants")
      if (response.ok) {
        const data = await response.json()
        setTenants(data)
      }
    } catch (error) {
      console.error("Failed to fetch tenants:", error)
      toast.error("Gagal memuat data penghuni")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchAvailableUnits = async () => {
    try {
      const response = await fetch("/api/units?status=EMPTY")
      if (response.ok) {
        const data = await response.json()
        setAvailableUnits(data)
      }
    } catch (error) {
      console.error("Failed to fetch available units:", error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const url = editingTenant
        ? `/api/tenants/${editingTenant.id}`
        : "/api/tenants"

      const method = editingTenant ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast.success(editingTenant ? "Data penghuni berhasil diperbarui" : "Penghuni berhasil ditambahkan")
        setIsDialogOpen(false)
        setEditingTenant(null)
        resetForm()
        fetchTenants()
        fetchAvailableUnits()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal menyimpan data penghuni")
      }
    } catch (error) {
      console.error("Submit error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const handleEdit = (tenant: Tenant) => {
    setEditingTenant(tenant)
    setFormData({
      name: tenant.name,
      phone: tenant.phone,
      idCard: tenant.idCard,
      startDate: tenant.startDate.split('T')[0],
      endDate: tenant.endDate.split('T')[0],
      unitId: tenant.unit.id
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (tenantId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus data penghuni ini?")) {
      return
    }

    try {
      const response = await fetch(`/api/tenants/${tenantId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Data penghuni berhasil dihapus")
        fetchTenants()
        fetchAvailableUnits()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal menghapus data penghuni")
      }
    } catch (error) {
      console.error("Delete error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const handleCheckout = async (tenantId: string) => {
    if (!confirm("Apakah Anda yakin ingin checkout penghuni ini?")) {
      return
    }

    try {
      const response = await fetch(`/api/tenants/${tenantId}/checkout`, {
        method: "POST",
      })

      if (response.ok) {
        toast.success("Penghuni berhasil checkout")
        fetchTenants()
        fetchAvailableUnits()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal checkout penghuni")
      }
    } catch (error) {
      console.error("Checkout error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      phone: "",
      idCard: "",
      startDate: "",
      endDate: "",
      unitId: ""
    })
  }

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      ACTIVE: "bg-green-100 text-green-800",
      CHECKOUT: "bg-red-100 text-red-800"
    }
    return colors[status] || "bg-gray-100 text-gray-800"
  }

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      ACTIVE: "Aktif",
      CHECKOUT: "Checkout"
    }
    return labels[status] || status
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID')
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  const isAdmin = session.user.role === "ADMIN"

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-primary mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">
                Manajemen Penghuni
              </h1>
            </div>
            <Button onClick={() => router.push("/dashboard")}>
              Kembali ke Dashboard
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Daftar Penghuni</h2>
          {isAdmin && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingTenant(null)
                  resetForm()
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Tambah Penghuni
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>
                    {editingTenant ? "Edit Data Penghuni" : "Tambah Penghuni Baru"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingTenant ? "Perbarui data penghuni" : "Isi data penghuni baru"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nama Lengkap</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Masukkan nama lengkap"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Nomor Telepon</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="Masukkan nomor telepon"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="idCard">Nomor KTP</Label>
                    <Input
                      id="idCard"
                      value={formData.idCard}
                      onChange={(e) => setFormData({ ...formData, idCard: e.target.value })}
                      placeholder="Masukkan nomor KTP"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="unitId">Unit</Label>
                    <Select
                      value={formData.unitId}
                      onValueChange={(value) => setFormData({ ...formData, unitId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih unit yang tersedia" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableUnits.map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            {unit.unitName} - {unit.property.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Tanggal Mulai</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate">Tanggal Selesai</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit">
                      {editingTenant ? "Perbarui" : "Simpan"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Tenants Table */}
        <Card>
          <CardHeader>
            <CardTitle>Data Penghuni</CardTitle>
            <CardDescription>
              Kelola data penghuni dan tamu properti
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Kontak</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Periode Sewa</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((tenant) => (
                  <TableRow key={tenant.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{tenant.name}</div>
                        <div className="text-sm text-gray-500 flex items-center">
                          <IdCard className="h-3 w-3 mr-1" />
                          {tenant.idCard}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-2 text-gray-500" />
                        {tenant.phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{tenant.unit.unitName}</div>
                        <div className="text-sm text-gray-500">
                          {tenant.unit.property.name}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="flex items-center">
                          <Calendar className="h-3 w-3 mr-1" />
                          {formatDate(tenant.startDate)}
                        </div>
                        <div className="flex items-center">
                          <Calendar className="h-3 w-3 mr-1" />
                          {formatDate(tenant.endDate)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(tenant.status)}>
                        {getStatusLabel(tenant.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        {isAdmin && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(tenant)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {tenant.status === "ACTIVE" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleCheckout(tenant.id)}
                                className="text-orange-600 hover:text-orange-700"
                              >
                                Checkout
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(tenant.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {tenants.length === 0 && (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Belum ada penghuni</h3>
                <p className="text-gray-500 mb-4">Hubungi admin untuk menambahkan penghuni</p>
                {isAdmin && (
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Tambah Penghuni
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
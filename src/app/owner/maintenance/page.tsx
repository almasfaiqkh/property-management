"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Wrench,
  Plus,
  Edit,
  Trash2,
  Eye,
  Calendar,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Clock,
  Upload,
  Image as ImageIcon
} from "lucide-react"
import { toast } from "sonner"

interface Maintenance {
  id: string
  description: string
  cost: number
  status: string
  beforePhoto?: string
  afterPhoto?: string
  createdAt: string
  property: {
    id: string
    name: string
    type: string
  }
  unit?: {
    id: string
    unitName: string
  }
}

interface MaintenanceFormData {
  propertyId: string
  unitId: string
  description: string
  cost: string
  status: string
  beforePhoto?: string
  afterPhoto?: string
}

interface Property {
  id: string
  name: string
  type: string
  units: Array<{
    id: string
    unitName: string
    status: string
  }>
}

export default function MaintenancePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [maintenance, setMaintenance] = useState<Maintenance[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [availableUnits, setAvailableUnits] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingMaintenance, setEditingMaintenance] = useState<Maintenance | null>(null)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [formData, setFormData] = useState<MaintenanceFormData>({
    propertyId: "",
    unitId: "",
    description: "",
    cost: "",
    status: "PENDING"
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchMaintenance()
      fetchProperties()
    }
  }, [session])

  useEffect(() => {
    if (formData.propertyId) {
      fetchUnits(formData.propertyId)
    }
  }, [formData.propertyId])

  const fetchMaintenance = async () => {
    try {
      const response = await fetch("/api/maintenance")
      if (response.ok) {
        const data = await response.json()
        setMaintenance(data)
      }
    } catch (error) {
      console.error("Failed to fetch maintenance:", error)
      toast.error("Gagal memuat data maintenance")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchProperties = async () => {
    try {
      const response = await fetch("/api/properties")
      if (response.ok) {
        const data = await response.json()
        setProperties(data)
      }
    } catch (error) {
      console.error("Failed to fetch properties:", error)
    }
  }

  const fetchUnits = async (propertyId: string) => {
    try {
      const response = await fetch(`/api/units?propertyId=${propertyId}`)
      if (response.ok) {
        const data = await response.json()
        setAvailableUnits(data)
      }
    } catch (error) {
      console.error("Failed to fetch units:", error)
    }
  }

  const handleFileUpload = async (file: File, type: 'before' | 'after') => {
    if (!file) return null

    setUploadingFile(true)
    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        return data.url
      } else {
        toast.error("Gagal mengupload foto")
        return null
      }
    } catch (error) {
      console.error("Upload error:", error)
      toast.error("Gagal mengupload foto")
      return null
    } finally {
      setUploadingFile(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      let beforePhotoUrl = formData.beforePhoto
      let afterPhotoUrl = formData.afterPhoto

      // Handle file uploads
      const beforeFileInput = document.getElementById("beforePhoto") as HTMLInputElement
      const afterFileInput = document.getElementById("afterPhoto") as HTMLInputElement

      if (beforeFileInput?.files?.[0]) {
        beforePhotoUrl = await handleFileUpload(beforeFileInput.files[0], 'before')
        if (!beforePhotoUrl) return
      }

      if (afterFileInput?.files?.[0]) {
        afterPhotoUrl = await handleFileUpload(afterFileInput.files[0], 'after')
        if (!afterPhotoUrl) return
      }

      const url = editingMaintenance
        ? `/api/maintenance/${editingMaintenance.id}`
        : "/api/maintenance"

      const method = editingMaintenance ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          cost: formData.cost ? parseFloat(formData.cost) : null,
          beforePhoto: beforePhotoUrl,
          afterPhoto: afterPhotoUrl
        }),
      })

      if (response.ok) {
        toast.success(editingMaintenance ? "Maintenance berhasil diperbarui" : "Maintenance berhasil ditambahkan")
        setIsDialogOpen(false)
        setEditingMaintenance(null)
        resetForm()
        fetchMaintenance()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal menyimpan maintenance")
      }
    } catch (error) {
      console.error("Submit error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const handleEdit = (maintenance: Maintenance) => {
    setEditingMaintenance(maintenance)
    setFormData({
      propertyId: maintenance.property.id,
      unitId: maintenance.unit?.id || "",
      description: maintenance.description,
      cost: maintenance.cost.toString(),
      status: maintenance.status,
      beforePhoto: maintenance.beforePhoto || "",
      afterPhoto: maintenance.afterPhoto || ""
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (maintenanceId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus data maintenance ini?")) {
      return
    }

    try {
      const response = await fetch(`/api/maintenance/${maintenanceId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Data maintenance berhasil dihapus")
        fetchMaintenance()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal menghapus data maintenance")
      }
    } catch (error) {
      console.error("Delete error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const resetForm = () => {
    setFormData({
      propertyId: "",
      unitId: "",
      description: "",
      cost: "",
      status: "PENDING"
    })
    // Reset file inputs
    const beforeFileInput = document.getElementById("beforePhoto") as HTMLInputElement
    const afterFileInput = document.getElementById("afterPhoto") as HTMLInputElement
    if (beforeFileInput) beforeFileInput.value = ""
    if (afterFileInput) afterFileInput.value = ""
  }

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      PENDING: "bg-yellow-100 text-yellow-800",
      IN_PROGRESS: "bg-blue-100 text-blue-800",
      COMPLETED: "bg-green-100 text-green-800"
    }
    return colors[status] || "bg-gray-100 text-gray-800"
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Clock className="h-4 w-4" />
      case "IN_PROGRESS":
        return <AlertCircle className="h-4 w-4" />
      case "COMPLETED":
        return <CheckCircle className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      PENDING: "Menunggu",
      IN_PROGRESS: "Dalam Proses",
      COMPLETED: "Selesai"
    }
    return labels[status] || status
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR"
    }).format(amount)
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
              <Wrench className="h-8 w-8 text-primary mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">
                Manajemen Maintenance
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
          <h2 className="text-2xl font-bold text-gray-900">Daftar Maintenance</h2>
          {isAdmin && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingMaintenance(null)
                  resetForm()
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Tambah Maintenance
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>
                    {editingMaintenance ? "Edit Maintenance" : "Tambah Maintenance Baru"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingMaintenance ? "Perbarui data maintenance" : "Catat permintaan maintenance baru"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="propertyId">Properti</Label>
                    <Select
                      value={formData.propertyId}
                      onValueChange={(value) => setFormData({ ...formData, propertyId: value, unitId: "" })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih properti" />
                      </SelectTrigger>
                      <SelectContent>
                        {properties.map((property) => (
                          <SelectItem key={property.id} value={property.id}>
                            {property.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="unitId">Unit (Opsional)</Label>
                    <Select
                      value={formData.unitId}
                      onValueChange={(value) => setFormData({ ...formData, unitId: value })}
                      disabled={!formData.propertyId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih unit" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Tanpa Unit</SelectItem>
                        {availableUnits.map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            {unit.unitName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Deskripsi</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Jelaskan jenis maintenance yang diperlukan"
                      rows={3}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cost">Biaya (Opsional)</Label>
                    <Input
                      id="cost"
                      type="number"
                      step="0.01"
                      value={formData.cost}
                      onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                      placeholder="Masukkan biaya maintenance"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value) => setFormData({ ...formData, status: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PENDING">Menunggu</SelectItem>
                        <SelectItem value="IN_PROGRESS">Dalam Proses</SelectItem>
                        <SelectItem value="COMPLETED">Selesai</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="beforePhoto">Foto Sebelum</Label>
                      <Input
                        id="beforePhoto"
                        type="file"
                        accept="image/*"
                        disabled={uploadingFile}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="afterPhoto">Foto Sesudah</Label>
                      <Input
                        id="afterPhoto"
                        type="file"
                        accept="image/*"
                        disabled={uploadingFile}
                      />
                    </div>
                  </div>

                  {uploadingFile && (
                    <p className="text-sm text-blue-600">Mengupload file...</p>
                  )}

                  <div className="flex justify-end space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                      disabled={uploadingFile}
                    >
                      Batal
                    </Button>
                    <Button type="submit" disabled={uploadingFile}>
                      {editingMaintenance ? "Perbarui" : "Simpan"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Maintenance Table */}
        <Card>
          <CardHeader>
            <CardTitle>Data Maintenance</CardTitle>
            <CardDescription>
              Kelola permintaan maintenance dan perbaikan properti
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Deskripsi</TableHead>
                  <TableHead>Properti/Unit</TableHead>
                  <TableHead>Biaya</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Foto</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {maintenance.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="max-w-xs">
                        <p className="line-clamp-2">{item.description}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{item.property.name}</div>
                        {item.unit && (
                          <div className="text-sm text-gray-500">{item.unit.unitName}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.cost ? formatCurrency(item.cost) : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(item.status)}>
                        <div className="flex items-center">
                          {getStatusIcon(item.status)}
                          <span className="ml-1">{getStatusLabel(item.status)}</span>
                        </div>
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-1">
                        {item.beforePhoto && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(item.beforePhoto, "_blank")}
                          >
                            <ImageIcon className="h-4 w-4 mr-1" />
                            Sebelum
                          </Button>
                        )}
                        {item.afterPhoto && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(item.afterPhoto, "_blank")}
                          >
                            <ImageIcon className="h-4 w-4 mr-1" />
                            Sesudah
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                        <span className="text-sm">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        {isAdmin && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(item)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(item.id)}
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

            {maintenance.length === 0 && (
              <div className="text-center py-12">
                <Wrench className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Belum ada maintenance</h3>
                <p className="text-gray-500 mb-4">Hubungi admin untuk mencatat maintenance</p>
                {isAdmin && (
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Tambah Maintenance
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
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
  Building2,
  Plus,
  Edit,
  Trash2,
  Eye,
  MapPin,
  Home,
  Users
} from "lucide-react"
import { toast } from "sonner"

interface Property {
  id: string
  name: string
  type: string
  address: string
  description?: string
  totalUnit: number
  createdAt: string
  owner: {
    name: string
    email: string
  }
  _count: {
    units: number
    tenants: number
  }
}

interface PropertyFormData {
  name: string
  type: string
  address: string
  description: string
  totalUnit: number
  ownerId?: string
}

export default function PropertiesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [properties, setProperties] = useState<Property[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProperty, setEditingProperty] = useState<Property | null>(null)
  const [formData, setFormData] = useState<PropertyFormData>({
    name: "",
    type: "",
    address: "",
    description: "",
    totalUnit: 1,
    ownerId: ""
  })
  const [owners, setOwners] = useState<Array<{ id: string; name: string; email: string }>>([])

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchProperties()
      if (session.user.role === "ADMIN") {
        fetchOwners()
      }
    }
  }, [session])

  const fetchOwners = async () => {
    try {
      const response = await fetch("/api/users?role=OWNER")
      if (response.ok) {
        const data = await response.json()
        setOwners(data)
      }
    } catch (error) {
      console.error("Failed to fetch owners:", error)
      toast.error("Gagal memuat daftar pemilik")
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
      toast.error("Gagal memuat data properti")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const url = editingProperty
        ? `/api/properties/${editingProperty.id}`
        : "/api/properties"

      const method = editingProperty ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          // Only send ownerId when admin selected it (non-empty)
          ...(session?.user.role === "ADMIN" && formData.ownerId
            ? { ownerId: formData.ownerId }
            : {}),
        }),
      })

      if (response.ok) {
        toast.success(editingProperty ? "Properti berhasil diperbarui" : "Properti berhasil ditambahkan")
        setIsDialogOpen(false)
        setEditingProperty(null)
        resetForm()
        fetchProperties()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal menyimpan properti")
      }
    } catch (error) {
      console.error("Submit error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const handleEdit = (property: Property) => {
    setEditingProperty(property)
    setFormData({
      name: property.name,
      type: property.type,
      address: property.address,
      description: property.description || "",
      totalUnit: property.totalUnit
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (propertyId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus properti ini?")) {
      return
    }

    try {
      const response = await fetch(`/api/properties/${propertyId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Properti berhasil dihapus")
        fetchProperties()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal menghapus properti")
      }
    } catch (error) {
      console.error("Delete error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      type: "",
      address: "",
      description: "",
      totalUnit: 1,
      ownerId: ""
    })
  }

  const getPropertyTypeLabel = (type: string) => {
    const types: { [key: string]: string } = {
      KOST: "Kost",
      VILLA: "Villa",
      GUESTHOUSE: "Guest House",
      KONTRAKAN: "Kontrakan"
    }
    return types[type] || type
  }

  const getPropertyTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      KOST: "bg-blue-100 text-blue-800",
      VILLA: "bg-purple-100 text-purple-800",
      GUESTHOUSE: "bg-green-100 text-green-800",
      KONTRAKAN: "bg-orange-100 text-orange-800"
    }
    return colors[type] || "bg-gray-100 text-gray-800"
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
              <Building2 className="h-8 w-8 text-primary mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">
                Manajemen Properti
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
          <h2 className="text-2xl font-bold text-gray-900">Daftar Properti</h2>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                setEditingProperty(null)
                resetForm()
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Tambah Properti
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>
                  {editingProperty ? "Edit Properti" : "Tambah Properti Baru"}
                </DialogTitle>
                <DialogDescription>
                  {editingProperty ? "Perbarui data properti" : "Isi data properti baru"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {isAdmin && !editingProperty && (
                  <div className="space-y-2">
                    <Label htmlFor="owner">Pemilik</Label>
                    <Select
                      value={formData.ownerId || ""}
                      onValueChange={(value) => setFormData({ ...formData, ownerId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih pemilik" />
                      </SelectTrigger>
                      <SelectContent>
                        {owners.map((o) => (
                          <SelectItem key={o.id} value={o.id}>
                            {o.name} ({o.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="name">Nama Properti</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Masukkan nama properti"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Tipe Properti</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => setFormData({ ...formData, type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih tipe properti" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="KOST">Kost</SelectItem>
                      <SelectItem value="VILLA">Villa</SelectItem>
                      <SelectItem value="GUESTHOUSE">Guest House</SelectItem>
                      <SelectItem value="KONTRAKAN">Kontrakan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Alamat</Label>
                  <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Masukkan alamat lengkap"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Deskripsi</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Masukkan deskripsi properti"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="totalUnit">Jumlah Unit</Label>
                  <Input
                    id="totalUnit"
                    type="number"
                    min="1"
                    value={formData.totalUnit}
                    onChange={(e) => setFormData({ ...formData, totalUnit: parseInt(e.target.value) })}
                    required
                  />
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
                    {editingProperty ? "Perbarui" : "Simpan"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Properties Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property) => (
            <Card key={property.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{property.name}</CardTitle>
                    <CardDescription className="flex items-center mt-1">
                      <MapPin className="h-4 w-4 mr-1" />
                      {property.address}
                    </CardDescription>
                  </div>
                  <Badge className={getPropertyTypeColor(property.type)}>
                    {getPropertyTypeLabel(property.type)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {property.description && (
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {property.description}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center">
                      <Home className="h-4 w-4 mr-2 text-gray-500" />
                      <span>{property._count.units} Unit</span>
                    </div>
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-2 text-gray-500" />
                      <span>{property._count.tenants} Penghuni</span>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="text-sm text-gray-500">
                      Pemilik: {property.owner.name}
                    </div>
                  )}

                  <div className="flex justify-end space-x-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`${isAdmin ? "/admin" : "/owner"}/properties/${property.id}/units`)}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Unit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(property)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(property.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {properties.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Belum ada properti</h3>
            <p className="text-gray-500 mb-4">Mulai dengan menambahkan properti pertama Anda</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Tambah Properti
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
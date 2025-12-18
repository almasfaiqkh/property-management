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
  DollarSign,
  Plus,
  Edit,
  Trash2,
  Eye,
  Calendar,
  CreditCard,
  FileText,
  Upload,
  CheckCircle,
  Clock,
  AlertCircle
} from "lucide-react"
import { toast } from "sonner"

interface Payment {
  id: string
  amount: number
  month: string
  status: string
  proofImage?: string
  createdAt: string
  tenant: {
    id: string
    name: string
    unit: {
      unitName: string
      property: {
        name: string
      }
    }
  }
}

interface PaymentFormData {
  tenantId: string
  amount: string
  month: string
  status: string
  proofImage?: string
}

interface Tenant {
  id: string
  name: string
  unit: {
    unitName: string
    property: {
      name: string
    }
  }
}

export default function PaymentsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [payments, setPayments] = useState<Payment[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [formData, setFormData] = useState<PaymentFormData>({
    tenantId: "",
    amount: "",
    month: "",
    status: "PENDING"
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchPayments()
      fetchTenants()
    }
  }, [session])

  const fetchPayments = async () => {
    try {
      const response = await fetch("/api/payments")
      if (response.ok) {
        const data = await response.json()
        setPayments(data)
      }
    } catch (error) {
      console.error("Failed to fetch payments:", error)
      toast.error("Gagal memuat data pembayaran")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchTenants = async () => {
    try {
      const response = await fetch("/api/tenants?status=ACTIVE")
      if (response.ok) {
        const data = await response.json()
        setTenants(data)
      }
    } catch (error) {
      console.error("Failed to fetch tenants:", error)
    }
  }

  const handleFileUpload = async (file: File) => {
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
        toast.error("Gagal mengupload bukti pembayaran")
        return null
      }
    } catch (error) {
      console.error("Upload error:", error)
      toast.error("Gagal mengupload bukti pembayaran")
      return null
    } finally {
      setUploadingFile(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      let proofImageUrl = formData.proofImage

      // Handle file upload if there's a file
      const fileInput = document.getElementById("proofImage") as HTMLInputElement
      if (fileInput?.files?.[0]) {
        proofImageUrl = await handleFileUpload(fileInput.files[0])
        if (!proofImageUrl) {
          return // Stop if upload failed
        }
      }

      const url = editingPayment
        ? `/api/payments/${editingPayment.id}`
        : "/api/payments"

      const method = editingPayment ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount),
          proofImage: proofImageUrl
        }),
      })

      if (response.ok) {
        toast.success(editingPayment ? "Pembayaran berhasil diperbarui" : "Pembayaran berhasil ditambahkan")
        setIsDialogOpen(false)
        setEditingPayment(null)
        resetForm()
        fetchPayments()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal menyimpan pembayaran")
      }
    } catch (error) {
      console.error("Submit error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const handleEdit = (payment: Payment) => {
    setEditingPayment(payment)
    setFormData({
      tenantId: payment.tenant.id,
      amount: payment.amount.toString(),
      month: payment.month,
      status: payment.status,
      proofImage: payment.proofImage || ""
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (paymentId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus data pembayaran ini?")) {
      return
    }

    try {
      const response = await fetch(`/api/payments/${paymentId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Data pembayaran berhasil dihapus")
        fetchPayments()
      } else {
        const error = await response.json()
        toast.error(error.message || "Gagal menghapus data pembayaran")
      }
    } catch (error) {
      console.error("Delete error:", error)
      toast.error("Terjadi kesalahan. Silakan coba lagi.")
    }
  }

  const resetForm = () => {
    setFormData({
      tenantId: "",
      amount: "",
      month: "",
      status: "PENDING"
    })
    // Reset file input
    const fileInput = document.getElementById("proofImage") as HTMLInputElement
    if (fileInput) {
      fileInput.value = ""
    }
  }

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      PAID: "bg-green-100 text-green-800",
      PENDING: "bg-yellow-100 text-yellow-800",
      LATE: "bg-red-100 text-red-800"
    }
    return colors[status] || "bg-gray-100 text-gray-800"
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PAID":
        return <CheckCircle className="h-4 w-4" />
      case "PENDING":
        return <Clock className="h-4 w-4" />
      case "LATE":
        return <AlertCircle className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      PAID: "Lunas",
      PENDING: "Menunggu",
      LATE: "Terlambat"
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

  const getCurrentMonth = () => {
    const now = new Date()
    return now.toISOString().slice(0, 7) // YYYY-MM format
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
              <DollarSign className="h-8 w-8 text-primary mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">
                Manajemen Pembayaran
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
          <h2 className="text-2xl font-bold text-gray-900">Daftar Pembayaran</h2>
          {isAdmin && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingPayment(null)
                  resetForm()
                  setFormData({ ...formData, month: getCurrentMonth() })
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Tambah Pembayaran
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>
                    {editingPayment ? "Edit Pembayaran" : "Tambah Pembayaran Baru"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingPayment ? "Perbarui data pembayaran" : "Catat pembayaran baru"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="tenantId">Penghuni</Label>
                    <Select
                      value={formData.tenantId}
                      onValueChange={(value) => setFormData({ ...formData, tenantId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih penghuni" />
                      </SelectTrigger>
                      <SelectContent>
                        {tenants.map((tenant) => (
                          <SelectItem key={tenant.id} value={tenant.id}>
                            {tenant.name} - {tenant.unit.unitName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="amount">Jumlah</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      placeholder="Masukkan jumlah pembayaran"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="month">Bulan</Label>
                    <Input
                      id="month"
                      type="month"
                      value={formData.month}
                      onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                      required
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
                        <SelectItem value="PAID">Lunas</SelectItem>
                        <SelectItem value="PENDING">Menunggu</SelectItem>
                        <SelectItem value="LATE">Terlambat</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="proofImage">Bukti Pembayaran</Label>
                    <Input
                      id="proofImage"
                      type="file"
                      accept="image/*"
                      disabled={uploadingFile}
                    />
                    {uploadingFile && (
                      <p className="text-sm text-blue-600">Mengupload file...</p>
                    )}
                  </div>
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
                      {editingPayment ? "Perbarui" : "Simpan"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Payments Table */}
        <Card>
          <CardHeader>
            <CardTitle>Data Pembayaran</CardTitle>
            <CardDescription>
              Kelola pembayaran sewa dan tagihan penghuni
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Penghuni</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Bulan</TableHead>
                  <TableHead>Jumlah</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Bukti</TableHead>
                  {isAdmin && <TableHead>Aksi</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-medium">
                      {payment.tenant.name}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div>{payment.tenant.unit.unitName}</div>
                        <div className="text-sm text-gray-500">
                          {payment.tenant.unit.property.name}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                        {new Date(payment.month + "-01").toLocaleDateString('id-ID', {
                          year: 'numeric',
                          month: 'long'
                        })}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatCurrency(payment.amount)}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(payment.status)}>
                        <div className="flex items-center">
                          {getStatusIcon(payment.status)}
                          <span className="ml-1">{getStatusLabel(payment.status)}</span>
                        </div>
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {payment.proofImage ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(payment.proofImage, "_blank")}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Lihat
                        </Button>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(payment)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(payment.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {payments.length === 0 && (
              <div className="text-center py-12">
                <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Belum ada pembayaran</h3>
                <p className="text-gray-500 mb-4">Mulai dengan mencatat pembayaran pertama</p>
                {isAdmin && (
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Tambah Pembayaran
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
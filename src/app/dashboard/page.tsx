"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Building2,
  Users,
  DollarSign,
  Wrench,
  FileText,
  Home,
  LogOut,
  Plus,
  TrendingUp,
  AlertCircle,
  MessageSquare
} from "lucide-react"
import { User as UserIcon } from "lucide-react"
import { signOut } from "next-auth/react"
import { toast } from "sonner"

interface DashboardStats {
  totalProperties: number
  totalUnits: number
  occupiedUnits: number
  totalTenants: number
  monthlyRevenue: number
  pendingMaintenance: number
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    totalProperties: 0,
    totalUnits: 0,
    occupiedUnits: 0,
    totalTenants: 0,
    monthlyRevenue: 0,
    pendingMaintenance: 0
  })
  const [isLoading, setIsLoading] = useState(true)
  const [openTicketCount, setOpenTicketCount] = useState<number | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchDashboardStats()
      // Owner: fetch open tickets count and subscribe to notifications
      if (session.user.role === "OWNER") {
        fetchOpenTicketsCount()
        const es = new EventSource(`/api/notifications/stream`)
        // Custom event
        es.addEventListener("notify", (e) => {
          try {
            const payload = JSON.parse((e as MessageEvent).data)
            toast.info(`Balasan admin di: ${payload.title}`, {
              description: payload.preview,
              action: {
                label: "Buka Chat",
                onClick: () => router.push(`/owner/tickets/${payload.ticketId}`)
              }
            })
          } catch { }
        })
        // Fallback: default message event
        es.onmessage = (e) => {
          try {
            const payload = JSON.parse(e.data)
            if (payload?.type === "notify") {
              toast.info(`Balasan admin di: ${payload.title}`, {
                description: payload.preview,
                action: {
                  label: "Buka Chat",
                  onClick: () => router.push(`/owner/tickets/${payload.ticketId}`)
                }
              })
            }
          } catch { }
        }
        // Optional: ready event confirms connection
        es.addEventListener("ready", () => {
          // connection established
        })
        return () => es.close()
      }
    }
  }, [session])

  const fetchDashboardStats = async () => {
    try {
      const response = await fetch("/api/dashboard/stats")
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error("Failed to fetch dashboard stats:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchOpenTicketsCount = async () => {
    try {
      const res = await fetch("/api/tickets?status=OPEN")
      if (res.ok) {
        const data = await res.json()
        setOpenTicketCount(Array.isArray(data) ? data.length : 0)
      }
    } catch { }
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
  const occupancyRate = stats.totalUnits > 0 ? (stats.occupiedUnits / stats.totalUnits * 100).toFixed(1) : "0"

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Building2 className="h-8 w-8 text-primary mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">
                Sistem Manajemen Properti
              </h1>
              <Badge variant="secondary" className="ml-3">
                {isAdmin ? "Admin" : "Pemilik"}
              </Badge>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {session.user.name}
              </span>
              {!isAdmin && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/owner/profile")}
                >
                  <UserIcon className="h-4 w-4 mr-2" />
                  Profil
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut()}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Keluar
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Properti</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProperties}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Unit Terisi</CardTitle>
              <Home className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.occupiedUnits}/{stats.totalUnits}
              </div>
              <p className="text-xs text-muted-foreground">
                Tingkat hunian: {occupancyRate}%
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Penghuni</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTenants}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pendapatan Bulanan</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                Rp {stats.monthlyRevenue.toLocaleString("id-ID")}
              </div>
            </CardContent>
          </Card>

          {/* {!isAdmin && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ticket Terbuka</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{openTicketCount ?? "-"}</div>
                <Button className="mt-2" variant="outline" size="sm" onClick={() => router.push("/owner/tickets")}>
                  Lihat Ticket
                </Button>
              </CardContent>
            </Card>
          )} */}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Plus className="h-5 w-5 mr-2" />
                Aksi Cepat
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                className="w-full justify-start"
                variant="outline"
                onClick={() => router.push(isAdmin ? "/admin/properties" : "/owner/properties")}
              >
                <Building2 className="h-4 w-4 mr-2" />
                {isAdmin ? "Tambah Properti" : "Lihat Properti"}
              </Button>
              <Button
                className="w-full justify-start"
                variant="outline"
                onClick={() => router.push(isAdmin ? "/admin/tenants" : "/owner/tenants")}
              >
                <Users className="h-4 w-4 mr-2" />
                {isAdmin ? "Tambah Penghuni" : "Lihat Penghuni"}
              </Button>
              <Button
                className="w-full justify-start"
                variant="outline"
                onClick={() => router.push(isAdmin ? "/admin/payments" : "/owner/payments")}
              >
                <DollarSign className="h-4 w-4 mr-2" />
                {isAdmin ? "Catat Pembayaran" : "Lihat Pembayaran"}
              </Button>
              {isAdmin && (
                <Button
                  className="w-full justify-start"
                  variant="outline"
                  onClick={() => router.push("/admin/owners")}
                >
                  <Users className="h-4 w-4 mr-2" />
                  Kelola User
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <AlertCircle className="h-5 w-5 mr-2" />
                Status Maintenance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {stats.pendingMaintenance}
              </div>
              <p className="text-sm text-muted-foreground">
                Menunggu perbaikan
              </p>
              <Button
                className="w-full mt-3"
                variant="outline"
                onClick={() => router.push(isAdmin ? "/admin/maintenance" : "/owner/maintenance")}
              >
                Lihat Detail
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2" />
                Performa
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Tingkat Hunian</span>
                  <span className="text-sm font-medium">{occupancyRate}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full"
                    style={{ width: `${occupancyRate}%` }}
                  ></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Ringkasan</TabsTrigger>
            <TabsTrigger value="properties">Properti</TabsTrigger>
            <TabsTrigger value="tenants">Penghuni</TabsTrigger>
            <TabsTrigger value="payments">Pembayaran</TabsTrigger>
            <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
            <TabsTrigger value="reports">Laporan</TabsTrigger>
            <TabsTrigger value="tickets">Ticketing</TabsTrigger>
            {isAdmin && <TabsTrigger value="owners">User</TabsTrigger>}
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Ringkasan Bulanan</CardTitle>
                <CardDescription>
                  Overview performa properti bulan ini
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <p className="text-sm text-muted-foreground">Tingkat Hunian</p>
                    <p className="text-2xl font-semibold">{occupancyRate}%</p>
                    <p className="text-xs text-muted-foreground">{stats.occupiedUnits}/{stats.totalUnits} unit terisi</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Penghuni Aktif</p>
                    <p className="text-2xl font-semibold">{stats.totalTenants}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Perkiraan Pendapatan Bulan Ini</p>
                    <p className="text-2xl font-semibold">Rp {stats.monthlyRevenue.toLocaleString("id-ID")}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Maintenance Menunggu</p>
                    <p className="text-2xl font-semibold text-orange-600">{stats.pendingMaintenance}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Properti</p>
                    <p className="text-2xl font-semibold">{stats.totalProperties}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="properties">
            <Card>
              <CardHeader>
                <CardTitle>Manajemen Properti</CardTitle>
                <CardDescription>
                  Kelola semua properti Anda
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push(isAdmin ? "/admin/properties" : "/owner/properties")}>
                  {isAdmin ? "Kelola Properti" : "Lihat Properti"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tenants">
            <Card>
              <CardHeader>
                <CardTitle>Manajemen Penghuni</CardTitle>
                <CardDescription>
                  Kelola data penghuni dan tamu
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push(isAdmin ? "/admin/tenants" : "/owner/tenants")}>
                  {isAdmin ? "Kelola Penghuni" : "Lihat Penghuni"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle>Manajemen Pembayaran</CardTitle>
                <CardDescription>
                  Pantai status pembayaran dan tagihan
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push(isAdmin ? "/admin/payments" : "/owner/payments")}>
                  {isAdmin ? "Kelola Pembayaran" : "Lihat Pembayaran"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="maintenance">
            <Card>
              <CardHeader>
                <CardTitle>Maintenance</CardTitle>
                <CardDescription>
                  Kelola permintaan maintenance dan perbaikan
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push(isAdmin ? "/admin/maintenance" : "/owner/maintenance")}>
                  {isAdmin ? "Kelola Maintenance" : "Lihat Maintenance"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports">
            <Card>
              <CardHeader>
                <CardTitle>Laporan & Grafik</CardTitle>
                <CardDescription>
                  Lihat laporan keuangan dan analitik
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push(isAdmin ? "/admin/reports" : "/owner/reports")}>
                  Lihat Laporan
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tickets">
            <Card>
              <CardHeader>
                <CardTitle>Sistem Ticketing</CardTitle>
                <CardDescription>
                  {session.user.role === "ADMIN" ? "Kelola ticket dan komunikasi pengguna" : "Buat ticket untuk chat dengan admin"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => router.push(session.user.role === "ADMIN" ? "/admin/tickets" : "/owner/tickets")}>
                  <MessageSquare className="h-4 w-4 mr-2" />
                  {session.user.role === "ADMIN" ? "Masuk ke Ticketing" : "Buka Chat Admin"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {isAdmin && (
            <TabsContent value="owners">
              <Card>
                <CardHeader>
                  <CardTitle>Manajemen User</CardTitle>
                  <CardDescription>
                    Kelola akun user properti
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={() => router.push("/admin/owners")}>
                    Kelola User
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  )
}
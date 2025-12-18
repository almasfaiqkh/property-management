import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function UnauthorizedPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
            <div className="max-w-md w-full bg-white shadow-sm rounded-lg p-8 text-center">
                <h1 className="text-2xl font-semibold mb-2">Akses Ditolak</h1>
                <p className="text-gray-600 mb-6">Anda tidak memiliki hak akses untuk halaman ini.</p>
                <div className="flex items-center justify-center gap-3">
                    <Link href="/dashboard">
                        <Button>Ke Dashboard</Button>
                    </Link>
                    <Link href="/login">
                        <Button variant="outline">Ganti Akun</Button>
                    </Link>
                </div>
            </div>
        </div>
    )
}

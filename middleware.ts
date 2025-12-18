import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const isAdmin = token?.role === "ADMIN"
    const isOwner = token?.role === "OWNER"

    const pathname = req.nextUrl.pathname

    // Require auth on matched routes
    if (!token) {
      return NextResponse.redirect(new URL("/login", req.url))
    }

    // Protect admin routes
    if (pathname.startsWith("/admin") && !isAdmin) {
      return NextResponse.redirect(new URL("/unauthorized", req.url))
    }

    // Protect owner routes
    if (pathname.startsWith("/owner") && !isOwner) {
      return NextResponse.redirect(new URL("/unauthorized", req.url))
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      // Always run our function; we'll redirect inside when no token
      authorized: () => true
    },
  }
)

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/owner",
    "/owner/:path*",
    "/api/admin/:path*",
    "/api/owner/:path*",
  ]
}
import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Se receber ?code=... em qualquer rota pública que não seja /auth/callback (ex: fallback redirect do Supabase para a raiz)
  if (request.nextUrl.searchParams.has('code') && !pathname.startsWith('/auth/callback')) {
    const callbackUrl = request.nextUrl.clone()
    callbackUrl.pathname = '/auth/callback'
    return NextResponse.redirect(callbackUrl)
  }

  // Rotas públicas (vitrine, checkout do cliente, recibo, login, landing page) não chamam Supabase
  const isProtected = 
    pathname.startsWith('/admin') || 
    pathname.startsWith('/onboarding') || 
    pathname.startsWith('/superadmin') ||
    pathname.startsWith('/meus-pedidos')

  if (!isProtected) {
    return NextResponse.next()
  }

  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isSuperAdmin } from '@/lib/auth'

function getEffectiveOrigin(request: Request, fallbackOrigin: string): string {
  const forwardedHost = request.headers.get('x-forwarded-host')
  const host = request.headers.get('host')
  const proto = request.headers.get('x-forwarded-proto') || 'https'

  if (process.env.NODE_ENV === 'development') {
    return fallbackOrigin
  }
  if (forwardedHost) {
    return `${proto}://${forwardedHost}`
  }
  if (host && !host.includes('localhost')) {
    return `${proto}://${host}`
  }
  return fallbackOrigin || process.env.NEXT_PUBLIC_SITE_URL || 'https://sistema-gestao-pqemp.vercel.app'
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const plano = searchParams.get('plano') || ''
  const nextParam = searchParams.get('next')
  const appOrigin = getEffectiveOrigin(request, origin)

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, {
                  ...options,
                  httpOnly: true,
                  secure: process.env.NODE_ENV === 'production',
                  sameSite: 'lax',
                })
              )
            } catch {}
          },
        },
      }
    )

    const { error, data } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('Erro no exchangeCodeForSession:', error)
    }

    if (!error && data.user?.email) {
      // Detecta se o fluxo é de recuperação de senha (recovery)
      // O Supabase PKCE envia type=recovery no parâmetro 'next' ou no session
      const isRecoveryFlow = nextParam === '/auth/redefinir-senha'

      if (isRecoveryFlow) {
        return NextResponse.redirect(`${appOrigin}/auth/redefinir-senha`)
      }

      let next = '/admin'
      const email = data.user.email
      const name = data.user.user_metadata?.full_name || data.user.email.split('@')[0]
      const avatarUrl = data.user.user_metadata?.avatar_url || data.user.user_metadata?.picture || null
      const safeNext =
        nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
          ? nextParam
          : null

      let dbUser = await prisma.user.findUnique({ where: { email } })

      // Validação de Superadmin via variável de ambiente SUPERADMIN_EMAILS
      if (isSuperAdmin(email)) {
        if (!dbUser || dbUser.role !== 'SUPERADMIN') {
          dbUser = await prisma.user.upsert({
            where: { email },
            update: { role: 'SUPERADMIN', avatarUrl: avatarUrl || undefined },
            create: {
              email,
              name: "Super Admin",
              role: 'SUPERADMIN',
              phone: "00000000000",
              avatarUrl
            }
          })
        }
        next = safeNext || '/superadmin'
      } else if (!dbUser) {
        // Novo usuário (E-mail/Senha ou Google) -> Criar no Prisma
        dbUser = await prisma.user.create({
          data: {
            email,
            name,
            phone: data.user.user_metadata?.phone || "",
            avatarUrl,
            role: plano ? 'TENANT' : 'CUSTOMER'
          }
        })
        next = safeNext || (plano ? `/onboarding?plano=${plano}` : '/meus-pedidos')
      } else {
        if (avatarUrl && dbUser.avatarUrl !== avatarUrl) {
          await prisma.user.update({
            where: { id: dbUser.id },
            data: { avatarUrl },
          })
        }
        if (dbUser.role === 'SUPERADMIN') {
          next = safeNext || '/superadmin'
        } else if (dbUser.role === 'TENANT' || dbUser.tenantId) {
          next = safeNext || '/admin'
        } else if (dbUser.role === 'CUSTOMER') {
          // Se veio de uma vitrine (/loja/[slug]), retorna exatamente para ela
          next = safeNext || (plano ? `/onboarding?plano=${plano}` : '/meus-pedidos')
        } else {
          next = safeNext || '/meus-pedidos'
        }
      }

      return NextResponse.redirect(`${appOrigin}${next}`)
    }
  }

  return NextResponse.redirect(`${appOrigin}/login?error=auth-failed`)
}

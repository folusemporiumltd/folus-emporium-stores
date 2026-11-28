import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value)
          )
        },
      },
    }
  )

  const { data } = await supabase.auth.getClaims()
  const user = data?.claims
  const pathname = request.nextUrl.pathname
  // Until each module is routed to the Store database, prevent administrators
  // from editing the main website's records through this separate storefront.
  if (pathname.startsWith('/admin/') && !pathname.startsWith('/admin/products') && !['/admin/dashboard','/admin/orders','/admin/coupons','/admin/inventory','/admin/reports','/admin/storefront','/admin/company','/admin/reviews','/admin/customers','/admin/customers/export'].includes(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin/dashboard'
    return NextResponse.redirect(url)
  }
  if (pathname.startsWith('/api/admin/') && !pathname.startsWith('/api/admin/products/') && pathname !== '/api/admin/reports/export') {
    return NextResponse.json({ error: 'This Store admin module is unavailable while its data is being separated.' }, { status: 503 })
  }
  const publicRoute =
    pathname === '/' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/newsletter') ||
    pathname === '/shop' ||
    pathname.startsWith('/shop/') ||
    pathname === '/cart' ||
    pathname === '/wishlist' ||
    pathname === '/help' ||
    pathname.startsWith('/help/') ||
    pathname === '/about' ||
    pathname.startsWith('/about/') ||
    pathname === '/blog' ||
    pathname.startsWith('/blog/') ||
    pathname === '/careers' ||
    pathname.startsWith('/careers/') ||
    pathname === '/faq' ||
    pathname === '/shipping-policy' ||
    pathname === '/return-policy' ||
    pathname === '/privacy-policy' ||
    pathname === '/terms-and-conditions' ||
    pathname === '/contact' ||
    pathname.startsWith('/p/') ||
    pathname.startsWith('/payment/callback') ||
    pathname.startsWith('/api/folus-va') ||
    pathname === '/api/paystack/verify' ||
    pathname === '/api/paystack/webhook' ||
    pathname === '/api/store/health' ||
    pathname === '/api/newsletter/subscribe' ||
    pathname === '/api/resend/webhook' ||
    pathname === '/api/assets/folus-email-logo'

  if (!user && !publicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

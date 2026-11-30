import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { DB_SCHEMA } from './schema'

/** Anon-key client that respects RLS. Use in Server Components and Route Handlers. */
export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      db: { schema: DB_SCHEMA },
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component — cookie writes are ignored here; handled by middleware
          }
        },
      },
    }
  )
}

function makeServiceRoleClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      db: { schema: DB_SCHEMA },
      // No user session on the server: nothing to store, refresh or detect.
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }
  )
}

let serviceRoleClient: ReturnType<typeof makeServiceRoleClient> | null = null

/**
 * Service-role client that bypasses RLS. Server-side only. Never import in
 * client components. It holds no per-user state, so one instance is reused
 * across requests on a warm server instead of being rebuilt for every bid.
 */
export function createServiceRoleClient() {
  serviceRoleClient ??= makeServiceRoleClient()
  return serviceRoleClient
}

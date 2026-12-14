import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

function assertSafePublicKey(key: string): void {
  if (key.startsWith('sb_secret_')) {
    throw new Error(
      'Configuración insegura: NEXT_PUBLIC_SUPABASE_ANON_KEY no puede usar una Secret key (sb_secret_*).'
    );
  }
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = Buffer.from(normalized, 'base64').toString('utf8');
      const payload = JSON.parse(json) as { role?: string };
      if (payload.role === 'service_role') {
        throw new Error(
          'Configuración insegura: NEXT_PUBLIC_SUPABASE_ANON_KEY no puede usar service_role.'
        );
      }
    } catch (e) {
      if (e instanceof Error && e.message.includes('Configuración insegura')) throw e;
    }
  }
}

export function getPublicSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    throw new Error(
      'Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en web-store/.env.local.'
    );
  }

  assertSafePublicKey(anonKey);

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedClient;
}

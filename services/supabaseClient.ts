import 'react-native-url-polyfill/auto';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let supabaseClient: SupabaseClient | null = null;

function isValidSupabaseUrl(url: string | undefined): boolean {
  if (!url) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function hasSupabaseConfig(): boolean {
  return Boolean(isValidSupabaseUrl(supabaseUrl) && supabaseAnonKey);
}

export function getSupabaseConfigError(): string {
  if (!supabaseUrl && !supabaseAnonKey) {
    return 'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to enable node sync.';
  }

  if (!supabaseUrl) {
    return 'Supabase is missing EXPO_PUBLIC_SUPABASE_URL.';
  }

  if (!isValidSupabaseUrl(supabaseUrl)) {
    return 'Supabase URL must be an https URL (for example: https://<project-ref>.supabase.co).';
  }

  return 'Supabase is missing EXPO_PUBLIC_SUPABASE_ANON_KEY.';
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!hasSupabaseConfig()) {
    return null;
  }

  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return supabaseClient;
}

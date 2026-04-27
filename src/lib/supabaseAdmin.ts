import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const serviceRoleKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!serviceRoleKey) {
  console.warn('VITE_SUPABASE_SERVICE_ROLE_KEY is not set. Teacher management will be unavailable.');
}

// Service role client — bypasses RLS. Used only for admin operations:
// creating/deleting auth users, reading all school profiles.
export const supabaseAdmin = createClient(supabaseUrl || '', serviceRoleKey || '', {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export const ensureAvatarsBucket = async () => {
  try {
    await supabaseAdmin.storage.createBucket('avatars', { public: true });
  } catch {
    // Bucket already exists — fine
  }
};

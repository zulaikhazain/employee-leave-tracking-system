import { createClient } from '@/utils/supabase/server';

export type AppRole = 'employee' | 'manager' | 'hr_admin';

export async function requireRole(allowedRoles: AppRole[]) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Unauthorized: Not logged in');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single();

  if (profileError || !profile || !allowedRoles.includes(profile.role as AppRole)) {
    throw new Error('Forbidden: Insufficient permissions');
  }

  return { user, profile };
}
'use server';

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

async function assertHrAdmin () {
    const supabase = await createClient ();
    const { 
        data: { user },
    } = await supabase.auth.getUser ();

    if (!user) throw new Error ('Not authenticated');

    const { data: profile } = await supabase
    .from ('profiles')
    .select ('role')
    .eq ('id', user.id)
    .single ();

    if (profile?.role !== 'hr_admin') {
        throw new Error ('Unauthorized: HR Admin access required');
    }

    return supabase;
}

export async function createLeavePolicy (formData: FormData) {
    const supabase = await assertHrAdmin ();
    const name = String (formData.get('name') || '').trim();
    const defaultDays = Number (formData.get ('default_days') || 0);
    const requiresAttachment = formData.get('requires_attachment') === 'on';

    if (!name || defaultDays < 0) {
        return { error: 'Please provide a valid policy name and allowance days.'};
    }

    const { data: newType, error } = await supabase
    .from ('leave_types')
    .insert({
        name,
        default_days: defaultDays,
        requires_attachment: requiresAttachment,
    })
    .select('id, default_days')
    .single ();

    if (error || !newType) {
        return { error: error?.message || 'Failed to create leave policy.'};
    }

    const currentYear = new Date().getFullYear();
    const { data: allProfiles } = await supabase.from ('profiles').select ('id');

    if (allProfiles && allProfiles.length > 0) {
        const seedRows = allProfiles.map((p) => ({
            user_id: p.id,
            leave_type_id: newType.id,
            year: currentYear,
            total_days: newType.default_days,
            used_days: 0,
            pending_days: 0,
        }));

        await supabase
        .from ('leave_balances')
        .upsert(seedRows, { onConflict: 'user_id, leave_type_id, year' });
    }

    revalidatePath('/admin/policies');
    revalidatePath('/dashboard');
    return { success: true };
}

export async function updateLeavePolicy (formData: FormData) {
    const supabase = await assertHrAdmin ();
    const id = String (formData.get('id') || '');
    const defaultDays = Number (formData.get('default_days') || 0);
    const requiresAttachment = formData.get ('requires_attachment') === 'on';

    const { error } = await supabase
    .from ('leave_types')
    .update ({
        default_days: defaultDays,
        requires_attachment: requiresAttachment,
    })
    .eq('id', id);

    if (error) return { error: error.message };

    revalidatePath('/admin/policies');
    return { success: true };
}

export async function updateEmployeeAssignment (formData: FormData) {
    const supabase = await assertHrAdmin ();
    const userId = String (formData.get('user_id') || '');
    const managerIdRaw = String (formData.get('manager_id') || '')
    const role = String (formData.get('role') || 'employee');
    const employeeCode = String (formData.get('employee_code') || '').trim();

    const { error } = await supabase
    .from ('profiles')
    .update({
        manager_id: managerIdRaw === '' ? null: managerIdRaw,
        role,
        employee_code: employeeCode || null,
    })
    .eq('id', userId);

    if (error) return { error: error.message };

    revalidatePath('/admin/employees');
    return { success: true };
}

export async function adjustEmployeeBalance (formData: FormData) {
    const supabase = await assertHrAdmin ();
    const userId = String (formData.get('user_id') || '');
    const leaveTypeId = String(formData.get('leave_type_id') || '');
    const newTotalDays = Number(formData.get('total_days') || 0);
    const year = new Date ().getFullYear();

    const { error } = await supabase
    .from ('leave_balances')
    .upsert (
        {
            user_id: userId,
            leave_type_id: leaveTypeId,
            year,
            total_days: newTotalDays,
        },
        { onConflict: 'user_id, leave_type_id, year' }
    );

    if (error) return { error: error.message };

    revalidatePath ('/admin/employees');
    revalidatePath ('/dashboard');
    return { success: true };
}
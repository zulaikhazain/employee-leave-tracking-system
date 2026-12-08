'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function submitLeaveRequest (formData: {
    leaveTypeId: string;
    startDate: string;
    endDate: string;
    session: 'full'|'am'| 'pm';
    totalDays: number;
    reason: string;
    attachmentUrl?: string | null;
}) {
    const supabase = await createClient ();
    const {
        data: {user},
    } = await supabase.auth.getUser ();

    if (!user) {
        return {error: 'You must be logged in to submit a request.' };
    }

    const start = new Date (formData.startDate);
    const end = new Date (formData.endDate);
    const today = new Date ();
    today.setHours (0,0,0,0);

if (end < start) {
    return { error: 'Invalid end date.'};
}

if (start < today) {
    return { error: 'Invalid start date.'};
}

if (formData.totalDays <= 0) {
    return { error: 'Invalid total days'};
}

const { data: overlaps, error: overlapError} = await supabase 
.from ('leave_requests')
.select ('id, start_date, end_date, status')
.eq('user_id', user.id)
.in('status', ['pending', 'approved'])
.lte ('start_date', formData.endDate)
.gte ('end_date', formData.startDate);

if (overlapError) {
    return { error: `Fail to check existing leave dates: ${overlapError.message}` };
};

if (overlaps && overlaps.length > 0) {
    return {
        error: `You already have a ${overlaps[0].status} request overlapping ${overlaps[0].start_date} to ${overlaps[0].end_date}.`,
    };
}

const currentYear = new Date ().getFullYear ();
const { data: balance, error: balError } = await supabase
. from ('leave_balances')
.select('id, total_days, used_days, pending_days')
.eq ('user_id', user.id)
.eq ('leave_type_id', formData.leaveTypeId)
.eq('year', currentYear)
.single();

if (balError || !balance) {
    return { error: 'Leave balance record not found.'};
}

const remaining =
Number (balance.total_days) -
Number (balance.used_days) -
Number (balance.pending_days);

if (formData.totalDays > remaining) {
    return { error: `Insufficient balance. You only have ${remaining} days left.` }
}

const { error: insertError } = await supabase.from ('leave_requests').insert ({
    user_id: user.id,
    leave_type_id: formData.leaveTypeId,
    start_date: formData.startDate,
    end_date: formData.endDate,
    session: formData.session,
    total_days : formData.totalDays,
    reason: formData.reason,
    attachment_url: formData.attachmentUrl || null,
    status: 'pending',
});

if (insertError) {
    return { error: insertError?.message};
}

const newPending = Number (balance?.pending_days) + Number (formData.totalDays);
const { error: updateError } = await supabase
.from ('leave_balances')
.update ({ pending_days: newPending})
.eq('id', balance.id);

if (updateError) {
    return {error: 'Leave submitted,but failed to update pending balance.'};
}

revalidatePath('/dashboard');
return { success: true} ;
}
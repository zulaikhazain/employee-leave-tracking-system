'use server';

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

async function sendDecisionEmail ({
    toEmail,
    employeeName,
    leaveType,
    dates,
    decision,
    rejectionReason,
}: {
    toEmail: string;
    employeeName: string;
    leaveType: string;
    dates: string;
    decision: 'approved' | 'rejected';
    rejectionReason?: string;
}) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || !toEmail) return;

    const subject = `Leave Request ${decision === 'approved' ? 'Approved' : 'Rejected'}: ${leaveType}`;
    const html = `
    <p> Hi ${employeeName}, </p>
    <p> Your <strong>${leaveType}</strong> request for <strong>${dates} </strong> has been <strong>${decision.toUpperCase()} </strong>.</p>${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>`: ''}
    <p> Log in to your Leave Portal to view updated balances.</p>
    `;

    await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },

        body: JSON.stringify ({
            from: 'Leave Portal <onboarding@resend.dev>',
            to: [toEmail],
            subject,
            html,
        }),
    }).catch((err) => console.error ('Email notification failed:', err));
}

export async function approveRequestAction(requestId: string) {
    const supabase = await createClient ();
    const {
        data: { user },
    } = await supabase.auth.getUser ();

    if (!user) return { error: 'Unauthorized'};

    const { data: reqDetails } = await supabase
    .from ('leave_requests')
    .select('start_date, end_date, leave_types(name), profiles!leave_requests_user_id_fkey(email, full_name)')
    .eq('id', requestId)
    .single();

    const { error } = await supabase.rpc ('approve_leave_request', {
        p_request_id: requestId,
        p_reviewer_id: user.id,
    });

    if (error) {
        return { error: error.message };
    }

    if (reqDetails) {
        const emp = (reqDetails as any).profiles;
        const typeName = (reqDetails as any).leave_types?.name || 'Leave';
        const dateRange = 
        reqDetails.start_date === reqDetails.end_date
        ?reqDetails.start_date
        : `${reqDetails.start_date} to ${reqDetails.end_date}`;

        await sendDecisionEmail ({
            toEmail: emp?.email,
            employeeName: emp?.full_name || 'Employee',
            leaveType: typeName,
            dates: dateRange,
            decision: 'approved',
        });
    }

    revalidatePath('/approvals');
    revalidatePath('/dashboard');
    return { success: true };
}

export async function rejectRequestAction (requestId: string, reason:string) {
    const supabase = await createClient ();
    const {
        data: { user },
    } = await supabase.auth.getUser ();

    if (!user) return { error: 'Unauthorized'};
    if (!reason.trim ()) return {error: 'Please enter a rejection comment.'};

    const{ data: reqDetails } = await supabase
    .from ('leave_requests')
    .select('start_date, end_date, leave_types(name),profiles!leave_requests_user_id_fkey(email, full_name)')
    .eq ('id', requestId)
    .single ();

    const { error } = await supabase.rpc ('reject_leave_request', {
        p_request_id: requestId,
        p_reviewer_id: user.id,
        p_reason: reason.trim(),
    });

    if (error) {
        return { error: error.message };
    }

    if (reqDetails) {
        const emp = (reqDetails as any).profiles;
        const typeName = (reqDetails as any).leave_types?.name || 'Leave';
        const dateRange =
        reqDetails.start_date === reqDetails.end_date
        ? reqDetails.start_date
        : `${reqDetails.start_date} to ${reqDetails.end_date}`;

        await sendDecisionEmail ({
            toEmail: emp?.email,
            employeeName: emp?.full_name || 'Employee',
            leaveType: typeName,
            dates: dateRange,
            decision: 'rejected',
            rejectionReason: reason.trim(),
        });
    }

    revalidatePath('/approvals');
    revalidatePath('/dashboard');
    return { success: true};
}

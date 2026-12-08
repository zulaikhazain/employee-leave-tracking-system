import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { ApprovalsTable, PendingApprovalItem } from '@/components/ApprovalsTable';

async function ApprovalsContent() {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', user.id)
        .single();

    if (!profile || (profile.role !== 'manager' && profile.role !== 'hr_admin')) {
        redirect('/dashboard?error=unauthorized');
    }

    let query = supabase
        .from('leave_requests')
        .select(`
            id,
            user_id,
            start_date,
            end_date,
            session,
            total_days,
            reason,
            attachment_url,
            leave_types ( name ),
            profiles!leave_requests_user_id_fkey!inner ( full_name, email, manager_id )
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: true });

    if (profile.role === 'manager') {
        query = query.eq('profiles.manager_id', user.id);
    }

    const { data: pendingRequests } = await query;

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
                <div>
                    <h1 className="text-2xl font-bold">Pending Leave Approval</h1>
                    <p className="text-sm text-slate-400">
                        Viewing as <span className="capitalize text-slate-200">{profile.role.replace('_', ' ')}</span>
                        {profile.role === 'manager' ? ' (Direct Reports Only)' : ' (All Employees)'}
                    </p>
                </div>

                <Link
                    href="/dashboard"
                    className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
                >
                    ← Back to My Dashboard
                </Link>
            </header>

            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <ApprovalsTable requests={(pendingRequests as unknown as PendingApprovalItem[]) || []} />
            </section>
        </div>
    );
}

export default function ApprovalsPage() {
    return (
        <main className="min-h-screen bg-slate-950 p-6 text-slate-100 md:p-10">
            <Suspense fallback={<div className="mx-auto max-w-6xl text-sm text-slate-400">Loading pending approvals...</div>}>
                <ApprovalsContent />
            </Suspense>
        </main>
    );
}
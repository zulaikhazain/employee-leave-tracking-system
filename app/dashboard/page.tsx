import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { SignOutButton } from '@/components/SignOutButton';
import { ApplyLeaveModal } from '@/components/ApplyLeaveModal';

export default async function DashboardPage({
    searchParams,
}: {
    searchParams: Promise<{ action?: string; error?: string }>;
}) {
    const resolvedParams = await searchParams;
    const isApplyOpen = resolvedParams.action === 'apply';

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

    const currentYear = new Date().getFullYear();
    const { data: balances } = await supabase
        .from('leave_balances')
        .select('leave_type_id, total_days, used_days, pending_days, leave_types(id, name, requires_attachment)')
        .eq('user_id', user.id)
        .eq('year', currentYear);

    const { data: requests } = await supabase
        .from('leave_requests')
        .select('id, start_date, end_date, session, total_days, status, created_at, leave_types (name)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    const annualBal = balances?.find((b: any) =>
        b.leave_types?.name.toLowerCase().includes('annual')
    );

    const sickBal = balances?.find((b: any) =>
        b.leave_types?.name.toLowerCase().includes('sick')
    );

    const annualRemaining = annualBal
        ? Number(annualBal.total_days) -
          Number(annualBal.used_days) -
          Number(annualBal.pending_days)
        : 0;

    const sickRemaining = sickBal
        ? Number(sickBal.total_days) -
          Number(sickBal.used_days) -
          Number(sickBal.pending_days)
        : 0;

    const pendingCount =
        requests?.filter((r) => r.status === 'pending').length ?? 0;

    const statusStyles: Record<string, string> = {
        pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        rejected: 'bg-red-500/15 text-red-300 border-red-500/30',
    };

    return (
        <main className="min-h-screen bg-slate-950 p-6 text-slate-100 md:p-10">
            <div className="mx-auto max-w-5xl space-y-8">
                {/* Header */}
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
                    <div>
                        <h1 className="text-2xl font-bold">
                            Welcome, {profile?.full_name || 'Employee'}
                        </h1>

                        <p className="text-sm text-slate-400">
                            Role: <span className="capitalize text-slate-200">{profile?.role}</span>
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            href="/calendar"
                            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                        >
                            Calendar
                        </Link>

                        {(profile?.role === 'manager' || profile?.role === 'hr_admin') && (
                            <Link
                                href="/approvals"
                                className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                            >
                                Approvals
                            </Link>
                        )}

                        {profile?.role === 'hr_admin' && (
                            <Link
                                href="/admin/employees"
                                className="rounded-lg border border-purple-500/40 bg-purple-950/40 px-4 py-2 text-sm font-semibold text-purple-200 transition hover:bg-purple-900/50"
                            >
                                HR Admin
                            </Link>
                        )}

                        <Link
                            href="/dashboard?action=apply"
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                        >
                            + Apply Leave
                        </Link>
                        <SignOutButton />
                    </div>
                </header>

                {/* Unauthorized redirect banner */}
                {resolvedParams.error === 'unauthorized' && (
                    <div className="rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">
                        Access Denied: You do not have permission to view that page.
                    </div>
                )}

                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                            Available Annual Leave
                        </p>
                        <p className="mt-2 text-3xl font-bold text-blue-400">
                            {annualRemaining} <span className="text-sm font-normal text-slate-400">days</span>
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                            Sick Leave Remaining
                        </p>
                        <p className="mt-2 text-3xl font-bold text-emerald-400">
                            {sickRemaining} <span className="text-sm font-normal text-slate-400">days</span>
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                            Pending Requests
                        </p>
                        <p className="mt-2 text-3xl font-bold text-amber-400">
                            {pendingCount}
                        </p>
                    </div>
                </section>

                <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                    <h2 className="mb-4 text-lg font-semibold">My Leave History</h2>

                    {!requests || requests.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-400">
                            No leave requests submitted yet. Click &ldquo;+ Apply Leave&rdquo; to get started.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                                    <tr>
                                        <th className="pb-3 pr-4">Date</th>
                                        <th className="pb-3 pr-4">Type</th>
                                        <th className="pb-3 pr-4">Days</th>
                                        <th className="pb-3 pr-4">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/70">
                                    {requests.map((req: any) => (
                                        <tr key={req.id} className="hover:bg-slate-800/30">
                                            <td className="py-3.5 pr-4 font-medium text-slate-200">
                                                {req.start_date === req.end_date
                                                    ? `${req.start_date} (${req.session.toUpperCase()})`
                                                    : `${req.start_date} → ${req.end_date}`}
                                            </td>
                                            <td className="py-3.5 pr-4 text-slate-300">
                                                {req.leave_types?.name}
                                            </td>
                                            <td className="py-3.5 pr-4 text-slate-300">
                                                {req.total_days}
                                            </td>
                                            <td className="py-3.5">
                                                <span
                                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                                                        statusStyles[req.status] || ''
                                                    }`}
                                                >
                                                    {req.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>

            {/* Apply Leave Modal (/dashboard?action=apply) */}
            <ApplyLeaveModal
                isOpen={isApplyOpen}
                balances={(balances as any) || []}
                userId={user.id}
            />
        </main>
    );
}
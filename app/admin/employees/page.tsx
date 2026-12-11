import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { EmployeeAdminTable } from '@/components/EmployeeAdminTable';

async function EmployeesContent () {
    const supabase = await createClient ();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect ('/login');

    const { data: profile } = await supabase
    .from ('profiles')
    .select ('role')
    .eq('id', user.id)
    .single();

    if (profile?.role !== 'hr_admin') {
        redirect('/dashboard?error=unauthorized');
    }

    const currentYear = new Date ().getFullYear();

    const [{ data: employees }, { data: leaveTypes }, { data: balances }] =
    await Promise.all([
        supabase
        .from ('profiles')
        .select('id, full_name, email, role, manager_id, employee_code')
        .order('full_name', { ascending: true}),
        supabase.from('leave_types').select('id, name').order('name', { ascending:true }),
        supabase
        .from ('leave_balances')
        .select('user_id, leave_type_id, total_days, used_days, pending_days, leave_types(name)')
        .eq('year', currentYear),
    ]);

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
                <div>
                    <h1 className="text-2xl font-bold"> Employee Directory & Balances </h1>
                    <p className="text-sm text-slate-400">
                        Manage reporting lines, leave entitlements and payroll CSV exports
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Link 
                    href="/admin/policies"
                    className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200"
                    >
                        Leave Policies →
                    </Link>
                    <Link
                    href="/dashboard"
                    className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
                    >
                        ← Dashboard
                    </Link>
                </div>
            </header>

            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <EmployeeAdminTable
                employees={employees || []}
                leaveTypes={leaveTypes || []}
                balances={(balances as any) || []}
            />
            </section>
        </div>
    );
}

export default function AdminEmployeesPage () {
    return (
        <main className="min-h-screen bg-slate-950 p-6 text-slate-100 md:p-10">
            <Suspense fallback={<div className="mc-auto max-w-6xl text-slate-400">Loading employees...</div>}>
            <EmployeesContent />
            </Suspense>
        </main>
    );
}
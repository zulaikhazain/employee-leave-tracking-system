import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { PolicyManager } from '@/components/PolicyManager';

async function PoliciesContent () {
    const supabase = await createClient ();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect('/login');

    const { data: profile } = await supabase
    .from ('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

    if (profile?.role !== 'hr_admin') {
        redirect('/dashboard?error=unauthorized');
    }

    const { data: policies } = await supabase
    .from('leave_types')
    .select('id, name,default_days, requires_attachment')
    .order('name', { ascending: true });

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
                <div>
                    <h1 className="text-2xl font-bold"> Leave Policies </h1>
                    <p className="text-sm text-slate-400">
                        Configure standard annual allowances and add custom leave types
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Link
                    href="/admin/employees"
                    className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
                    >
                        Manage Employees →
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
                <PolicyManager policies={policies || []}/>
            </section>
        </div>
    );
}

export default function AdminPoliciesPage() {
    return (
        <main className="min-h-screen bg-slate-950 p-6 text-slate-100 md:p-10">
            <Suspense fallback={<div className="mx-auto max-w-5xl text-sm text-slate-400"> Loading policies... </div>}>
            <PoliciesContent />
            </Suspense>
        </main>
    );
}

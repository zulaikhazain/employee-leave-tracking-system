import { Suspense } from 'react';
import Link from 'next/link';
import { redirect  } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { TeamCalendar, CalendarLeaveItem } from '@/components/TeamCalendar';

export default async function CalendarPage () {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    const [{data: approvedLeaves }, { data: leaveTypes }, { data: employees }] =
    await Promise.all ([
        supabase
        .from('leave_requests')
        .select(`id,
            user_id,
            start_date,
            end_date,
            session,
            total_days,
            leave_types ( id, name ),
            profiles!leave_requests_user_id_fkey ( full_name, email )
            `)
            .eq('status', 'approved')
            .order('start_date', {ascending: true }),
            supabase.from('leave_types').select('id, name').order('name', { ascending: true }), 
            supabase.from('profiles').select('id, full_name, email').order('full_name', { ascending: true }),  
        ]);

        return (
            <main className="min-h-screen bg-slate-950 p-6 text-slate-100 md:p-10">
                <div className="mx-auto max-w-7xl space-y-6">
                    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
                        <div>
                            <h1 className="text-2xl font-bold"> Leave Calendar</h1>
                            <p className="text-sm text-slate-400">
                                Approved Leave
                            </p>
                        </div>

                        <Link href="/dashboard"
                        className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
                        >
                        ← Back to My Dashboard
                        </Link>
                    </header>

                    <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                        <TeamCalendar
                        requests={(approvedLeaves as unknown as CalendarLeaveItem[]) || []}
                        leaveTypes={leaveTypes || []}
                        employees={employees || []}
                        />
                    </section>
                </div>
            </main>
        );     
}
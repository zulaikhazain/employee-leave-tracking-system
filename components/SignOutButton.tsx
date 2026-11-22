'use client';

import { createClient } from '@/utils/supabase/client';
import {useRouter } from 'next/navigation';

export function SignOutButton () {
    const router = useRouter ();
    const supabase = createClient ();

    async function handleSignOut () {
        await supabase.auth.signOut ();
        router.push ('/login');
        router.refresh ();
    }

    return (
        <button
        onClick = {handleSignOut}
        className="rounded bg-slate-800 px-3 py-1.5 text-sm text-slate-200 hover:bg-red-600 hover: text-white transition"
        >
            Sign Out
        </button>
    );
}
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client';
import { submitLeaveRequest } from '@/app/dashboard/actions'

type LeaveBalanceItem = {
    leave_type_id: string;
    total_days: number;
    used_days: number;
    pending_days: number;
    leave_types: {
        id: string;
        name: string;
        requires_attachment: boolean;
    };
};

export function ApplyLeaveModal ({
    isOpen,
    balances,
    userId,
}: {
    isOpen: boolean;
    balances: LeaveBalanceItem [];
    userId: string;
}) {
    const router = useRouter ();
    const supabase = createClient ();

    const [leaveTypeId, setLeaveTypeId] = useState (
        balances [0]?.leave_type_id || ''
    );

    const [startDate, setStartDate] = useState ('');
    const [endDate, setEndDate] = useState ('');
    const [session, setSession] = useState < 'full' | 'am' | 'pm'> ('full');
    const [reason, setReason] = useState ('');
    const [file, setFile] = useState < File | null > (null);
    const [loading, setLoading] = useState (false);
    const [errorMsg, setErrorMsg] = useState ('');

    useEffect(() => {
  if (!leaveTypeId && balances.length > 0) {
    setLeaveTypeId(balances[0].leave_type_id);
  }
}, [balances, leaveTypeId]);

    const selectedBalance = balances.find ((b) => b.leave_type_id ===leaveTypeId);
    const remainingDays = selectedBalance
    ? Number (selectedBalance.total_days) -
    Number (selectedBalance.used_days) -
    Number (selectedBalance.pending_days)
    : 0;

    const isSickLeave = 
    selectedBalance?.leave_types?.name.toLowerCase().includes('sick') ?? false;

    const calculatedDays = useMemo (() => {
        if (!startDate || !endDate) return 0;
        const start = new Date (startDate);
        const end = new Date (endDate);
        if (end < start) return 0;

        if (session !== 'full') {
            return 0.5;
        }

        const diffTime = Math.abs(end.getTime () - start.getTime ());
        const diffDays = Math.ceil (diffTime / (1000 * 60 * 60 * 24)) + 1;
        return diffDays;
    }, [startDate, endDate, session]);

    const exceedsBalance = calculatedDays > remainingDays;
    
    if (!isOpen) return null;

    function closeModal () {
        setErrorMsg ('');
        router.push('/dashboard');
    }

    async function handleSubmit (e: React.FormEvent) {
        e.preventDefault();
        setLoading (true);
        setErrorMsg ('');

        let attachmentUrl: string | null = null;

        if (isSickLeave && file) {
            const fileExt= file.name.split ('.').pop ();
            const filePath = `${userId}/${Date.now()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage.from('leave-attachments')
            .upload(filePath,file);

            if (uploadError) {
                setErrorMsg(`File upload failed: ${uploadError.message}`);
                setLoading (false);
                return;
            }

            const { data: signedData } = await supabase.storage
            .from('leave-attachments')
            .createSignedUrl(filePath,60*60*24*365);

            attachmentUrl = signedData?.signedUrl || filePath;
        }
        const res = await submitLeaveRequest ( {
        leaveTypeId,
        startDate,
        endDate: session !== 'full' ? startDate: endDate,
        session,
        totalDays: calculatedDays,
        reason,
        attachmentUrl,
    });

    if (res?.error) {
        setErrorMsg (res.error);
        setLoading (false);
    } else {
        setLoading (false);
        closeModal ();
        router.refresh ();
    }
}

return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
        <div className = "w-full max-w-lg rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
            <div className = "mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className = "text-lg font-bold"> Apply for Leave </h2>
                <button
                type="button"
                onClick= {closeModal}
                className = "text-slate-400 hover:text-white"
                > X </button>
            </div>

            {errorMsg && (
                <div className="mb-4 rounded border border-red-800 bg-red-950/60 p-3 text-sm text-red-300">
                    {errorMsg}
                </div>
            )}

            <form onSubmit={handleSubmit} className = "space-y-4">
            {/* Leave Type Dropdown */}
            <div>
                <label className = "mb-1 block text-xs font-medium text-slate-300">
                    Leave Type 
                </label>
                <select
                value={leaveTypeId}
                onChange={(e) => setLeaveTypeId(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                    {balances.map ((b) => {
                        const rem =
                        Number(b.total_days) -
                        Number(b.used_days) -
                        Number(b.pending_days);
                        
                        return (
                            <option key = {b.leave_type_id} value={b.leave_type_id} >
                                {b.leave_types.name} ({rem} days remaining)
                            </option>
                        );
                    })}
                    
                    </select>
            </div>

            <div> 
                <label className = "mb-1 block text-xs font-medium text-slate-300">
                    Duration Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                    {(
                        [ 
                            { id: 'full', label: 'Full Day (s)' },
                            {id: 'am', label: 'Half Day (AM)' },
                            {id: 'pm', label: 'Half Day (PM)'},
                        ] as const
                    ).map ((opt) => (
                        <button
                            key = {opt.id}
                            type = "button"
                            onClick = { () => {
                                setSession(opt.id);
                                if (opt.id !== 'full' && startDate) {
                                    setEndDate (startDate);
                                }
                            }}
                            className={`rounded border py-1.5 text-xs font-medium transition ${
                                session === opt.id
                                ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                                : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                            >
                                {opt.label}
                            </button>
                    ))}
        </div>
    </div>

    <div className = 'grid grid-cols-2 gap-3'>
        <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
                Start Date
            </label>
            <input
            type = "date"
            required
            value = {startDate}
            onChange = {(e) => {
                setStartDate(e.target.value);
                if (session !== 'full' || !endDate) {
                    setEndDate (e.target.value);
                }    
            }}
            className = "w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm focus:outline-none"
            />
        </div>

        <div>
            <label className = "mb-1 block text-xs font-medium text-slate-300">
                End Date
            </label>

            <input
            type = "date"
            required
            disabled={session !== 'full'}
            value= {session !== 'full' ? startDate : endDate}
            onChange={(e) => setEndDate (e.target.value)}
            className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm disabled:opacity-50 focus:border-blue-500 focus:outline-none"
            />
        </div>
    </div>

    <div className="flex items-center justify-between rounded bg-slate-950 px-3 py-2 text-xs">
        <span className = "text-slate-400">
            Requesting: <strong className = "text-white"> {calculatedDays} day(s) </strong>
        </span>
        <span className = "text-slate-400">
            Available: <strong className="text-emerald-400">{remainingDays} day(s) </strong>
        </span>
    </div>

    {exceedsBalance && (
        <div className = "rounded border border-amber-700/60 bg-amber-950/40 p-2.5 text-xs text-amber-300">
            Warning: Requested days ({calculatedDays}) exceed your remaining balance ({remainingDays}).
        </div>
    )}

    {isSickLeave && (
        <div>
            <label className = "mb-1 block text-xs font-medium text-slate-300">
                Medical Certificate (MC)
            </label>
            <input
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png"
            onChange= {(e) => setFile (e.target.files?.[0] || null)}
            className="w-full rounded border border-slate-700 bg-slate-950 p-1.5 text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-blue-600 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-500"
            />
        </div>
    )}

    <div>
        <label className="mb-1 block text-xs font-medium text-slate-300">
            Reason
        </label>
        <textarea
        required
        rows={3}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm focus:border-blue-500 focus:outline-none"
        />
    </div>

    <div className="flex justify-end gap-2 pt-2">
        <button
        type="button"
        onClick={closeModal}
        className="rounded border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
        >
            Cancel
        </button>
        <button
        type="submit"
        disabled={loading || exceedsBalance || calculatedDays <=0}
        className = "rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
            {loading ? 'Submitting...': 'Submit Request'}
        </button>
    </div>
    </form>
    </div>
    </div>
);
}

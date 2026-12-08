'use client'

import { useState } from 'react';
import { approveRequestAction, rejectRequestAction } from '@/app/approvals/actions';

export type PendingApprovalItem = {
    id: string;
    start_date: string;
    end_date: string;
    session: 'full'| 'am' | 'pm';
    total_days: number;
    reason: string;
    attachment_url: string | null;
    leave_types: { name: string } | null;
    profiles: {
        full_name: string | null;
        email: string | null;
    } | null;
};

export function ApprovalsTable ({ requests }: { requests: PendingApprovalItem [] }) {
    const [processingId, setProcessingId] = useState <string | null>(null);
    const [rejectTarget, setRejectTarget] = useState<PendingApprovalItem | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [errorMsg, setErrorMsg] = useState ('');

    async function handleApprove(id: string) {
        setProcessingId (id);
        setErrorMsg ('');
        const res = await approveRequestAction(id);
        if (res?.error) setErrorMsg (res.error);
        setProcessingId (null);
    }

    async function handleConfirmReject (e: React.FormEvent) {
        e.preventDefault ();
        if (!rejectTarget) return;

        setProcessingId (rejectTarget.id);
        setErrorMsg('');
        const res = await rejectRequestAction (rejectTarget.id, rejectReason);

        if (res?.error) {
            setErrorMsg (res.error);
        } else {
            setRejectTarget (null);
            setRejectReason ('');
        }
        setProcessingId (null);
    }

    if (requests.length === 0) {
        return (
            <p className= "py-10 text-center text-sm text-slate-400">
                No pending leave requests awaiting your review.
            </p>
        );
    }

    return (
        <>
        {errorMsg && (
            <div className="mb-4 rounded-lg border border-red-800 bg-red-950/60 p-3 text-sm text-red-300">
                {errorMsg}
            </div>
        )}
        
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <tr>
                        <th className="pb-3 pr-4"> Employee </th>
                        <th className="pb-3 pr-4"> Type</th>
                        <th className="pb-3 pr-4"> Dates</th>
                        <th className="pb-3 pr-4"> Days </th>
                        <th className="pb-3 pr-4"> Attachments</th>
                        <th className ="pb-3 pr-4 text-right"> Actions </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                {requests.map ((req) => (
                    <tr key={req.id} className="hover:bg-slate-800/30">
                        <td className="py-3.5 pr-4">
                            <div className="font-medium text-slate-100">
                                {req.profiles?.full_name || req.profiles?.email ||'Unknown'}
                            </div>
                            <div className="max-w-xs truncate text-xs text-slate-400" title={req.reason}>
        {req.reason}
    </div>
                        </td>
                        <td className="py-3.5 pr-4 text-slate-300">
                            {req.leave_types?.name}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-300">
                            {req.start_date === req.end_date
                            ? `${req.start_date} (${req.session.toUpperCase()})`
                            : `${req.start_date} → ${req.end_date}`}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-slate-200">
                            {req.total_days}
                        </td>
                        <td className="py-3.5 pr-4">
                            {req.attachment_url ? (
                                <a
                                href={req.attachment_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-medium text-blue-400 underline hover:text-blue-300"
                                >
                                    View MC
                                </a>
                            ): (
                                <span className="text-xs text-slate-500">-</span>
                            )}
                        </td>
                        <td className="py-3.5 text-right">
                            <div className="flex justify-end gap-2">
                                <button
                                type="button"
                                disabled={processingId === req.id}
                                onClick={() => handleApprove(req.id)}
                                className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                                >
                                    {processingId === req.id ? 'Saving...' : 'Approve'}
                                </button>
                                <button
                                type="button"
                                disabled={processingId === req.id}
                                onClick={() => {
                                    setRejectTarget(req);
                                    setRejectReason ('');
                                    setErrorMsg('');
                                }}
                                className="rounded border border-red-700/70 bg-red-950/40 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-900/50 disabled:opacity-50"
                                >
                                    Reject
                                </button>
                            </div>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
    
    {/* Reject Reason Modal */}
    {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
                <h3 className="text-lg font-bold"> Reject Leave Request </h3>
                <p className="mt-1 text-xs text-slate-400">
                    Rejecting {rejectTarget.profiles?.full_name || rejectTarget.profiles?.email}&apos;s{' '}
                    {rejectTarget.leave_types?.name} ({rejectTarget.total_days} day(s)).    
                </p>
                
                <form onSubmit={handleConfirmReject} className="mt-4 space-y-4">
                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Rejection Comment (Required)
                        </label>
                        <textarea
                        required
                        rows={3}
                        placeholder="Provide a reason for rejecting this request"
                        value={rejectReason}
                        onChange={(e) => setRejectReason (e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm focus:border-red-500 focus:outline-none"
                    />
                </div>

                <div className ="flex justify-end gap-2">
                    <button 
                    type="button"
                    onClick={() => setRejectTarget(null)}
                    className="rounded border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                    Cancel
                </button>
                <button
                type="submit"
                disabled={processingId === rejectTarget.id || !rejectReason.trim () }
                className="rounded bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                >
                    {processingId === rejectTarget.id ? 'Rejecting...' : 'Confirm Reject'}
                </button>
            </div>
        </form>
    </div>
  </div>
)}
</>
);
}
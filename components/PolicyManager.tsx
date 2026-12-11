'use client';

import { useState, useTransition } from 'react';
import { createLeavePolicy, updateLeavePolicy } from '@/app/admin/actions';

export interface LeavePolicyItem {
    id: string;
    name: string;
    default_days: number;
    requires_attachment: boolean;
}

export function PolicyManager({ policies }: { policies: LeavePolicyItem[] }) {
    const [isPending, startTransition] = useTransition();
    const [message, setMessage] = useState<string | null>(null);

    function handleCreate(formData: FormData) {
        setMessage(null);
        startTransition(async () => {
            const res = await createLeavePolicy(formData);
            if (res?.error) setMessage(`Error: ${res.error}`);
            else setMessage('New leave policy created and seeded to all staff.');
        });
    }

    function handleUpdate(formData: FormData) {
        setMessage(null);
        startTransition(async () => {
            const res = await updateLeavePolicy(formData);
            if (res?.error) setMessage(`Error: ${res.error}`);
            else setMessage('Policy updated.');
        });
    }

    return (
        <div className="space-y-8">
            {message && (
                <div className="rounded-lg border border-blue-800 bg-blue-950/50 p-3 text-sm text-blue-200">
                    {message}
                </div>
            )}

            {/* Add Custom Policy Form */}
            <form
                action={handleCreate}
                className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-5 sm:grid-cols-4 sm:items-end"
            >
                <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">
                        New Leave Type Name
                    </label>
                    <input
                        name="name"
                        required
                        placeholder="e.g. Maternity Leave"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">
                        Default Days / Year
                    </label>
                    <input
                        name="default_days"
                        type="number"
                        min="0"
                        step="0.5"
                        required
                        defaultValue={3}
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                    />
                </div>

                <label className="flex items-center gap-2 pb-2 text-sm text-slate-300">
                    <input
                        name="requires_attachment"
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                    />
                    Requires Attachment (MC/Proof)
                </label>

                <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
                >
                    {isPending ? 'Saving...' : '+ Add Policy'}
                </button>
            </form>

            {/* Existing Policies Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                        <tr>
                            <th className="pb-3 pr-4">Leave Type</th>
                            <th className="pb-3 pr-4">Annual Allowance (Days)</th>
                            <th className="pb-3 pr-4">Requires Attachment</th>
                            <th className="pb-3 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                        {policies.map((policy) => {
                            const formId = `policy-form-${policy.id}`;
                            return (
                                <tr key={policy.id} className="hover:bg-slate-800/20">
                                    <td className="py-3.5 pr-4 font-medium text-slate-200">
                                        <form id={formId} action={handleUpdate}>
                                            <input type="hidden" name="id" value={policy.id} />
                                        </form>
                                        {policy.name}
                                    </td>
                                    <td className="py-3.5 pr-4">
                                        <input
                                            form={formId}
                                            name="default_days"
                                            type="number"
                                            min="0"
                                            step="0.5"
                                            defaultValue={policy.default_days}
                                            className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
                                        />
                                    </td>
                                    <td className="py-3.5 pr-4">
                                        <label className="inline-flex items-center gap-2 text-sm text-slate-300">
                                            <input
                                                form={formId}
                                                name="requires_attachment"
                                                type="checkbox"
                                                defaultChecked={policy.requires_attachment}
                                                className="h-4 w-4 rounded border-slate-700 bg-slate-950"
                                            />
                                            Required
                                        </label>
                                    </td>
                                    <td className="py-3.5 text-right">
                                        <button
                                            form={formId}
                                            type="submit"
                                            disabled={isPending}
                                            className="whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
                                        >
                                            Save Changes
                                        </button>
                                    </td>
                                  </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
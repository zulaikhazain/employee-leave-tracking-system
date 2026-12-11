'use client';

import { useState, useTransition } from 'react';
import { updateEmployeeAssignment, adjustEmployeeBalance } from '@/app/admin/actions';

export interface EmployeeRow {
    id: string;
    full_name: string | null;
    email: string;
    role: string;
    manager_id: string | null;
    employee_code: string | null;
}

export interface BalanceRow {
    user_id: string;
    leave_type_id: string;
    total_days: number;
    used_days: number;
    pending_days: number;
    leave_types: { name: string } | null;
}

interface Props {
    employees: EmployeeRow[];
    leaveTypes: { id: string; name: string } [];
    balances: BalanceRow[];
}

export function EmployeeAdminTable ({ employees, leaveTypes, balances }: Props) {
    const [isPending, startTransition] = useTransition ();
    const [statusMsg, setStatusMsg] = useState<string | null> (null);
    const [modalEmployee, setModalEmployee] = useState <EmployeeRow | null> (null);
    const [selectedTypeId, setSelectedTypeId] = useState<string> (leaveTypes[0]?.id || '');

    const managers = employees.filter ((e) => e.role === 'manager' || e.role === 'hr_admin');

    function handleRowSave(formData: FormData) {
        setStatusMsg(null);
        startTransition (async () => {
            const res = await updateEmployeeAssignment(formData);
            if (res?.error) setStatusMsg(`Error: ${res.error}`);
            else setStatusMsg('Employee details updated.');
        });
    }

    function handleBalanceSubmit (formData: FormData) {
        setStatusMsg(null);
        startTransition (async () => {
            const res = await adjustEmployeeBalance(formData);
            if (res?.error) {
                setStatusMsg(`Error: ${res.error}`);
            } else {
                setStatusMsg(`Updated leave balances for ${modalEmployee?.full_name || modalEmployee?.email}.`);
                setModalEmployee(null);
            }
        });
    }

    function handleExportCsv () {
        const typeHeaders = leaveTypes.map((lt) => `${lt.name} Used (Days)`);
        const headers = ['Employee Name', 'IC / Employee ID', 'Email', 'Role', ...typeHeaders];

        const rows = employees.map((emp) => {
            const empBalances = balances.filter((b) => b.user_id === emp.id);
            const usedPerType = leaveTypes.map((lt) => {
                const match = empBalances.find((b) => b.leave_type_id === lt.id);
                return match ? String(match.used_days) : '0';
            });

            return [
                `"${(emp.full_name || '').replace(/"/g, '""')}"`,
                `"${(emp.employee_code || 'N/A').replace(/"/g, '""')}"`,
                `"${emp.email}"`,
                emp.role,
                ...usedPerType,
            ].join(',');
        });

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        const dateStamp = new Date ().toISOString().slice(0, 10);
        link.href = url;
        link.setAttribute('download', `payroll-leave-summary-${dateStamp}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL (url);
    }

    const currentModalBalance = modalEmployee
    ? balances.find (
        (b) => b.user_id === modalEmployee.id && b.leave_type_id === selectedTypeId
    )
    : null;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-slate-400">
                    Assign reporting managers, set IC/Staff IDs, and adjust annual entitlements.
                </p>
                <button
                type="button"
                onClick={handleExportCsv}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                    Export Payroll CSV
                </button>
            </div>

            {statusMsg && (
                <div className="rounded-lg border border-blue-800 bg-blue-950/50 p-3 text-sm text-blue-200">
                    {statusMsg}
                </div>
            )}

            <div className="overflow-x-auto">
                <table className = "w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                        <tr>
                            <th className="pb-3 pr-4"> Employee</th>
                            <th className="pb-3 pr-4"> IC / Staff ID</th>
                            <th className="pb-3 pr-4"> Role </th>
                            <th className="pb-3 pr-4"> Assigned Manager</th>
                            <th className="pb-3 text-right"> Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                    {employees.map((emp) => {
                        const formId = `emp-form-${emp.id}`;
                        return (
                            <tr key={emp.id} className="hover:bg-slate-800/20">
                                <td className = "py-3.5 pr-4">
                                    <form id={formId} action={handleRowSave} >
                                        <input type="hidden" name="user_id" value={emp.id} />
                                    </form>
                                    <div className="font-medium text-slate-100">{emp.full_name || 'Unnamed'} </div>
                                    <div className="text-xs text-slate-400">{emp.email}</div>
                                </td>

                                <td className="py-3.5 pr-4">
                                    <input 
                                    form={formId}
                                    name="employee_code"
                                    defaultValue={emp.employee_code || ''}
                                    placeholder="e.g. KN-001"
                                    className="w-32 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                    />
                                </td>
                                <td className="py-3.5 pr-4">
                                    <select 
                                    form={formId}
                                    name="role"
                                    defaultValue={emp.role}
                                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                    >
                                        <option value="employee">employee</option>
                                        <option value="manager">manager</option>
                                        <option value="hr_admin">hr_admin</option>
                                    </select>
                                </td>

                                <td className="py-3.5 pr-4">
                                    <select
                                    form={formId}
                                    name="manager_id"
                                    defaultValue={emp.manager_id || ''}
                                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                    >
                                        <option value="">— No Manager —</option>
                                        {managers
                                        .filter((m) => m.id !== emp.id)
                                        .map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.full_name || m.email}
                                                </option>
                                            ))}
                                        </select>
                                    </td>

                                    <td className="py-3.5 text-right">
                                        <div className="inline-flex items-center gap-2">
                                            <button
                                            form={formId}
                                            type="submit"
                                            disabled={isPending}
                                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                                            >
                                                Save
                                            </button>

                                            <button
                                            type="button"
                                            onClick={() => {
                                                setModalEmployee(emp);
                                                if (leaveTypes[0]) setSelectedTypeId(leaveTypes[0].id);
                                            }}
                                            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                                            >
                                                Adjust Balance
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>

        {/* Adjust Balance Modal */}
        {modalEmployee && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
                    <h2 className="text-lg font-bold text-white">
                        Adjust Leave Balance - {modalEmployee.full_name || modalEmployee.email}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                        Set the total entitlement days for {new Date().getFullYear()} 
                    </p>

                    <form action={handleBalanceSubmit} className="mt-5 space-y-4">
                        <input type="hidden" name="user_id" value={modalEmployee.id} />
                        
                        <div>
                            <label className="mb-1 block text-xs font-medium text-slate-300">
                                Leave Type
                            </label>
                            <select
                            name="leave_type_id"
                            value={selectedTypeId}
                            onChange={(e) => setSelectedTypeId(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                            >
                                {leaveTypes.map((lt) => (
                                    <option key={lt.id} value={lt.id}>
                                        {lt.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {currentModalBalance && (
                            <p className="text-xs text-slate-400">
                                Current: <strong className="text-slate-200">{currentModalBalance.total_days}</strong> total | {' '}
                                <strong className="text-slate-200">{currentModalBalance.used_days}</strong> used | {' '}
                                <strong className="text-slate-200">{currentModalBalance.pending_days}</strong> pending
                            </p>
                        )}

                        <div>
                            <label className="mb-1 block text-xs font-medium text-slate-300">
                                New Total Entitlement (Days)
                            </label>
                            <input
                            name="total_days"
                            type="number"
                            step="0.5"
                            min="0"
                            required
                            key={selectedTypeId}
                            defaultValue={currentModalBalance?.total_days ?? 14}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                            />
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                            type="button"
                            onClick={() => setModalEmployee(null)}
                            className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                            >
                                Cancel
                            </button>
                            <button
                            type="submit"
                            disabled={isPending}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                            >
                                {isPending ? 'Updating...' : 'Save Balance'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )}
    </div>
    );
}
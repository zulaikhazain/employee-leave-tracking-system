'use client';

import { useMemo, useState } from 'react';

export interface CalendarLeaveItem {
    id: string;
    user_id: string;
    start_date: string;
    end_date: string;
    session: 'full' | 'am' |'pm';
    total_days: number;
    leave_types: {
        id: string;
        name: string;
    } | null;
    profiles: {
        full_name: string | null;
        email: string;
    } | null;
}

interface TeamCalendarProps {
    requests: CalendarLeaveItem [];
    leaveTypes: { id: string; name: string } [];
    employees: { id: string; full_name: string | null; email: string } [];
}

const PILL_STYLES: Record<string, string> = {
    'Annual leave': 'border-blue-500/40 bg-blue-500/20 text-blue-200',
    'Sick Leave': 'border-emerald-500/40 bg-emerald-500/20 text-emerald-200',
    'Emergency Leave': 'border-amber-500/40 bg-amber-500/20 text-amber-200',
    'Unpaid Leave': 'border-rose-500/40 bg-rose-500/20 text-rose-200',
};

function getPillClass (leaveTypeName?: string) {
    if (!leaveTypeName) return 'border-purple-500/40 bg-purple-500/20 text-purple-200';
    return PILL_STYLES[leaveTypeName] ?? 'border-purple-500/40 bg-purple-500/20 text-purple-200';
}

function formatDateKey (year: number, monthIndex: number, day: number): string {
    const m = String(monthIndex + 1).padStart (2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
}

export function TeamCalendar ({ requests, leaveTypes, employees } : TeamCalendarProps) {
    const today = new Date ();
    const [currentMonth, setCurrentMonth] = useState (
        new Date (today.getFullYear (), today.getMonth(), 1)
    );
    const [selectedLeaveType, setSelectedLeaveType] = useState<string> ('all');
    const [selectedEmployee, setSelectedEmployee] = useState<string>('all');

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const filteredRequests = useMemo(() => {
        return requests.filter((req) => {
            const matchesType =
            selectedLeaveType === 'all' || req.leave_types?.id === selectedLeaveType;
            const matchesEmployee =
            selectedEmployee === 'all' || req.user_id === selectedEmployee;
            return matchesType && matchesEmployee;
        });
    }, [requests, selectedLeaveType, selectedEmployee]);

    const firstDayOfWeek = new Date (year, month,1).getDay();
    const daysInMonth = new Date (year, month + 1, 0).getDate();
    const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());

    const calendarCells: (number | null) [] = [
        ...Array.from({ length: firstDayOfWeek }, () => null),
        ...Array.from({ length: daysInMonth }, (_, idx) => idx + 1),
    ];

    const monthLabel = currentMonth.toLocaleDateString ('en-MY', {
        month: 'long',
        year: 'numeric',
    });

    return (
        <div className="space-y-5">
            {/* Top Toolbar: Month Navigation & Filters */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <button
                    type="button"
                    onClick={() => setCurrentMonth (new Date (year, month-1,1))}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
                    >
                        ← Previous
                    </button>
                    <button
                    type="button"
                    onClick={() => setCurrentMonth(new Date(today.getFullYear (), today.getMonth(), 1))}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
                    >
                        Today
                    </button>
                    <button
                    type="button"
                    onClick={() => setCurrentMonth (new Date (year, month + 1, 1))}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
                    >
                    Next →
                    </button>
                    <h2 className="ml-2 text-lg font-semibold text-white">{monthLabel}</h2>
                </div>

                {/* Filter Dropdowns */}
                <div className="flex flex-wrap items-center gap-3">
                    <select
                    value={selectedLeaveType}
                    onChange={(e) => setSelectedLeaveType(e.target.value)}
                    aria-label="Filter by Leave Type"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none"
                    >
                        <option value="all"> All Leave Types </option>
                        {leaveTypes.map((lt) => (
                            <option key={lt.id} value={lt.id}>
                                {lt.name}
                            </option>
                        ))}
                    </select>

                    <select
                    value={selectedEmployee}
                    onChange={(e) => setSelectedEmployee (e.target.value)}
                    aria-label="Filter by Employee"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-blue-500 focus:outline-none"
                    >
                        <option value="all"> All Employees</option>
                        {employees.map ((emp) => (
                            <option key={emp.id} value={emp.id}>
                                {emp.full_name || emp.email}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Color Legend */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                {leaveTypes.map ((lt) => (
                    <span
                    key={lt.id}
                    className={`rounded-full border px-2.5 py-0.5 font-medium ${getPillClass(lt.name)}`}
                >
                    {lt.name}
                </span>
                ))}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-900/80 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dayName) => (
                    <div key={dayName} className="py-2.5">
                        {dayName}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7">
                {calendarCells.map((dayNumber, idx)=> {
                    if (!dayNumber) {
                        return (
                            <div
                            key={`empty-${idx}`}
                            className="min-h-[115px] border-b border-r border-slate-800/70 bg-slate-950/40"
                            />                            
                        );
                    }

                    const dateKey = formatDateKey(year, month, dayNumber);
                    const isToday = dateKey === todayKey;

                    const dayLeaves = filteredRequests.filter (
                        (req) => req.start_date <= dateKey && req.end_date >= dateKey
                    );

                    return (
                        <div 
                        key={dateKey}
                        className={`min-h-[115px] border-b border-r border-slate-800/70 p-2 transition ${
                            isToday ? 'bg-blue-950/20': 'bg-slate-900/30'
                        }`}
                        >
                        <div className="mb-1.5 flex items-center justify-between">
                            <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                                isToday
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-400'
                            }`}
                            >
                                {dayNumber}
                            </span>
                            {dayLeaves.length > 0 && (
                                <span className="text-[11px] text-slate-500">
                                {dayLeaves.length} out
                            </span>
                            )}
                        </div>

                        <div className="space-y-1">
                            {dayLeaves.map((leave) => {
                                const displayName =
                                leave.profiles?.full_name ||
                                leave.profiles?.email.split('@')[0] ||
                                'Staff';
                                const sessionTag = leave.session !== 'full' ? ` (${leave.session.toUpperCase()})`: '';

                                return (
                                    <div
                                    key={`${leave.id}-${dateKey}`}
                                    className={`truncate rounded border px-1.5 py-0.5 text-xs font-medium ${getPillClass(leave.leave_types?.name)}`}
                                >
                                {displayName}
                                {sessionTag}
                                </div>
                                );
                            })}
                        </div>
                    </div>
                );
                })}
            </div>
        </div>
    </div>
  );
}
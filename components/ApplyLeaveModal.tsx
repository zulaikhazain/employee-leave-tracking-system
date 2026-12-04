'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client';
import { submitLeaveRequest } from '@/app/dashboard/actions'

type LeaveBalanceItem = {
    leave_type_id: string;
    total_days: number;
    used_days: number;
    pending_days: number;
    leave_type: {
        id: string;
        name: string;
        requires_attachment: boolean;
    };
};

export function ApplyLeaveModal ({
    
})
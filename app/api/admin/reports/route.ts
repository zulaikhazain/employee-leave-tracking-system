import { NextResponse } from 'next/server';
import { requireRole } from '@/utils/auth/checkRole';

export async function GET() {
  try {
    const { profile } = await requireRole(['hr_admin']);
    return NextResponse.json({
      message: `Welcome HR Admin ${profile.full_name}`,
    });
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : 'Forbidden: Insufficient permissions';
    return NextResponse.json({ error: errorMessage }, { status: 403 });
  }
}
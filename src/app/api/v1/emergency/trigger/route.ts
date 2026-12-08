import { NextRequest, NextResponse } from 'next/server';
import { triggerEmergencyWithFallback } from '@/lib/supabase-service';
import { verifyIoTDeviceRequest } from '@/lib/rbac';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const deviceUid = typeof body?.device_uid === 'string' ? body.device_uid.trim() : '';

    const authCheck = await verifyIoTDeviceRequest(req, deviceUid);
    if (!authCheck.allowed) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const result = await triggerEmergencyWithFallback(deviceUid);
    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message || 'Gagal memicu sinyal darurat.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '🚨 Sinyal darurat berhasil dipicu dan disinkronkan ke Supabase.',
      status: 'TRIGGERED',
      device_uid: deviceUid,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { success: false, message: 'Internal Server Error', error: err.message },
      { status: 500 }
    );
  }
}

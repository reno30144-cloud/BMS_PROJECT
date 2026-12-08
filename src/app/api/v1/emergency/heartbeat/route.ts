import { NextRequest, NextResponse } from 'next/server';
import { recordHeartbeatWithFallback } from '@/lib/supabase-service';
import { verifyIoTDeviceRequest } from '@/lib/rbac';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const deviceUid = typeof body?.device_uid === 'string' ? body.device_uid.trim() : '';
    const { rssi, battery_level } = body;

    const authCheck = await verifyIoTDeviceRequest(req, deviceUid);
    if (!authCheck.allowed) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const result = await recordHeartbeatWithFallback(deviceUid, rssi, battery_level);
    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message || 'Perangkat tidak terdaftar di database.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      status: 'ACK',
      message: 'Detak jantung tercatat dengan sukses di database.',
      server_time: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { success: false, message: 'Internal Server Error', error: err.message },
      { status: 500 }
    );
  }
}

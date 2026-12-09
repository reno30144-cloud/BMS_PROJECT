export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';
import { polsekStore } from '@/lib/polsek-store';
import { PoliceStation } from '@/types/bems';
import { verifyAdminRequest, verifyAuthenticatedRequest } from '@/lib/rbac';

export async function GET(req: Request) {
  try {
    const auth = await verifyAuthenticatedRequest(req);
    if (!auth.authenticated) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    let polseks: PoliceStation[] = polsekStore.getPolseks();

    if (isSupabaseConfigured && supabaseAdmin) {
      try {
        const { data: dbPolseks, error } = await supabaseAdmin
          .from('banks')
          .select('*')
          .eq('branch_name', 'SERVER_POLSEK');

        if (!error && dbPolseks) {
          const mapped: PoliceStation[] = dbPolseks.map((b: {
            id: string;
            name: string;
            address: string;
            latitude?: string | number | null;
            longitude?: string | number | null;
            code?: string;
            created_at?: string;
          }) => ({
            id: b.id,
            name: b.name,
            address: b.address,
            latitude: b.latitude !== undefined && b.latitude !== null ? parseFloat(String(b.latitude)) : -5.4012,
            longitude: b.longitude !== undefined && b.longitude !== null ? parseFloat(String(b.longitude)) : 105.2425,
            code: b.code,
            isServerNode: true,
            createdAt: b.created_at,
          }));

          polseks = mapped;
          polsekStore.setPolseks(polseks);
        }
      } catch (dbErr) {
        console.warn('Gagal memuat polsek dari Supabase, menggunakan polsekStore:', dbErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: polseks,
        total: polseks.length,
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
      }
    );
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data kantor polsek', error: err.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await verifyAuthenticatedRequest(req);
    if (!auth.authenticated) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const body = await req.json();
    const { name, address, latitude, longitude } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, message: 'Nama Polsek wajib diisi.' },
        { status: 400 }
      );
    }

    if (!address || !address.trim()) {
      return NextResponse.json(
        { success: false, message: 'Alamat Polsek wajib diisi.' },
        { status: 400 }
      );
    }

    const lat = latitude !== undefined && latitude !== '' ? parseFloat(String(latitude)) : -5.4012;
    const lng = longitude !== undefined && longitude !== '' ? parseFloat(String(longitude)) : 105.2425;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { success: false, message: 'Koordinat Latitude dan Longitude harus berupa angka yang valid.' },
        { status: 400 }
      );
    }

    let polsekId = `polsek-${Date.now()}`;
    const cleanName = name.trim();
    const cleanAddress = address.trim();
    const cleanCode = `POLSEK-${(cleanName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'POL').toUpperCase()}-${Date.now().toString().slice(-4)}`;

    if (isSupabaseConfigured && supabaseAdmin) {
      const { data: dbData, error: dbErr } = await supabaseAdmin
        .from('banks')
        .insert({
          name: cleanName,
          branch_name: 'SERVER_POLSEK',
          code: cleanCode,
          address: cleanAddress,
          emergency_contact: '110',
          latitude: lat,
          longitude: lng,
        })
        .select('id, created_at')
        .single();

      if (dbErr || !dbData) {
        return NextResponse.json(
          { success: false, message: `Gagal menyimpan kantor polsek ke database: ${dbErr?.message || 'Unknown error'}` },
          { status: 400 }
        );
      }
      polsekId = dbData.id;
    }

    const newPolsek: PoliceStation = {
      id: polsekId,
      name: cleanName,
      address: cleanAddress,
      latitude: lat,
      longitude: lng,
      code: cleanCode,
      isServerNode: true,
      createdAt: new Date().toISOString(),
    };

    polsekStore.addPolsek(newPolsek);

    return NextResponse.json({
      success: true,
      message: `Kantor ${cleanName} berhasil didaftarkan sebagai Server Wilayah.`,
      data: newPolsek,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { success: false, message: 'Gagal menambahkan kantor polsek', error: err.message },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const auth = await verifyAuthenticatedRequest(req);
    if (!auth.authenticated) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const body = await req.json();
    const { id, name, address, latitude, longitude } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID Polsek wajib disertakan.' },
        { status: 400 }
      );
    }

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, message: 'Nama Polsek wajib diisi.' },
        { status: 400 }
      );
    }

    if (!address || !address.trim()) {
      return NextResponse.json(
        { success: false, message: 'Alamat Polsek wajib diisi.' },
        { status: 400 }
      );
    }

    const lat = latitude !== undefined && latitude !== '' ? parseFloat(String(latitude)) : -5.4012;
    const lng = longitude !== undefined && longitude !== '' ? parseFloat(String(longitude)) : 105.2425;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { success: false, message: 'Koordinat Latitude dan Longitude harus berupa angka yang valid.' },
        { status: 400 }
      );
    }

    const cleanName = name.trim();
    const cleanAddress = address.trim();

    if (isSupabaseConfigured && supabaseAdmin) {
      const { error: dbErr } = await supabaseAdmin
        .from('banks')
        .update({
          name: cleanName,
          address: cleanAddress,
          latitude: lat,
          longitude: lng,
        })
        .eq('id', id);

      if (dbErr) {
        return NextResponse.json(
          { success: false, message: `Gagal memperbarui data polsek di database: ${dbErr.message}` },
          { status: 400 }
        );
      }
    }

    polsekStore.updatePolsek(id, {
      name: cleanName,
      address: cleanAddress,
      latitude: lat,
      longitude: lng,
    });

    return NextResponse.json({
      success: true,
      message: `Data ${cleanName} berhasil diperbarui.`,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui kantor polsek', error: err.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.allowed) {
      return NextResponse.json(
        { success: false, message: authCheck.message },
        { status: authCheck.status }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'ID Polsek wajib disertakan.' },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured && supabaseAdmin) {
      const { error: dbErr } = await supabaseAdmin.from('banks').delete().eq('id', id);
      if (dbErr) {
        return NextResponse.json(
          { success: false, message: `Gagal menghapus polsek dari database: ${dbErr.message}` },
          { status: 500 }
        );
      }
    }

    polsekStore.deletePolsek(id);

    return NextResponse.json({
      success: true,
      message: 'Kantor Polsek berhasil dihapus.',
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus kantor polsek', error: err.message },
      { status: 500 }
    );
  }
}


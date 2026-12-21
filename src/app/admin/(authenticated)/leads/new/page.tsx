import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { ManualLeadForm, type CourtOption } from '@/components/admin/ManualLeadForm';
import { getActiveSupplementsCatalog } from '@/lib/crm/pricing-supplements';

export const dynamic = 'force-dynamic';

export default async function NewManualLeadPage() {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect('/admin/login');
    }

    const { data: admin } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .single();

    if (!admin || (admin.role !== 'ADMIN' && admin.role !== 'SUPERADMIN')) {
        redirect('/');
    }

    const [{ data: courtsRows }, supplementsCatalog] = await Promise.all([
        supabase
            .from('courts')
            .select('judicial_district, name')
            .order('judicial_district', { ascending: true }),
        getActiveSupplementsCatalog(),
    ]);

    const seen = new Set<string>();
    const courts: CourtOption[] = [];
    for (const row of courtsRows || []) {
        const value = (row.judicial_district || row.name || '').trim();
        if (!value || seen.has(value)) continue;
        seen.add(value);
        courts.push({
            value,
            label: row.judicial_district ? `${row.judicial_district} (${row.name})` : row.name,
        });
    }

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto space-y-6">
                <header className="space-y-2">
                    <Link
                        href="/admin/leads"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Volver a leads</span>
                    </Link>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                        Nuevo lead
                    </h1>
                    <p className="text-sm text-slate-500">
                        Alta manual de contactos recibidos por teléfono, email, web o presencial.
                    </p>
                </header>

                <ManualLeadForm courts={courts} supplementsCatalog={supplementsCatalog} />
            </div>
        </div>
    );
}

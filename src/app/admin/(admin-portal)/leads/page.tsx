import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Plus, Phone, Mail, ShieldAlert, Gavel, Pencil } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { LEAD_CHANNEL_LABELS } from '@/lib/constants/leads';

export const dynamic = 'force-dynamic';

interface AdminLeadsPageProps {
    searchParams: Promise<{ created?: string; updated?: string; highlight?: string }>;
}

export default async function AdminLeadsPage({ searchParams }: AdminLeadsPageProps) {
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

    const params = await searchParams;
    const justCreated = params?.created === '1';
    const justUpdated = params?.updated === '1';
    const highlightId = params?.highlight || null;

    const { data: leads, error } = await supabase
        .from('leads')
        .select(
            'id, name, phone, email, systemin, incident_type, judicial_district, jail, is_taken, created_at, wa_state'
        )
        .order('created_at', { ascending: false })
        .limit(100);

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto space-y-6">
                <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                        <Link
                            href="/admin/dashboard"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Volver al panel</span>
                        </Link>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                            Leads
                        </h1>
                        <p className="text-sm text-slate-500">
                            Pipeline unificado de contactos entrantes (WhatsApp y entrada manual).
                        </p>
                    </div>

                    <Link
                        href="/admin/leads/new"
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition-colors inline-flex items-center justify-center gap-2 shrink-0"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Nuevo lead</span>
                    </Link>
                </header>

                {(justCreated || justUpdated) && (
                    <div
                        role="status"
                        className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold flex items-center gap-2.5"
                    >
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>{justUpdated ? 'Lead actualizado' : 'Lead creado'}</span>
                    </div>
                )}

                {error ? (
                    <div className="p-6 bg-white rounded-2xl border border-red-200 text-red-700 text-sm">
                        Error cargando leads: {error.message}
                    </div>
                ) : !leads || leads.length === 0 ? (
                    <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
                        <p className="text-slate-600 font-medium">Todavía no hay leads registrados.</p>
                        <Link
                            href="/admin/leads/new"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Nuevo lead</span>
                        </Link>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="divide-y divide-slate-100">
                            {leads.map((lead) => {
                                const isHighlighted = highlightId === lead.id;
                                const channelLabel =
                                    LEAD_CHANNEL_LABELS[lead.systemin || 'other'] ||
                                    lead.systemin ||
                                    'Otro';

                                return (
                                    <div
                                        key={lead.id}
                                        className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                            isHighlighted ? 'bg-amber-50/80' : 'hover:bg-slate-50/70'
                                        }`}
                                    >
                                        <div className="space-y-1.5 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-bold text-slate-900 text-sm sm:text-base truncate">
                                                    {lead.name || 'Sin nombre'}
                                                </span>
                                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                                    {channelLabel}
                                                </span>
                                                <span
                                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                                        lead.is_taken
                                                            ? 'bg-indigo-50 text-indigo-700'
                                                            : 'bg-emerald-50 text-emerald-700'
                                                    }`}
                                                >
                                                    {lead.is_taken ? 'Asignado' : 'Disponible'}
                                                </span>
                                                {lead.jail && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-red-100 text-red-700">
                                                        <ShieldAlert className="w-3 h-3" />
                                                        Guardia 24h
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                                {lead.phone && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                                                        {lead.phone}
                                                    </span>
                                                )}
                                                {lead.email && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                                                        {lead.email}
                                                    </span>
                                                )}
                                                {lead.incident_type && (
                                                    <span className="font-medium text-slate-700">
                                                        {lead.incident_type}
                                                    </span>
                                                )}
                                                {lead.judicial_district && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Gavel className="w-3.5 h-3.5 text-slate-400" />
                                                        {lead.judicial_district}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="text-xs text-slate-400">
                                                {new Date(lead.created_at).toLocaleString('es-ES', {
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                            <Link
                                                href={`/admin/leads/${lead.id}`}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                                <span>Editar</span>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

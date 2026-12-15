import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
    ArrowLeft,
    CheckCircle2,
    Plus,
    Phone,
    Mail,
    ShieldAlert,
    Gavel,
    Pencil,
    FolderOpen,
    Ban,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import {
    DISCARD_REASON_LABELS,
    INCIDENT_TYPE_LABELS,
    LEAD_CHANNEL_LABELS,
    LEAD_STATUS_BADGE_CLASSES,
    LEAD_STATUS_LABELS,
    type DiscardReason,
    type LeadStatus,
} from '@/lib/constants/leads';

export const dynamic = 'force-dynamic';

type LeadTab = 'active' | 'new' | 'contacted' | 'converted' | 'discarded' | 'all';

interface AdminLeadsPageProps {
    searchParams: Promise<{
        tab?: string;
        created?: string;
        updated?: string;
        highlight?: string;
    }>;
}

const TABS: { id: LeadTab; label: string }[] = [
    { id: 'active', label: 'Nuevos + En contacto' },
    { id: 'new', label: 'Nuevos' },
    { id: 'contacted', label: 'En contacto' },
    { id: 'converted', label: 'Convertidos' },
    { id: 'discarded', label: 'Descartados' },
    { id: 'all', label: 'Todos' },
];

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
    const rawTab = params?.tab as LeadTab | undefined;
    const activeTab: LeadTab = TABS.some((t) => t.id === rawTab) ? (rawTab as LeadTab) : 'active';
    const justCreated = params?.created === '1';
    const justUpdated = params?.updated === '1';
    const highlightId = params?.highlight || null;

    const { data: leads, error } = await supabase
        .from('leads')
        .select(
            'id, name, phone, email, systemin, incident_type, judicial_district, jail, is_taken, status, discard_reason, converted_case_id, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(300);

    const allLeads = (leads || []).map((l) => {
        const resolvedStatus: LeadStatus =
            (l.status as LeadStatus) || (l.is_taken ? 'contacted' : 'new');
        return { ...l, resolvedStatus };
    });

    const counts: Record<LeadTab, number> = {
        active: allLeads.filter(
            (l) => l.resolvedStatus === 'new' || l.resolvedStatus === 'contacted'
        ).length,
        new: allLeads.filter((l) => l.resolvedStatus === 'new').length,
        contacted: allLeads.filter((l) => l.resolvedStatus === 'contacted').length,
        converted: allLeads.filter((l) => l.resolvedStatus === 'converted').length,
        discarded: allLeads.filter((l) => l.resolvedStatus === 'discarded').length,
        all: allLeads.length,
    };

    const filteredLeads = allLeads.filter((l) => {
        if (activeTab === 'all') return true;
        if (activeTab === 'active') {
            return l.resolvedStatus === 'new' || l.resolvedStatus === 'contacted';
        }
        return l.resolvedStatus === activeTab;
    });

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

                    <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                            href="/admin/clients"
                            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors inline-flex items-center justify-center"
                        >
                            Clientes
                        </Link>
                        <Link
                            href="/admin/leads/new"
                            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition-colors inline-flex items-center justify-center gap-2 shrink-0"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Nuevo lead</span>
                        </Link>
                    </div>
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

                {/* Status Filter Tabs */}
                <nav
                    aria-label="Filtrar leads por estado"
                    className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm"
                >
                    {TABS.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <Link
                                key={tab.id}
                                href={tab.id === 'active' ? '/admin/leads' : `/admin/leads?tab=${tab.id}`}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                                    isActive
                                        ? 'bg-indigo-600 text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                        isActive
                                            ? 'bg-white/20 text-white'
                                            : 'bg-slate-100 text-slate-700'
                                    }`}
                                >
                                    {counts[tab.id]}
                                </span>
                            </Link>
                        );
                    })}
                </nav>

                {error ? (
                    <div className="p-6 bg-white rounded-2xl border border-red-200 text-red-700 text-sm">
                        Error cargando leads: {error.message}
                    </div>
                ) : filteredLeads.length === 0 ? (
                    <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
                        <p className="text-slate-600 font-medium">
                            No hay leads en esta vista.
                        </p>
                        {activeTab !== 'all' && counts.all > 0 && (
                            <Link
                                href="/admin/leads?tab=all"
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
                            >
                                Ver todos ({counts.all})
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="divide-y divide-slate-100">
                            {filteredLeads.map((lead) => {
                                const isHighlighted = highlightId === lead.id;
                                const channelLabel =
                                    LEAD_CHANNEL_LABELS[lead.systemin || 'other'] ||
                                    lead.systemin ||
                                    'Otro';
                                const statusLabel = LEAD_STATUS_LABELS[lead.resolvedStatus];
                                const statusClass = LEAD_STATUS_BADGE_CLASSES[lead.resolvedStatus];
                                const discardLabel =
                                    lead.resolvedStatus === 'discarded' && lead.discard_reason
                                        ? DISCARD_REASON_LABELS[lead.discard_reason as DiscardReason] ||
                                          lead.discard_reason
                                        : null;
                                const incidentLabel = lead.incident_type
                                    ? INCIDENT_TYPE_LABELS[lead.incident_type] || lead.incident_type
                                    : null;

                                return (
                                    <div
                                        key={lead.id}
                                        className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                            isHighlighted ? 'bg-amber-50/80' : 'hover:bg-slate-50/70'
                                        }`}
                                    >
                                        <div className="space-y-1.5 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/admin/leads/${lead.id}`}
                                                    className="font-bold text-slate-900 hover:text-indigo-600 text-sm sm:text-base truncate transition-colors"
                                                >
                                                    {lead.name || 'Sin nombre'}
                                                </Link>
                                                <span
                                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${statusClass}`}
                                                >
                                                    {statusLabel}
                                                </span>
                                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                                    {channelLabel}
                                                </span>
                                                {discardLabel && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                                        <Ban className="w-3 h-3 text-slate-500" />
                                                        {discardLabel}
                                                    </span>
                                                )}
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
                                                {incidentLabel && (
                                                    <span className="font-medium text-slate-700">
                                                        {incidentLabel}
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

                                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                            <span className="text-xs text-slate-400">
                                                {new Date(lead.created_at).toLocaleString('es-ES', {
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                            {lead.resolvedStatus === 'converted' &&
                                                lead.converted_case_id && (
                                                    <Link
                                                        href={`/admin/cases/${lead.converted_case_id}`}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 transition-colors"
                                                    >
                                                        <FolderOpen className="w-3.5 h-3.5" />
                                                        <span>Ver caso</span>
                                                    </Link>
                                                )}
                                            <Link
                                                href={`/admin/leads/${lead.id}`}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                                <span>Abrir</span>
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

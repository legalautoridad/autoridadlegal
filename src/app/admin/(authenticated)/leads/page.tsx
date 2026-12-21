import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
    AlertTriangle,
    ArrowLeft,
    Ban,
    CheckCircle2,
    FolderOpen,
    Gavel,
    Mail,
    Pencil,
    Phone,
    Plus,
    ShieldAlert,
    User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import {
    DISCARD_REASON_LABELS,
    INCIDENT_TYPE_LABELS,
    LEAD_CHANNEL_LABELS,
    LEAD_STATUS_BADGE_CLASSES,
    LEAD_STATUS_LABELS,
    type DiscardReason,
    type LeadStatus,
} from '@/lib/crm/constants';
import { LeadLawyerFilter } from '@/components/admin/LeadLawyerFilter';
import { LeadQuickAssign } from '@/components/admin/LeadQuickAssign';
import type { ActiveLawyerOption } from '@/components/admin/LeadLifecycleActions';
import { formatEstimateEur } from '@/lib/crm/pricing-estimate-helpers';

export const dynamic = 'force-dynamic';

type LeadTab = 'active' | 'new' | 'contacted' | 'converted' | 'discarded' | 'all';

interface AdminLeadsPageProps {
    searchParams: Promise<{
        tab?: string;
        lawyer?: string;
        created?: string;
        updated?: string;
        highlight?: string;
    }>;
}

const TABS: { id: LeadTab; label: string }[] = [
    { id: 'active', label: 'Nuevos + Asignados' },
    { id: 'new', label: 'Nuevos' },
    { id: 'contacted', label: 'Asignados' },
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

    const actor = await getCrmActor();
    if (!actor) {
        redirect('/');
    }

    const params = await searchParams;
    const rawTab = params?.tab as LeadTab | undefined;
    const activeTab: LeadTab = TABS.some((t) => t.id === rawTab)
        ? (rawTab as LeadTab)
        : 'active';
    const rawLawyerFilter = (params?.lawyer || '').trim();
    const lawyerFilter =
        rawLawyerFilter === 'unassigned' ||
        rawLawyerFilter === 'mine' ||
        (actor.isAdmin && /^[0-9a-f-]{36}$/i.test(rawLawyerFilter))
            ? rawLawyerFilter
            : '';

    const justCreated = params?.created === '1';
    const justUpdated = params?.updated === '1';
    const highlightId = params?.highlight || null;

    const [{ data: leads, error }, { data: lawyersRows }, { data: usersRows }] =
        await Promise.all([
            supabase
                .from('leads')
                .select(
                    'id, name, phone, email, systemin, incident_type, judicial_district, jail, is_taken, claimed_by, claimed_at, status, discard_reason, converted_case_id, price_estimate_net, price_estimate_total, price_estimate_stale, created_at'
                )
                .order('created_at', { ascending: false })
                .limit(300),
            supabase
                .from('lawyer_members')
                .select('id, full_name, email')
                .eq('is_active', true)
                .order('full_name', { ascending: true }),
            actor.isAdmin
                ? supabase.from('users').select('id, email')
                : Promise.resolve({ data: null }),
        ]);

    const activeLawyers = (lawyersRows || []) as ActiveLawyerOption[];
    const lawyerNameById: Record<string, string> = {};
    for (const l of activeLawyers) {
        lawyerNameById[l.id] = l.full_name || l.email;
    }
    for (const u of usersRows || []) {
        if (!lawyerNameById[u.id] && u.email) {
            lawyerNameById[u.id] = u.email;
        }
    }
    if (user.id && !lawyerNameById[user.id] && user.email) {
        lawyerNameById[user.id] = user.email;
    }

    const allLeads = (leads || []).map((l) => {
        const resolvedStatus: LeadStatus =
            (l.status as LeadStatus) || (l.is_taken ? 'contacted' : 'new');
        return { ...l, resolvedStatus };
    });

    const lawyerFilteredLeads = allLeads.filter((l) => {
        if (lawyerFilter === 'unassigned') return !l.claimed_by;
        if (lawyerFilter === 'mine') return l.claimed_by === user.id;
        if (lawyerFilter) return l.claimed_by === lawyerFilter;
        return true;
    });

    const counts: Record<LeadTab, number> = {
        active: lawyerFilteredLeads.filter(
            (l) => l.resolvedStatus === 'new' || l.resolvedStatus === 'contacted'
        ).length,
        new: lawyerFilteredLeads.filter((l) => l.resolvedStatus === 'new').length,
        contacted: lawyerFilteredLeads.filter(
            (l) => l.resolvedStatus === 'contacted'
        ).length,
        converted: lawyerFilteredLeads.filter(
            (l) => l.resolvedStatus === 'converted'
        ).length,
        discarded: lawyerFilteredLeads.filter(
            (l) => l.resolvedStatus === 'discarded'
        ).length,
        all: lawyerFilteredLeads.length,
    };

    const filteredLeads = lawyerFilteredLeads.filter((l) => {
        if (activeTab === 'all') return true;
        if (activeTab === 'active') {
            return l.resolvedStatus === 'new' || l.resolvedStatus === 'contacted';
        }
        return l.resolvedStatus === activeTab;
    });

    const buildTabHref = (tabId: LeadTab) => {
        const sp = new URLSearchParams();
        if (tabId !== 'active') sp.set('tab', tabId);
        if (lawyerFilter) sp.set('lawyer', lawyerFilter);
        const qs = sp.toString();
        return qs ? `/admin/leads?${qs}` : '/admin/leads';
    };

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-6">
                <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                        <Link
                            href="/admin"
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
                        {actor.isAdmin && (
                            <Link
                                href="/admin/leads/new"
                                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition-colors inline-flex items-center justify-center gap-2 shrink-0"
                            >
                                <Plus className="w-4 h-4" />
                                <span>Nuevo lead</span>
                            </Link>
                        )}
                    </div>
                </header>

                {(justCreated || justUpdated) && (
                    <div
                        role="status"
                        className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold flex items-center gap-2.5"
                    >
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>
                            {justCreated ? 'Lead creado correctamente.' : 'Lead actualizado correctamente.'}
                        </span>
                    </div>
                )}

                {/* Status Filter Tabs & Lawyer Filter */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm">
                    <nav
                        aria-label="Filtrar leads por estado"
                        className="flex flex-wrap gap-1.5"
                    >
                        {TABS.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <Link
                                    key={tab.id}
                                    href={buildTabHref(tab.id)}
                                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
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

                    <div className="px-1 lg:px-2 shrink-0">
                        <LeadLawyerFilter
                            value={lawyerFilter}
                            isAdmin={actor.isAdmin}
                            activeLawyers={activeLawyers}
                        />
                    </div>
                </div>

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
                                href={buildTabHref('all')}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
                            >
                                Ver todos ({counts.all})
                            </Link>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        <th className="py-3.5 px-4">Lead</th>
                                        <th className="py-3.5 px-4">Asunto / Partido</th>
                                        <th className="py-3.5 px-4">Precio orient.</th>
                                        <th className="py-3.5 px-4">Canal / Fecha</th>
                                        <th className="py-3.5 px-4">Abogado</th>
                                        <th className="py-3.5 px-4">Estado</th>
                                        <th className="py-3.5 px-4 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-sm">
                                    {filteredLeads.map((lead) => {
                                        const isHighlighted = highlightId === lead.id;
                                        const channelLabel =
                                            LEAD_CHANNEL_LABELS[lead.systemin || 'other'] ||
                                            lead.systemin ||
                                            'Otro';
                                        const statusLabel =
                                            LEAD_STATUS_LABELS[lead.resolvedStatus];
                                        const statusClass =
                                            LEAD_STATUS_BADGE_CLASSES[lead.resolvedStatus];
                                        const discardLabel =
                                            lead.resolvedStatus === 'discarded' &&
                                            lead.discard_reason
                                                ? DISCARD_REASON_LABELS[
                                                      lead.discard_reason as DiscardReason
                                                  ] || lead.discard_reason
                                                : null;
                                        const incidentLabel = lead.incident_type
                                            ? INCIDENT_TYPE_LABELS[lead.incident_type] ||
                                              lead.incident_type
                                            : null;
                                        const lawyerLabel = lead.claimed_by
                                            ? lawyerNameById[lead.claimed_by] || 'Asignado'
                                            : '—';
                                        const showQuickAssign =
                                            lead.resolvedStatus === 'new' &&
                                            !lead.claimed_by;

                                        return (
                                            <tr
                                                key={lead.id}
                                                className={
                                                    isHighlighted
                                                        ? 'bg-amber-50/80'
                                                        : 'hover:bg-slate-50/70'
                                                }
                                            >
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <Link
                                                            href={`/admin/leads/${lead.id}`}
                                                            className="font-bold text-slate-900 hover:text-indigo-600 transition-colors"
                                                        >
                                                            {lead.name || 'Sin nombre'}
                                                        </Link>
                                                        {lead.jail && (
                                                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                                                                <ShieldAlert className="w-3 h-3" />
                                                                24h
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                                                        {lead.phone && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <Phone className="w-3 h-3 text-slate-400" />
                                                                {lead.phone}
                                                            </span>
                                                        )}
                                                        {lead.email && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <Mail className="w-3 h-3 text-slate-400" />
                                                                {lead.email}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 text-xs">
                                                    <p className="font-medium text-slate-800">
                                                        {incidentLabel || '—'}
                                                    </p>
                                                    {lead.judicial_district && (
                                                        <p className="text-slate-500 inline-flex items-center gap-1 mt-0.5">
                                                            <Gavel className="w-3 h-3 text-slate-400" />
                                                            {lead.judicial_district}
                                                        </p>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                                                    {lead.price_estimate_net !== null &&
                                                    lead.price_estimate_net !== undefined ? (
                                                        <div>
                                                            <p className="text-sm font-bold text-slate-900 inline-flex items-center gap-1">
                                                                <span>
                                                                    {formatEstimateEur(
                                                                        Number(lead.price_estimate_net)
                                                                    )}{' '}
                                                                    <span className="text-[11px] font-semibold text-slate-500">
                                                                        + IVA
                                                                    </span>
                                                                </span>
                                                                {lead.price_estimate_stale && (
                                                                    <span
                                                                        title="Precio desactualizado"
                                                                        className="text-amber-600"
                                                                        aria-label="Precio desactualizado"
                                                                    >
                                                                        <AlertTriangle className="w-3.5 h-3.5" />
                                                                    </span>
                                                                )}
                                                            </p>
                                                            <p className="text-[11px] text-slate-500">
                                                                Con IVA:{' '}
                                                                {formatEstimateEur(
                                                                    Number(lead.price_estimate_total)
                                                                )}
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400">—</span>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-4 text-xs">
                                                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 inline-block">
                                                        {channelLabel}
                                                    </span>
                                                    <p className="text-slate-400 mt-1 whitespace-nowrap">
                                                        {new Date(
                                                            lead.created_at
                                                        ).toLocaleString('es-ES', {
                                                            day: '2-digit',
                                                            month: '2-digit',
                                                            year: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        })}
                                                    </p>
                                                </td>

                                                <td className="py-3.5 px-4 text-xs text-slate-700">
                                                    {showQuickAssign ? (
                                                        <LeadQuickAssign
                                                            leadId={lead.id}
                                                            isAdmin={actor.isAdmin}
                                                            currentUserId={user.id}
                                                            activeLawyers={activeLawyers}
                                                        />
                                                    ) : (
                                                        <span className="font-medium">
                                                            {lawyerLabel}
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="flex flex-col items-start gap-1">
                                                        <span
                                                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${statusClass}`}
                                                        >
                                                            {statusLabel}
                                                        </span>
                                                        {discardLabel && (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                                                                <Ban className="w-3 h-3" />
                                                                {discardLabel}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 text-right">
                                                    <div className="inline-flex items-center gap-2">
                                                        {lead.resolvedStatus ===
                                                            'converted' &&
                                                            lead.converted_case_id && (
                                                                <Link
                                                                    href={`/admin/cases/${lead.converted_case_id}`}
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 transition-colors"
                                                                >
                                                                    <FolderOpen className="w-3.5 h-3.5" />
                                                                    <span>Caso</span>
                                                                </Link>
                                                            )}
                                                        <Link
                                                            href={`/admin/leads/${lead.id}`}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                            <span>Abrir</span>
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Cards */}
                        <div className="md:hidden bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
                            {filteredLeads.map((lead) => {
                                const isHighlighted = highlightId === lead.id;
                                const channelLabel =
                                    LEAD_CHANNEL_LABELS[lead.systemin || 'other'] ||
                                    lead.systemin ||
                                    'Otro';
                                const statusLabel =
                                    LEAD_STATUS_LABELS[lead.resolvedStatus];
                                const statusClass =
                                    LEAD_STATUS_BADGE_CLASSES[lead.resolvedStatus];
                                const discardLabel =
                                    lead.resolvedStatus === 'discarded' &&
                                    lead.discard_reason
                                        ? DISCARD_REASON_LABELS[
                                              lead.discard_reason as DiscardReason
                                          ] || lead.discard_reason
                                        : null;
                                const incidentLabel = lead.incident_type
                                    ? INCIDENT_TYPE_LABELS[lead.incident_type] ||
                                      lead.incident_type
                                    : null;
                                const lawyerLabel = lead.claimed_by
                                    ? lawyerNameById[lead.claimed_by] || 'Asignado'
                                    : '—';
                                const showQuickAssign =
                                    lead.resolvedStatus === 'new' && !lead.claimed_by;

                                return (
                                    <div
                                        key={lead.id}
                                        className={`p-4 space-y-2.5 ${
                                            isHighlighted ? 'bg-amber-50/80' : ''
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <Link
                                                href={`/admin/leads/${lead.id}`}
                                                className="font-bold text-slate-900 hover:text-indigo-600 text-sm truncate"
                                            >
                                                {lead.name || 'Sin nombre'}
                                            </Link>
                                            <span
                                                className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${statusClass}`}
                                            >
                                                {statusLabel}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                                {channelLabel}
                                            </span>
                                            {incidentLabel && (
                                                <span className="font-medium text-slate-700">
                                                    {incidentLabel}
                                                </span>
                                            )}
                                            {lead.judicial_district && (
                                                <span>· {lead.judicial_district}</span>
                                            )}
                                            {discardLabel && (
                                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                                    <Ban className="w-3 h-3" />
                                                    {discardLabel}
                                                </span>
                                            )}
                                        </div>

                                        {lead.price_estimate_net !== null &&
                                            lead.price_estimate_net !== undefined && (
                                                <div className="flex items-center gap-2 text-xs">
                                                    <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-1">
                                                        {formatEstimateEur(
                                                            Number(lead.price_estimate_net)
                                                        )}{' '}
                                                        <span className="text-[11px] font-semibold text-slate-500">
                                                            + IVA
                                                        </span>
                                                        {lead.price_estimate_stale && (
                                                            <AlertTriangle
                                                                className="w-3.5 h-3.5 text-amber-600"
                                                                aria-label="Precio desactualizado"
                                                            />
                                                        )}
                                                    </span>
                                                    <span className="text-[11px] text-slate-500">
                                                        (con IVA:{' '}
                                                        {formatEstimateEur(
                                                            Number(lead.price_estimate_total)
                                                        )}
                                                        )
                                                    </span>
                                                </div>
                                            )}

                                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                                            <span className="inline-flex items-center gap-1 text-slate-600">
                                                <User className="w-3.5 h-3.5 text-slate-400" />
                                                <span>Abogado: {lawyerLabel}</span>
                                            </span>

                                            <div className="flex items-center gap-2">
                                                {showQuickAssign && (
                                                    <LeadQuickAssign
                                                        leadId={lead.id}
                                                        isAdmin={actor.isAdmin}
                                                        currentUserId={user.id}
                                                        activeLawyers={activeLawyers}
                                                    />
                                                )}
                                                <Link
                                                    href={`/admin/leads/${lead.id}`}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                    <span>Abrir</span>
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

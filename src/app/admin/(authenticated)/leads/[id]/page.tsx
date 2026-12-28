import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, MessageSquare, ChevronDown } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import {
    ManualLeadForm,
    type CourtOption,
    type EditableLeadData,
} from '@/components/admin/ManualLeadForm';
import {
    LeadLifecycleActions,
    type ActiveLawyerOption,
} from '@/components/admin/LeadLifecycleActions';
import { getActiveSupplementsCatalog } from '@/lib/crm/pricing-supplements';
import type { LeadPriceEstimate } from '@/types/database.types';
import {
    LEAD_CHANNEL_LABELS,
    type DiscardReason,
    type LeadStatus,
} from '@/lib/constants/leads';
import type { ConversationItem } from '@/lib/whatsapp/triage-machine';

export const dynamic = 'force-dynamic';

interface EditLeadPageProps {
    params: Promise<{ id: string }>;
}

export default async function EditLeadPage({ params }: EditLeadPageProps) {
    const { id } = await params;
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

    const [
        { data: lead, error: leadError },
        { data: courtsRows },
        { data: lawyersRows },
        { data: usersRows },
        supplementsCatalog,
    ] = await Promise.all([
        supabase
            .from('leads')
            .select(
                'id, name, phone, email, systemin, city, incident_type, incident_date_time, judicial_district, rate, has_citation, citation_date_time, jail, priors, priors_details, work_status, needs_license_for_work, dependents, income_data, concerns, internal_notes, contact_date_time, is_taken, claimed_by, claimed_at, calculated_price, price_estimate, price_estimate_net, price_estimate_vat, price_estimate_total, price_estimate_add, price_estimate_remove, price_estimate_at, price_estimate_stale, created_at, conversation, status, converted_at, converted_case_id, discard_reason, discard_notes, discarded_at, discarded_by'
            )
            .eq('id', id)
            .single(),
        supabase
            .from('courts')
            .select('judicial_district, name')
            .order('judicial_district', { ascending: true }),
        supabase
            .from('lawyer_members')
            .select('id, full_name, email')
            .eq('is_active', true)
            .order('full_name', { ascending: true }),
        actor.isAdmin
            ? supabase.from('users').select('id, email')
            : Promise.resolve({ data: null }),
        getActiveSupplementsCatalog(),
    ]);

    if (leadError || !lead) {
        notFound();
    }

    const assigneeNameById: Record<string, string> = {};
    for (const l of lawyersRows || []) {
        assigneeNameById[l.id] = l.full_name || l.email;
    }
    for (const u of usersRows || []) {
        if (!assigneeNameById[u.id] && u.email) {
            assigneeNameById[u.id] = u.email;
        }
    }
    if (user.id && !assigneeNameById[user.id] && user.email) {
        assigneeNameById[user.id] = user.email;
    }

    let claimedByLabel: string | null = null;
    if (lead.claimed_by) {
        claimedByLabel = assigneeNameById[lead.claimed_by] || null;
        if (!claimedByLabel) {
            const { data: claimedLawyer } = await supabase
                .from('lawyer_members')
                .select('full_name, email')
                .eq('id', lead.claimed_by)
                .maybeSingle();
            claimedByLabel =
                claimedLawyer?.full_name ||
                claimedLawyer?.email ||
                'Abogado asignado';
        }
    }

    let convertedClientId: string | null = null;
    if (lead.converted_case_id) {
        const { data: convertedCase } = await supabase
            .from('cases')
            .select('client_id')
            .eq('id', lead.converted_case_id)
            .maybeSingle();
        convertedClientId = convertedCase?.client_id || null;
    }

    let discardedByLabel: string | null = null;
    if (lead.discarded_by) {
        const [{ data: discLawyer }, { data: discAdmin }] = await Promise.all([
            supabase
                .from('lawyer_members')
                .select('full_name, email')
                .eq('id', lead.discarded_by)
                .maybeSingle(),
            supabase
                .from('users')
                .select('email')
                .eq('id', lead.discarded_by)
                .maybeSingle(),
        ]);
        discardedByLabel =
            discLawyer?.full_name ||
            discLawyer?.email ||
            discAdmin?.email ||
            lead.discarded_by;
    }

    const resolvedStatus: LeadStatus =
        (lead.status as LeadStatus) || (lead.is_taken ? 'contacted' : 'new');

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

    const conversation: ConversationItem[] = Array.isArray(lead.conversation)
        ? (lead.conversation as ConversationItem[])
        : [];
    const channelLabel =
        LEAD_CHANNEL_LABELS[lead.systemin || 'other'] || lead.systemin || 'Otro';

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
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                            {lead.name || 'Editar lead'}
                        </h1>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700">
                            {channelLabel}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500">
                        Creado el{' '}
                        {new Date(lead.created_at).toLocaleString('es-ES', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                    </p>
                </header>

                <LeadLifecycleActions
                    leadId={lead.id}
                    status={resolvedStatus}
                    isAdmin={actor.isAdmin}
                    currentUserId={user.id}
                    claimedBy={lead.claimed_by || null}
                    claimedAt={lead.claimed_at || null}
                    claimedByLabel={claimedByLabel}
                    convertedCaseId={lead.converted_case_id || null}
                    convertedClientId={convertedClientId}
                    convertedAt={lead.converted_at || null}
                    discardReason={(lead.discard_reason as DiscardReason) || null}
                    discardNotes={lead.discard_notes || null}
                    discardedAt={lead.discarded_at || null}
                    discardedByLabel={discardedByLabel}
                    activeLawyers={(lawyersRows || []) as ActiveLawyerOption[]}
                />

                {conversation.length > 0 && (
                    <details className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                        <summary className="flex items-center justify-between cursor-pointer list-none select-none">
                            <div className="flex items-center gap-2">
                                <MessageSquare className="w-4 h-4 text-emerald-600" />
                                <span className="text-sm font-bold text-slate-900">
                                    Conversación WhatsApp ({conversation.length} mensajes)
                                </span>
                            </div>
                            <ChevronDown className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5 max-h-80 overflow-y-auto">
                            {conversation.map((msg, idx) => (
                                <div
                                    key={msg.message_id || idx}
                                    className={`p-3 rounded-xl text-xs sm:text-sm ${
                                        msg.direction === 'in'
                                            ? 'bg-slate-100 text-slate-900 mr-6'
                                            : 'bg-emerald-50 text-emerald-950 ml-6'
                                    }`}
                                >
                                    <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500 block mb-0.5">
                                        {msg.direction === 'in' ? 'Cliente' : 'Bot'}
                                    </span>
                                    <p className="whitespace-pre-wrap">{msg.text}</p>
                                </div>
                            ))}
                        </div>
                    </details>
                )}

                <ManualLeadForm
                    mode="edit"
                    initialLead={lead as EditableLeadData}
                    courts={courts}
                    supplementsCatalog={supplementsCatalog}
                    priceEstimateReadOnly={
                        resolvedStatus === 'converted' || resolvedStatus === 'discarded'
                    }
                    initialPriceEstimate={
                        (lead.price_estimate as LeadPriceEstimate | null) || null
                    }
                    initialPriceEstimateStale={Boolean(lead.price_estimate_stale)}
                    initialPriceEstimateAdd={
                        Array.isArray(lead.price_estimate_add)
                            ? lead.price_estimate_add
                            : []
                    }
                    initialPriceEstimateRemove={
                        Array.isArray(lead.price_estimate_remove)
                            ? lead.price_estimate_remove
                            : []
                    }
                />
            </div>
        </div>
    );
}

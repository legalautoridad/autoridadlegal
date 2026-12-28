import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import {
    ArrowLeft,
    CheckCircle2,
    Mail,
    MapPin,
    Phone,
    ShieldAlert,
    User,
    UserCheck,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import {
    INCIDENT_TYPE_LABELS,
    LEAD_CHANNEL_LABELS,
} from '@/lib/constants/leads';
import { getCaseStatusMeta } from '@/lib/crm/case-constants';
import { CaseActionBar } from '@/components/admin/CaseActionBar';
import { CaseEditForm } from '@/components/admin/CaseEditForm';
import { CaseEventsTimeline } from '@/components/admin/CaseEventsTimeline';
import type { CourtOption } from '@/components/admin/ManualLeadForm';
import type { ActiveLawyerOption } from '@/components/admin/LeadLifecycleActions';
import type { CaseEventRow, CaseRow } from '@/types/database.types';

export const dynamic = 'force-dynamic';

interface CaseDetailPageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ createdFor?: string; opened?: string }>;
}

export default async function AdminCaseDetailPage({
    params,
    searchParams,
}: CaseDetailPageProps) {
    const { id } = await params;
    const query = await searchParams;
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

    const { data: caseRowData, error: caseError } = await supabase
        .from('cases')
        .select('*')
        .eq('id', id)
        .single();

    if (caseError || !caseRowData) {
        notFound();
    }

    const caseRow = caseRowData as CaseRow;

    const [
        clientRes,
        leadRes,
        eventsRes,
        lawyersRes,
        usersRes,
        courtsRes,
    ] = await Promise.all([
        caseRow.client_id
            ? supabase
                  .from('clients')
                  .select('id, full_name, phone, email, nif, city')
                  .eq('id', caseRow.client_id)
                  .maybeSingle()
            : Promise.resolve({ data: null }),
        caseRow.lead_id
            ? supabase
                  .from('leads')
                  .select('id, created_at, systemin')
                  .eq('id', caseRow.lead_id)
                  .maybeSingle()
            : Promise.resolve({ data: null }),
        supabase
            .from('case_events')
            .select('*')
            .eq('case_id', id)
            .order('created_at', { ascending: false }),
        supabase
            .from('lawyer_members')
            .select('id, full_name, email, is_active')
            .order('full_name', { ascending: true }),
        actor.isAdmin
            ? supabase.from('users').select('id, email, role')
            : Promise.resolve({ data: null }),
        supabase
            .from('courts')
            .select('judicial_district, name')
            .order('judicial_district', { ascending: true }),
    ]);

    const client = clientRes.data;
    const originLead = leadRes.data;
    const events = (eventsRes.data || []) as CaseEventRow[];

    const actorNameById: Record<string, string> = {};
    const activeLawyers: ActiveLawyerOption[] = [];
    const seenLawyers = new Set<string>();

    for (const l of lawyersRes.data || []) {
        const displayName = (l.full_name || l.email || '').trim();
        if (displayName) {
            actorNameById[l.id] = displayName;
        }
        if (l.is_active && !seenLawyers.has(l.id)) {
            seenLawyers.add(l.id);
            activeLawyers.push({
                id: l.id,
                full_name: l.full_name,
                email: l.email,
            });
        }
    }

    for (const u of usersRes.data || []) {
        if (!actorNameById[u.id]) {
            actorNameById[u.id] = u.email || 'Administrador';
        }
        if (!seenLawyers.has(u.id)) {
            seenLawyers.add(u.id);
            activeLawyers.push({
                id: u.id,
                full_name: u.email ? `${u.email} (Admin)` : 'Administrador',
                email: u.email || '',
            });
        }
    }

    if (actor.userId === user.id && !actorNameById[user.id] && user.email) {
        actorNameById[user.id] = user.email;
    }

    const seenCourts = new Set<string>();
    const courts: CourtOption[] = [];
    for (const row of courtsRes.data || []) {
        const value = (row.judicial_district || row.name || '').trim();
        if (!value || seenCourts.has(value)) continue;
        seenCourts.add(value);
        courts.push({
            value,
            label: row.judicial_district
                ? `${row.judicial_district} (${row.name})`
                : row.name,
        });
    }

    const incidentLabel = caseRow.incident_type
        ? INCIDENT_TYPE_LABELS[caseRow.incident_type] || caseRow.incident_type
        : 'Sin especificar';
    const statusMeta = getCaseStatusMeta(caseRow.status);
    const assignedLawyerLabel = caseRow.assigned_lawyer_id
        ? actorNameById[caseRow.assigned_lawyer_id] || 'Abogado asignado'
        : 'Sin asignar';

    const toastText = query?.createdFor
        ? `Caso creado para ${query.createdFor}`
        : query?.opened === '1'
          ? 'Caso abierto desde el lead'
          : null;

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Header */}
                <header className="space-y-3">
                    <div className="flex flex-wrap items-center gap-4">
                        <Link
                            href="/admin/cases"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Volver a casos</span>
                        </Link>
                        {client && (
                            <Link
                                href={`/admin/clients/${client.id}`}
                                className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors"
                            >
                                Ir a ficha de {client.full_name}
                            </Link>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                            Caso: {incidentLabel}
                        </h1>
                        <span
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg ${statusMeta.badgeClass}`}
                        >
                            <span
                                className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`}
                            />
                            {statusMeta.label}
                        </span>
                        {caseRow.jail && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-red-600 text-white">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                Urgente: guardia 24h
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                            <UserCheck className="w-4 h-4 text-slate-400" />
                            Abogado:{' '}
                            <strong className="font-semibold text-slate-900">
                                {assignedLawyerLabel}
                            </strong>
                        </span>

                        <span>
                            {caseRow.lead_id ? (
                                <>
                                    Origen:{' '}
                                    <Link
                                        href={`/admin/leads/${caseRow.lead_id}`}
                                        className="font-semibold text-indigo-600 hover:underline"
                                    >
                                        Lead del{' '}
                                        {originLead?.created_at
                                            ? new Date(
                                                  originLead.created_at
                                              ).toLocaleDateString('es-ES', {
                                                  day: '2-digit',
                                                  month: '2-digit',
                                                  year: 'numeric',
                                              })
                                            : new Date(
                                                  caseRow.created_at
                                              ).toLocaleDateString('es-ES')}
                                        {' vía '}
                                        {LEAD_CHANNEL_LABELS[
                                            originLead?.systemin ||
                                                caseRow.systemin ||
                                                'other'
                                        ] ||
                                            originLead?.systemin ||
                                            caseRow.systemin ||
                                            'Otro'}
                                    </Link>
                                </>
                            ) : (
                                'Abierto desde la ficha del cliente'
                            )}
                        </span>
                    </div>
                </header>

                {toastText && (
                    <div
                        role="status"
                        className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold flex items-center gap-2.5"
                    >
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>{toastText}</span>
                    </div>
                )}

                {/* Primary Relationship: Client Card */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-indigo-600" />
                            <h2 className="text-base font-bold text-slate-900">
                                Cliente
                            </h2>
                        </div>
                        {client && (
                            <Link
                                href={`/admin/clients/${client.id}`}
                                className="text-xs sm:text-sm font-bold text-indigo-600 hover:underline"
                            >
                                Ver ficha del cliente →
                            </Link>
                        )}
                    </div>

                    {client ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    Nombre
                                </p>
                                <Link
                                    href={`/admin/clients/${client.id}`}
                                    className="font-bold text-slate-900 hover:text-indigo-600 transition-colors"
                                >
                                    {client.full_name}
                                </Link>
                                {client.nif && (
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        NIF: {client.nif}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-start gap-2">
                                <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Teléfono
                                    </p>
                                    <p className="font-medium text-slate-900">
                                        {client.phone || '—'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Email
                                    </p>
                                    <p className="font-medium text-slate-900 break-all">
                                        {client.email || '—'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Ciudad
                                    </p>
                                    <p className="font-medium text-slate-900">
                                        {client.city || '—'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-slate-500">
                            Cliente no encontrado (ID: {caseRow.client_id}).
                        </p>
                    )}
                </section>

                {/* Action Bar */}
                <CaseActionBar
                    caseId={caseRow.id}
                    status={caseRow.status}
                    isAdmin={actor.isAdmin}
                    assignedLawyerId={caseRow.assigned_lawyer_id}
                    activeLawyers={activeLawyers}
                    closeOutcome={caseRow.close_outcome}
                    closeReason={caseRow.close_reason}
                    closedAt={caseRow.closed_at}
                    closedByLabel={
                        caseRow.closed_by
                            ? actorNameById[caseRow.closed_by] || null
                            : null
                    }
                    cancelReason={caseRow.cancel_reason}
                    cancelNotes={caseRow.cancel_notes}
                    cancelledAt={caseRow.cancelled_at}
                    cancelledByLabel={
                        caseRow.cancelled_by
                            ? actorNameById[caseRow.cancelled_by] || null
                            : null
                    }
                />

                {/* Editable Case Form */}
                <CaseEditForm
                    key={`${caseRow.id}-${caseRow.updated_at || ''}-${caseRow.status}`}
                    caseRow={caseRow}
                    courts={courts}
                />

                {/* History Timeline */}
                <CaseEventsTimeline
                    events={events}
                    actorNameById={actorNameById}
                />
            </div>
        </div>
    );
}

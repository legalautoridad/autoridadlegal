import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import {
    ArrowLeft,
    Calendar,
    CheckCircle2,
    FileText,
    Gavel,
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
    CASE_STATUS_LABELS,
    INCIDENT_TYPE_LABELS,
    LEAD_CHANNEL_LABELS,
} from '@/lib/constants/leads';

export const dynamic = 'force-dynamic';

interface CaseDetailPageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ createdFor?: string; opened?: string }>;
}

function formatMadridDateTime(value: string | null | undefined): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString('es-ES', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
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

    const { data: caseRow, error: caseError } = await supabase
        .from('cases')
        .select('*')
        .eq('id', id)
        .single();

    if (caseError || !caseRow) {
        notFound();
    }

    const [clientRes, leadRes, lawyerRes] = await Promise.all([
        caseRow.client_id
            ? supabase
                  .from('clients')
                  .select('id, full_name, phone, email, city')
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
        caseRow.assigned_lawyer_id
            ? supabase
                  .from('lawyer_members')
                  .select('id, full_name, email')
                  .eq('id', caseRow.assigned_lawyer_id)
                  .maybeSingle()
            : Promise.resolve({ data: null }),
    ]);

    const client = clientRes.data;
    const originLead = leadRes.data;
    const assignedLawyer = lawyerRes.data;

    const incidentLabel = caseRow.incident_type
        ? INCIDENT_TYPE_LABELS[caseRow.incident_type] || caseRow.incident_type
        : 'Sin especificar';
    const statusLabel = CASE_STATUS_LABELS[caseRow.status] || caseRow.status || 'OPEN';
    const toastText = query?.createdFor
        ? `Caso creado para ${query.createdFor}`
        : query?.opened === '1'
          ? 'Caso abierto desde el lead'
          : null;

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto space-y-6">
                <header className="space-y-2">
                    <Link
                        href={
                            client
                                ? `/admin/clients/${client.id}`
                                : actor.isAdmin
                                  ? '/admin/clients'
                                  : '/lawyer/dashboard'
                        }
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>
                            {client ? `Volver a ${client.full_name}` : 'Volver al panel'}
                        </span>
                    </Link>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                            Caso: {incidentLabel}
                        </h1>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {statusLabel}
                        </span>
                        {caseRow.jail && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-red-600 text-white">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                Urgente: guardia 24h
                            </span>
                        )}
                    </div>

                    {/* Origin line */}
                    <p className="text-xs sm:text-sm text-slate-500">
                        {caseRow.lead_id ? (
                            <>
                                Origen:{' '}
                                <Link
                                    href={`/admin/leads/${caseRow.lead_id}`}
                                    className="font-semibold text-indigo-600 hover:underline"
                                >
                                    lead del{' '}
                                    {originLead?.created_at
                                        ? new Date(originLead.created_at).toLocaleDateString(
                                              'es-ES',
                                              {
                                                  day: '2-digit',
                                                  month: '2-digit',
                                                  year: 'numeric',
                                              }
                                          )
                                        : new Date(caseRow.created_at).toLocaleDateString('es-ES')}
                                    {' vía '}
                                    {LEAD_CHANNEL_LABELS[
                                        originLead?.systemin || caseRow.systemin || 'other'
                                    ] ||
                                        originLead?.systemin ||
                                        caseRow.systemin ||
                                        'Otro'}
                                </Link>
                            </>
                        ) : (
                            'Origen: abierto desde la ficha del cliente'
                        )}
                    </p>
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
                            <h2 className="text-base font-bold text-slate-900">Cliente</h2>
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
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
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
                                <div>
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

                {/* Case Details */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                        <FileText className="w-4 h-4 text-indigo-600" />
                        <h2 className="text-base font-bold text-slate-900">
                            Detalles del caso
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div className="flex items-start gap-2">
                            <UserCheck className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    Abogado asignado
                                </p>
                                <p className="font-medium text-slate-900">
                                    {assignedLawyer?.full_name ||
                                        assignedLawyer?.email ||
                                        (caseRow.assigned_lawyer_id ? 'Asignado' : 'Sin asignar')}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-2">
                            <Gavel className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    Partido judicial
                                </p>
                                <p className="font-medium text-slate-900">
                                    {caseRow.judicial_district || 'No especificado'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-2">
                            <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    Fecha y hora del hecho
                                </p>
                                <p className="font-medium text-slate-900">
                                    {formatMadridDateTime(caseRow.incident_date_time)}
                                </p>
                            </div>
                        </div>

                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Tasa / velocidad
                            </p>
                            <p className="font-medium text-slate-900">{caseRow.rate || '—'}</p>
                        </div>

                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Citación
                            </p>
                            <p className="font-medium text-slate-900">
                                {caseRow.has_citation
                                    ? `Sí (${formatMadridDateTime(caseRow.citation_date_time)})`
                                    : 'No'}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Antecedentes
                            </p>
                            <p className="font-medium text-slate-900">
                                {caseRow.priors
                                    ? caseRow.priors_details || 'Sí'
                                    : 'No'}
                            </p>
                        </div>
                    </div>

                    {caseRow.concerns && (
                        <div className="pt-3 border-t border-slate-100">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Qué le preocupa
                            </p>
                            <p className="text-sm text-slate-800 whitespace-pre-wrap">
                                {caseRow.concerns}
                            </p>
                        </div>
                    )}

                    {caseRow.notes && (
                        <div className="pt-3 border-t border-slate-100">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Notas
                            </p>
                            <p className="text-sm text-slate-800 whitespace-pre-wrap">
                                {caseRow.notes}
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

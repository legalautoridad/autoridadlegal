import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import {
    ArrowLeft,
    Briefcase,
    FolderOpen,
    Gavel,
    Mail,
    MapPin,
    Phone,
    ShieldAlert,
    User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import {
    CASE_STATUS_LABELS,
    INCIDENT_TYPE_LABELS,
} from '@/lib/constants/leads';
import { NewCaseForClientModal } from '@/components/admin/NewCaseForClientModal';
import type { CourtOption } from '@/components/admin/ManualLeadForm';
import type { ActiveLawyerOption } from '@/components/admin/LeadLifecycleActions';

export const dynamic = 'force-dynamic';

interface ClientDetailPageProps {
    params: Promise<{ id: string }>;
}

export default async function AdminClientDetailPage({ params }: ClientDetailPageProps) {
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
        { data: client, error: clientError },
        { data: summary },
        { data: casesRows },
        { data: lawyersRows },
        { data: courtsRows },
    ] = await Promise.all([
        supabase.from('clients').select('*').eq('id', id).single(),
        supabase
            .from('client_case_summary')
            .select('client_id, total_cases, open_cases, last_case_at')
            .eq('client_id', id)
            .maybeSingle(),
        supabase
            .from('cases')
            .select(
                'id, status, incident_type, judicial_district, created_at, assigned_lawyer_id, lead_id, jail'
            )
            .eq('client_id', id)
            .order('created_at', { ascending: false }),
        supabase
            .from('lawyer_members')
            .select('id, full_name, email')
            .eq('is_active', true)
            .order('full_name', { ascending: true }),
        supabase
            .from('courts')
            .select('judicial_district, name')
            .order('judicial_district', { ascending: true }),
    ]);

    if (clientError || !client) {
        notFound();
    }

    const clientCases = casesRows || [];
    const activeLawyers = (lawyersRows || []) as ActiveLawyerOption[];
    const lawyerById = new Map(
        activeLawyers.map((l) => [l.id, l.full_name || l.email])
    );

    const seenCourts = new Set<string>();
    const courts: CourtOption[] = [];
    for (const row of courtsRows || []) {
        const value = (row.judicial_district || row.name || '').trim();
        if (!value || seenCourts.has(value)) continue;
        seenCourts.add(value);
        courts.push({
            value,
            label: row.judicial_district ? `${row.judicial_district} (${row.name})` : row.name,
        });
    }

    const canOpenNewCase =
        actor.isAdmin ||
        (actor.isActiveLawyer &&
            clientCases.some((c) => c.assigned_lawyer_id === actor.userId));

    const totalCases = summary?.total_cases ?? clientCases.length;
    const openCases =
        summary?.open_cases ??
        clientCases.filter((c) => c.status === 'OPEN').length;

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto space-y-6">
                <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                        <Link
                            href={actor.isAdmin ? '/admin/clients' : '/lawyer/dashboard'}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>{actor.isAdmin ? 'Volver a clientes' : 'Volver al panel'}</span>
                        </Link>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                            {client.full_name || 'Cliente'}
                        </h1>
                        <p className="text-xs text-slate-500">
                            Cliente desde el{' '}
                            {new Date(client.created_at).toLocaleDateString('es-ES', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                            })}
                        </p>
                    </div>

                    {canOpenNewCase && (
                        <NewCaseForClientModal
                            clientId={client.id}
                            clientName={client.full_name || 'Cliente'}
                            courts={courts}
                            isAdmin={actor.isAdmin}
                            currentUserId={actor.userId}
                            activeLawyers={activeLawyers}
                        />
                    )}
                </header>

                {/* Contact & Summary Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                            <User className="w-4 h-4 text-indigo-600" />
                            <h2 className="text-base font-bold text-slate-900">
                                Datos de contacto
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                            <div className="flex items-start gap-2.5">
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

                            <div className="flex items-start gap-2.5">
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

                            <div className="flex items-start gap-2.5">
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

                            <div className="flex items-start gap-2.5">
                                <Briefcase className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Situación laboral
                                    </p>
                                    <p className="font-medium text-slate-900">
                                        {client.work_status || '—'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {client.source_lead_id && actor.isAdmin && (
                            <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                                Lead original:{' '}
                                <Link
                                    href={`/admin/leads/${client.source_lead_id}`}
                                    className="font-semibold text-indigo-600 hover:underline"
                                >
                                    Ver lead de origen
                                </Link>
                            </div>
                        )}
                    </section>

                    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col justify-between space-y-4">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                            <FolderOpen className="w-4 h-4 text-indigo-600" />
                            <h2 className="text-base font-bold text-slate-900">Resumen</h2>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                <p className="text-xs font-medium text-slate-500">Casos totales</p>
                                <p className="text-2xl font-bold text-slate-900 mt-1">
                                    {totalCases}
                                </p>
                            </div>
                            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                <p className="text-xs font-medium text-emerald-700">Abiertos</p>
                                <p className="text-2xl font-bold text-emerald-900 mt-1">
                                    {openCases}
                                </p>
                            </div>
                        </div>
                    </section>
                </div>

                {/* Cases List */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                        <h2 className="text-base font-bold text-slate-900">
                            Casos del cliente ({clientCases.length})
                        </h2>
                    </div>

                    {clientCases.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-500">
                            Este cliente todavía no tiene casos registrados.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {clientCases.map((c) => {
                                const incidentLabel = c.incident_type
                                    ? INCIDENT_TYPE_LABELS[c.incident_type] || c.incident_type
                                    : 'Sin especificar';
                                const statusLabel =
                                    CASE_STATUS_LABELS[c.status] || c.status || 'OPEN';
                                const lawyerName = c.assigned_lawyer_id
                                    ? lawyerById.get(c.assigned_lawyer_id) || 'Abogado asignado'
                                    : 'Sin asignar';

                                return (
                                    <div
                                        key={c.id}
                                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                                    >
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/admin/cases/${c.id}`}
                                                    className="font-bold text-slate-900 hover:text-indigo-600 text-sm sm:text-base transition-colors"
                                                >
                                                    {incidentLabel}
                                                </Link>
                                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                    {statusLabel}
                                                </span>
                                                {c.jail && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-red-100 text-red-700">
                                                        <ShieldAlert className="w-3 h-3" />
                                                        Guardia 24h
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                                {c.judicial_district && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Gavel className="w-3.5 h-3.5 text-slate-400" />
                                                        {c.judicial_district}
                                                    </span>
                                                )}
                                                <span>Abogado: {lawyerName}</span>
                                                <span>
                                                    {new Date(c.created_at).toLocaleDateString('es-ES', {
                                                        day: '2-digit',
                                                        month: '2-digit',
                                                        year: 'numeric',
                                                    })}
                                                </span>
                                            </div>
                                        </div>

                                        <Link
                                            href={`/admin/cases/${c.id}`}
                                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors shrink-0"
                                        >
                                            <FolderOpen className="w-3.5 h-3.5" />
                                            <span>Ver caso</span>
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

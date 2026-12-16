import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Mail, MapPin, Phone, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';

export const dynamic = 'force-dynamic';

export default async function AdminClientsPage() {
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

    const [{ data: clients, error }, { data: summaries }] = await Promise.all([
        supabase
            .from('clients')
            .select('id, full_name, phone, email, city, created_at')
            .order('created_at', { ascending: false })
            .limit(200),
        supabase
            .from('client_case_summary')
            .select('client_id, total_cases, open_cases'),
    ]);

    const summaryMap = new Map(
        (summaries || []).map((s) => [s.client_id, s])
    );

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto space-y-6">
                <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                        <Link
                            href={actor.isAdmin ? '/admin/dashboard' : '/lawyer/dashboard'}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Volver al panel</span>
                        </Link>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                            Clientes
                        </h1>
                        <p className="text-sm text-slate-500">
                            Directorio de clientes y resumen de casos abiertos.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                            href="/admin/cases"
                            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors inline-flex items-center justify-center"
                        >
                            Ir a Casos
                        </Link>
                        {actor.isAdmin && (
                            <Link
                                href="/admin/leads"
                                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors inline-flex items-center justify-center"
                            >
                                Ir a Leads
                            </Link>
                        )}
                    </div>
                </header>

                {error ? (
                    <div className="p-6 bg-white rounded-2xl border border-red-200 text-red-700 text-sm">
                        Error cargando clientes: {error.message}
                    </div>
                ) : !clients || clients.length === 0 ? (
                    <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
                        <Users className="w-8 h-8 text-slate-400 mx-auto" />
                        <p className="text-slate-600 font-medium">
                            Todavía no hay clientes registrados.
                        </p>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
                        {clients.map((client) => {
                            const s = summaryMap.get(client.id);
                            return (
                                <div
                                    key={client.id}
                                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                                >
                                    <div className="space-y-1.5 min-w-0">
                                        <Link
                                            href={`/admin/clients/${client.id}`}
                                            className="font-bold text-slate-900 hover:text-indigo-600 text-sm sm:text-base transition-colors block truncate"
                                        >
                                            {client.full_name}
                                        </Link>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                            {client.phone && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                                                    {client.phone}
                                                </span>
                                            )}
                                            {client.email && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                                                    {client.email}
                                                </span>
                                            )}
                                            {client.city && (
                                                <span className="inline-flex items-center gap-1">
                                                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                                    {client.city}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                                            {s?.total_cases ?? 0} casos ({s?.open_cases ?? 0} abiertos)
                                        </span>
                                        <Link
                                            href={`/admin/clients/${client.id}`}
                                            className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors"
                                        >
                                            Ver ficha
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

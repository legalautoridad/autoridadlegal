import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
    BarChart3,
    BookOpen,
    Briefcase,
    Euro,
    FileText,
    Gavel,
    Inbox,
    Landmark,
    Map,
    Settings,
    ShieldCheck,
    Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import { madridDateTimeLocalToUtcIso } from '@/lib/leads/madrid-datetime';
import { ACTIVE_CASE_STATUS_VALUES } from '@/lib/crm/case-constants';

export const dynamic = 'force-dynamic';

function getCurrentMonthStartMadridUtcIso(): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value || '2026';
    const month = parts.find((p) => p.type === 'month')?.value || '01';
    return (
        madridDateTimeLocalToUtcIso(`${year}-${month}-01T00:00`) ||
        new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
    );
}

export default async function AdminDashboardPage() {
    const actor = await getCrmActor();
    if (!actor) {
        redirect('/admin/login');
    }

    const supabase = await createClient();
    const monthStartIso = getCurrentMonthStartMadridUtcIso();

    const [
        { count: activeLawyersCount },
        { count: activeCasesCount },
        { count: leadsThisMonthCount },
    ] = await Promise.all([
        supabase
            .from('lawyer_members')
            .select('*', { count: 'exact', head: true })
            .eq('is_active', true),
        supabase
            .from('cases')
            .select('*', { count: 'exact', head: true })
            .in('status', [...ACTIVE_CASE_STATUS_VALUES]),
        supabase
            .from('leads')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', monthStartIso),
    ]);

    return (
        <div className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto">
                <header className="mb-8">
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                        Panel de Control
                    </h1>
                    <p className="text-slate-500 text-sm sm:text-base">
                        Gestión central de Autoridad Legal
                    </p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 bg-indigo-50 rounded-xl">
                                <BarChart3 className="h-6 w-6 text-indigo-600" />
                            </div>
                            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">
                                Este mes
                            </span>
                        </div>
                        <h3 className="text-slate-500 text-sm font-medium">
                            Leads este mes
                        </h3>
                        <p className="text-2xl font-bold text-slate-900 mt-1">
                            {leadsThisMonthCount ?? 0}
                        </p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 bg-amber-50 rounded-xl">
                                <Briefcase className="h-6 w-6 text-amber-600" />
                            </div>
                            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg">
                                En curso
                            </span>
                        </div>
                        <h3 className="text-slate-500 text-sm font-medium">
                            Casos activos
                        </h3>
                        <p className="text-2xl font-bold text-slate-900 mt-1">
                            {activeCasesCount ?? 0}
                        </p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 bg-blue-50 rounded-xl">
                                <Users className="h-6 w-6 text-blue-600" />
                            </div>
                            <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-lg">
                                Activos
                            </span>
                        </div>
                        <h3 className="text-slate-500 text-sm font-medium">
                            Abogados activos
                        </h3>
                        <p className="text-2xl font-bold text-slate-900 mt-1">
                            {activeLawyersCount ?? 0}
                        </p>
                    </div>
                </div>

                <div className="mt-10">
                    <h2 className="text-xl font-bold text-slate-900 mb-6">
                        Accesos Directos
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Link
                            href="/admin/leads"
                            className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                        >
                            <div className="p-3 bg-emerald-50 rounded-xl group-hover:bg-emerald-100 transition-colors">
                                <Inbox className="h-6 w-6 text-emerald-600 group-hover:text-emerald-700" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900">
                                    Gestionar Leads
                                </h4>
                                <p className="text-sm text-slate-500">
                                    Consultar el pipeline y dar de alta nuevos leads
                                    manuales.
                                </p>
                            </div>
                        </Link>

                        <Link
                            href="/admin/clients"
                            className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                        >
                            <div className="p-3 bg-indigo-50 rounded-xl group-hover:bg-indigo-100 transition-colors">
                                <Users className="h-6 w-6 text-indigo-600 group-hover:text-indigo-700" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900">
                                    Gestionar Clientes
                                </h4>
                                <p className="text-sm text-slate-500">
                                    Consultar fichas de clientes y abrir nuevos casos.
                                </p>
                            </div>
                        </Link>

                        <Link
                            href="/admin/cases"
                            className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                        >
                            <div className="p-3 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
                                <Briefcase className="h-6 w-6 text-amber-600 group-hover:text-amber-700" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900">
                                    Gestionar Casos
                                </h4>
                                <p className="text-sm text-slate-500">
                                    Buscar, editar, cambiar estado, cerrar o reasignar
                                    casos.
                                </p>
                            </div>
                        </Link>

                        {actor.isAdmin && (
                            <>
                                <Link
                                    href="/admin/precios"
                                    className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                                >
                                    <div className="p-3 bg-emerald-50 rounded-xl group-hover:bg-emerald-100 transition-colors">
                                        <Euro className="h-6 w-6 text-emerald-600 group-hover:text-emerald-700" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900">
                                            Gestionar Precios
                                        </h4>
                                        <p className="text-sm text-slate-500">
                                            Tarifas por servicio, suplementos y formas de pago.
                                        </p>
                                    </div>
                                </Link>

                                <Link
                                    href="/admin/lawyers"
                                    className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                                >
                                    <div className="p-3 bg-slate-100 rounded-xl group-hover:bg-indigo-50 transition-colors">
                                        <Gavel className="h-6 w-6 text-slate-600 group-hover:text-indigo-600" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900">
                                            Gestionar Miembros
                                        </h4>
                                        <p className="text-sm text-slate-500">
                                            Añadir, eliminar y actualizar abogados del
                                            portal.
                                        </p>
                                    </div>
                                </Link>

                                <Link
                                    href="/admin/locations"
                                    className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                                >
                                    <div className="p-3 bg-slate-100 rounded-xl group-hover:bg-indigo-50 transition-colors">
                                        <Map className="h-6 w-6 text-slate-600 group-hover:text-indigo-600" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900">
                                            Gestionar Sedes
                                        </h4>
                                        <p className="text-sm text-slate-500">
                                            Configurar silos por ciudad, zonas y
                                            juzgados.
                                        </p>
                                    </div>
                                </Link>

                                <Link
                                    href="/admin/courts"
                                    className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                                >
                                    <div className="p-3 bg-slate-100 rounded-xl group-hover:bg-indigo-50 transition-colors">
                                        <Landmark className="h-6 w-6 text-slate-600 group-hover:text-indigo-600" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900">
                                            Gestionar Juzgados
                                        </h4>
                                        <p className="text-sm text-slate-500">
                                            Administrar direcciones y contacto de los
                                            juzgados.
                                        </p>
                                    </div>
                                </Link>

                                <Link
                                    href="/admin/verifications"
                                    className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group opacity-75"
                                >
                                    <div className="p-3 bg-slate-100 rounded-xl group-hover:bg-indigo-50 transition-colors">
                                        <ShieldCheck className="h-6 w-6 text-slate-600 group-hover:text-indigo-600" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900">
                                            Aprobar Perfiles
                                        </h4>
                                        <p className="text-sm text-slate-500">
                                            Gestionar la verificación de perfiles
                                            profesionales.
                                        </p>
                                    </div>
                                </Link>

                                <Link
                                    href="/admin/articles"
                                    className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                                >
                                    <div className="p-3 bg-indigo-50 rounded-xl group-hover:bg-indigo-100 transition-colors">
                                        <FileText className="h-6 w-6 text-indigo-600 group-hover:text-indigo-700" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900">
                                            Gestionar Artículos
                                        </h4>
                                        <p className="text-sm text-slate-500">
                                            Publicar y editar contenido para el blog.
                                        </p>
                                    </div>
                                </Link>

                                <Link
                                    href="/admin/knowledge"
                                    className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                                >
                                    <div className="p-3 bg-sky-50 rounded-xl group-hover:bg-sky-100 transition-colors">
                                        <BookOpen className="h-6 w-6 text-sky-600 group-hover:text-sky-700" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900">
                                            Conocimiento RAG
                                        </h4>
                                        <p className="text-sm text-slate-500">
                                            Administrar el cerebro vectorial del
                                            chatbot.
                                        </p>
                                    </div>
                                </Link>

                                <Link
                                    href="/admin/ai-config"
                                    className="flex items-center gap-4 p-5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-indigo-200 transition-all group"
                                >
                                    <div className="p-3 bg-rose-50 rounded-xl group-hover:bg-rose-100 transition-colors">
                                        <Settings className="h-6 w-6 text-rose-600 group-hover:text-rose-700" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900">
                                            Instrucciones IA
                                        </h4>
                                        <p className="text-sm text-slate-500">
                                            Configurar el prompt y la personalidad del
                                            sistema.
                                        </p>
                                    </div>
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

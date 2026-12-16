import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCrmActor } from '@/lib/actions/crm-lifecycle';
import { madridDateTimeLocalToUtcIso } from '@/lib/leads/madrid-datetime';
import {
    ACTIVE_CASE_STATUS_VALUES,
    CASE_STATUS_VALUES,
} from '@/lib/crm/case-constants';
import {
    CasesListClient,
    type CasesListFiltersState,
    type LawyerFilterOption,
} from '@/components/admin/CasesListClient';
import type { CourtOption } from '@/components/admin/ManualLeadForm';
import type { AdminCaseListRow, CaseStatusCode } from '@/types/database.types';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 25;

interface AdminCasesPageProps {
    searchParams: Promise<{
        q?: string;
        status?: string;
        lawyer?: string;
        district?: string;
        type?: string;
        from?: string;
        to?: string;
        sort?: string;
        dir?: string;
        page?: string;
    }>;
}

function nextCalendarDay(dateStr: string): string | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    if (!match) return null;
    const d = new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1)
    );
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
}

function parseStatusesParam(raw: string | undefined): {
    selectedStatuses: CaseStatusCode[];
    isAllStatuses: boolean;
} {
    if (!raw || raw.trim() === '') {
        return {
            selectedStatuses: [...ACTIVE_CASE_STATUS_VALUES],
            isAllStatuses: false,
        };
    }
    if (raw.trim().toLowerCase() === 'all') {
        return {
            selectedStatuses: [...CASE_STATUS_VALUES],
            isAllStatuses: true,
        };
    }
    const valid = raw
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter((s): s is CaseStatusCode =>
            (CASE_STATUS_VALUES as readonly string[]).includes(s)
        );
    if (valid.length === 0) {
        return {
            selectedStatuses: [...ACTIVE_CASE_STATUS_VALUES],
            isAllStatuses: false,
        };
    }
    return {
        selectedStatuses: Array.from(new Set(valid)),
        isAllStatuses: valid.length === CASE_STATUS_VALUES.length,
    };
}

export default async function AdminCasesPage({ searchParams }: AdminCasesPageProps) {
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

    const sp = await searchParams;
    const q = (sp.q || '').trim();
    const qLower = q.toLowerCase();
    const { selectedStatuses, isAllStatuses } = parseStatusesParam(sp.status);
    const lawyer = actor.isAdmin ? (sp.lawyer || '').trim() : '';
    const district = (sp.district || '').trim();
    const type = (sp.type || '').trim();
    const from = /^\d{4}-\d{2}-\d{2}$/.test(sp.from || '') ? sp.from! : '';
    const to = /^\d{4}-\d{2}-\d{2}$/.test(sp.to || '') ? sp.to! : '';
    const sort: 'created_at' | 'citation_date_time' =
        sp.sort === 'citation_date_time' ? 'citation_date_time' : 'created_at';
    const dir: 'asc' | 'desc' =
        sp.dir === 'asc' || sp.dir === 'desc'
            ? sp.dir
            : sort === 'citation_date_time'
              ? 'asc'
              : 'desc';
    const parsedPage = Number.parseInt(sp.page || '1', 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const fromIso = from ? madridDateTimeLocalToUtcIso(`${from}T00:00`) : null;
    const toNext = to ? nextCalendarDay(to) : null;
    const toEndIso = toNext ? madridDateTimeLocalToUtcIso(`${toNext}T00:00`) : null;

    // Shared filter helper applied to both list query and per-status counts
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const applyNonStatusFilters = (queryBuilder: any) => {
        let qb = queryBuilder;
        if (qLower) {
            qb = qb.ilike('search_text', `%${qLower}%`);
        }
        if (lawyer) {
            qb = qb.eq('assigned_lawyer_id', lawyer);
        }
        if (district) {
            qb = qb.eq('judicial_district', district);
        }
        if (type) {
            qb = qb.eq('incident_type', type);
        }
        if (fromIso) {
            qb = qb.gte('created_at', fromIso);
        }
        if (toEndIso) {
            qb = qb.lt('created_at', toEndIso);
        }
        return qb;
    };

    let listQuery = applyNonStatusFilters(
        supabase.from('admin_case_list').select('*', { count: 'exact' })
    );

    if (!isAllStatuses) {
        listQuery = listQuery.in('status', selectedStatuses);
    }

    const offset = (page - 1) * PAGE_SIZE;
    listQuery = listQuery
        .order(sort, { ascending: dir === 'asc', nullsFirst: false })
        .order('created_at', { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);

    const statusCountPromises = CASE_STATUS_VALUES.map((st) =>
        applyNonStatusFilters(
            supabase
                .from('admin_case_list')
                .select('id', { count: 'exact', head: true })
                .eq('status', st)
        )
    );

    const [
        listResult,
        courtsResult,
        lawyersResult,
        usersResult,
        ...statusCountResults
    ] = await Promise.all([
        listQuery,
        supabase
            .from('courts')
            .select('judicial_district, name')
            .order('judicial_district', { ascending: true }),
        actor.isAdmin
            ? supabase
                  .from('lawyer_members')
                  .select('id, full_name, email, is_active')
                  .order('full_name', { ascending: true })
            : Promise.resolve({ data: null }),
        actor.isAdmin
            ? supabase.from('users').select('id, email, role')
            : Promise.resolve({ data: null }),
        ...statusCountPromises,
    ]);

    const statusCounts = CASE_STATUS_VALUES.reduce(
        (acc, st, idx) => {
            acc[st] = statusCountResults[idx]?.count ?? 0;
            return acc;
        },
        {} as Record<CaseStatusCode, number>
    );

    const seenCourts = new Set<string>();
    const courts: CourtOption[] = [];
    for (const row of courtsResult.data || []) {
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

    const lawyerNameById: Record<string, string> = {};
    const lawyers: LawyerFilterOption[] = [];
    const seenLawyers = new Set<string>();

    for (const l of lawyersResult.data || []) {
        const label = (l.full_name || l.email || '').trim();
        if (label) {
            lawyerNameById[l.id] = label;
        }
        if (l.is_active && !seenLawyers.has(l.id)) {
            seenLawyers.add(l.id);
            lawyers.push({ id: l.id, label: label || l.email || 'Abogado' });
        }
    }

    for (const u of usersResult.data || []) {
        if (!lawyerNameById[u.id]) {
            lawyerNameById[u.id] = u.email || 'Administrador';
        }
        if (!seenLawyers.has(u.id)) {
            seenLawyers.add(u.id);
            lawyers.push({
                id: u.id,
                label: u.email ? `${u.email} (Admin)` : 'Administrador',
            });
        }
    }

    const filters: CasesListFiltersState = {
        q,
        selectedStatuses,
        isAllStatuses,
        lawyer,
        district,
        type,
        from,
        to,
        sort,
        dir,
        page,
    };

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-6">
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
                            Casos
                        </h1>
                        <p className="text-sm text-slate-500">
                            {actor.isAdmin
                                ? 'Gestión de todos los casos del despacho.'
                                : 'Tus casos asignados y seguimiento de citaciones.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                            href="/admin/clients"
                            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2"
                        >
                            <Users className="w-4 h-4" />
                            <span>Ver Clientes</span>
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

                <CasesListClient
                    cases={(listResult.data || []) as AdminCaseListRow[]}
                    totalCount={listResult.count ?? 0}
                    pageSize={PAGE_SIZE}
                    statusCounts={statusCounts}
                    filters={filters}
                    isAdmin={actor.isAdmin}
                    currentUserId={actor.userId}
                    lawyers={lawyers}
                    lawyerNameById={lawyerNameById}
                    courts={courts}
                    loadError={listResult.error?.message || null}
                />
            </div>
        </div>
    );
}

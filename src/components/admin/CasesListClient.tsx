'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Filter,
    Gavel,
    Phone,
    RotateCcw,
    Search,
    ShieldAlert,
    User,
    X,
} from 'lucide-react';
import type { AdminCaseListRow, CaseStatusCode } from '@/types/database.types';
import { INCIDENT_TYPE_LABELS, INCIDENT_TYPE_OPTIONS } from '@/lib/constants/leads';
import {
    ACTIVE_CASE_STATUS_VALUES,
    CASE_STATUS_OPTIONS,
    CASE_STATUS_VALUES,
    getCaseStatusMeta,
} from '@/lib/crm/case-constants';
import type { CourtOption } from '@/components/admin/ManualLeadForm';

export interface LawyerFilterOption {
    id: string;
    label: string;
}

export interface CasesListFiltersState {
    q: string;
    selectedStatuses: CaseStatusCode[];
    isAllStatuses: boolean;
    lawyer: string;
    district: string;
    type: string;
    from: string;
    to: string;
    sort: 'created_at' | 'citation_date_time';
    dir: 'asc' | 'desc';
    page: number;
}

interface CasesListClientProps {
    cases: AdminCaseListRow[];
    totalCount: number;
    pageSize: number;
    statusCounts: Record<CaseStatusCode, number>;
    filters: CasesListFiltersState;
    isAdmin: boolean;
    currentUserId: string;
    lawyers: LawyerFilterOption[];
    lawyerNameById: Record<string, string>;
    courts: CourtOption[];
    loadError: string | null;
}

function formatMadridDate(
    value: string | null | undefined,
    withTime = false
): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString('es-ES', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
}

function isUrgentCitation(
    citationValue: string | null | undefined,
    hasCitation: boolean | null | undefined,
    status: string | null | undefined
): boolean {
    if (!hasCitation || !citationValue) return false;
    if (status === 'CLOSED' || status === 'CANCELLED') return false;
    const target = new Date(citationValue);
    if (Number.isNaN(target.getTime())) return false;
    const nowMs = Date.now();
    const diffDays = (target.getTime() - nowMs) / (1000 * 60 * 60 * 24);
    // Highlight if citation is within the next 7 days (or already past today while still active)
    return diffDays < 7 && diffDays >= -1;
}

export function CasesListClient({
    cases,
    totalCount,
    pageSize,
    statusCounts,
    filters,
    isAdmin,
    currentUserId,
    lawyers,
    lawyerNameById,
    courts,
    loadError,
}: CasesListClientProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [searchText, setSearchText] = useState(filters.q);
    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const isFirstRender = useRef(true);

    useEffect(() => {
        setSearchText(filters.q);
    }, [filters.q]);

    const pushParams = (updates: Record<string, string | null>, resetPage = true) => {
        const params = new URLSearchParams(searchParams.toString());
        for (const [key, val] of Object.entries(updates)) {
            if (val === null || val === '') {
                params.delete(key);
            } else {
                params.set(key, val);
            }
        }
        if (resetPage && !('page' in updates)) {
            params.delete('page');
        }
        const qs = params.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname);
    };

    // Debounce search query (300ms)
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        if (searchText.trim() === filters.q.trim()) {
            return;
        }
        const timer = setTimeout(() => {
            pushParams({ q: searchText.trim() || null });
        }, 300);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchText]);

    const toggleStatus = (status: CaseStatusCode) => {
        const currentSet = new Set<CaseStatusCode>(
            filters.isAllStatuses ? CASE_STATUS_VALUES : filters.selectedStatuses
        );

        if (currentSet.has(status)) {
            currentSet.delete(status);
        } else {
            currentSet.add(status);
        }

        if (currentSet.size === 0 || currentSet.size === CASE_STATUS_VALUES.length) {
            pushParams({ status: 'all' });
            return;
        }

        const ordered = CASE_STATUS_VALUES.filter((s) => currentSet.has(s));
        const isDefaultActive =
            ordered.length === ACTIVE_CASE_STATUS_VALUES.length &&
            ACTIVE_CASE_STATUS_VALUES.every((s) => ordered.includes(s));

        pushParams({ status: isDefaultActive ? null : ordered.join(',') });
    };

    const selectActivePreset = () => {
        pushParams({ status: null });
    };

    const selectAllPreset = () => {
        pushParams({ status: 'all' });
    };

    const toggleSort = (field: 'created_at' | 'citation_date_time') => {
        if (filters.sort === field) {
            pushParams({
                sort: field,
                dir: filters.dir === 'asc' ? 'desc' : 'asc',
            });
        } else {
            pushParams({
                sort: field,
                dir: field === 'citation_date_time' ? 'asc' : 'desc',
            });
        }
    };

    const resetAllFilters = () => {
        setSearchText('');
        router.push(pathname);
    };

    const hasExtraFilters = Boolean(
        filters.q ||
            filters.lawyer ||
            filters.district ||
            filters.type ||
            filters.from ||
            filters.to
    );

    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const rangeStart = totalCount === 0 ? 0 : (filters.page - 1) * pageSize + 1;
    const rangeEnd = Math.min(totalCount, filters.page * pageSize);

    const totalAllCount = CASE_STATUS_VALUES.reduce(
        (acc, st) => acc + (statusCounts[st] || 0),
        0
    );
    const activeTotalCount = ACTIVE_CASE_STATUS_VALUES.reduce(
        (acc, st) => acc + (statusCounts[st] || 0),
        0
    );

    const isDefaultActiveSelected =
        !filters.isAllStatuses &&
        filters.selectedStatuses.length === ACTIVE_CASE_STATUS_VALUES.length &&
        ACTIVE_CASE_STATUS_VALUES.every((s) => filters.selectedStatuses.includes(s));

    const resolveLawyerLabel = (row: AdminCaseListRow): string => {
        if (row.lawyer_name) return row.lawyer_name;
        if (row.assigned_lawyer_id && lawyerNameById[row.assigned_lawyer_id]) {
            return lawyerNameById[row.assigned_lawyer_id];
        }
        if (row.assigned_lawyer_id && row.assigned_lawyer_id === currentUserId) {
            return 'Tú';
        }
        return row.assigned_lawyer_id ? 'Asignado' : 'Sin asignar';
    };

    return (
        <div className="space-y-4">
            {/* Search & Status Chips */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="search"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder="Buscar por nombre, teléfono, email, NIF, tipo, partido o notas..."
                            aria-label="Buscar casos"
                            className="w-full min-h-[44px] pl-10 pr-9 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        {searchText && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchText('');
                                    pushParams({ q: null });
                                }}
                                aria-label="Limpiar búsqueda"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowMobileFilters((v) => !v)}
                        className="sm:hidden min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Filter className="w-4 h-4" />
                        <span>Filtros</span>
                    </button>
                </div>

                {/* Status multi-select chips */}
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={selectActivePreset}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            isDefaultActiveSelected
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        Activos ({activeTotalCount})
                    </button>

                    <button
                        type="button"
                        onClick={selectAllPreset}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            filters.isAllStatuses
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        Todos ({totalAllCount})
                    </button>

                    <span className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:inline-block" />

                    {CASE_STATUS_OPTIONS.map((opt) => {
                        const isSelected =
                            !filters.isAllStatuses &&
                            filters.selectedStatuses.includes(opt.value);
                        const count = statusCounts[opt.value] || 0;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => toggleStatus(opt.value)}
                                aria-pressed={isSelected}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                    isSelected
                                        ? `${opt.badgeClass} ring-2 ring-indigo-500/30`
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <span
                                    className={`w-2 h-2 rounded-full ${opt.dotClass}`}
                                    aria-hidden="true"
                                />
                                <span>{opt.label}</span>
                                <span className="opacity-75">({count})</span>
                            </button>
                        );
                    })}
                </div>

                {/* Detailed filters */}
                <div
                    className={`${
                        showMobileFilters ? 'grid' : 'hidden sm:grid'
                    } grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100`}
                >
                    {isAdmin && (
                        <div>
                            <label
                                htmlFor="filter-lawyer"
                                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
                            >
                                Abogado
                            </label>
                            <select
                                id="filter-lawyer"
                                value={filters.lawyer}
                                onChange={(e) =>
                                    pushParams({ lawyer: e.target.value || null })
                                }
                                className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="">Todos los abogados</option>
                                {lawyers.map((l) => (
                                    <option key={l.id} value={l.id}>
                                        {l.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="filter-type"
                            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
                        >
                            Tipo de asunto
                        </label>
                        <select
                            id="filter-type"
                            value={filters.type}
                            onChange={(e) => pushParams({ type: e.target.value || null })}
                            className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="">Todos los tipos</option>
                            {INCIDENT_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="filter-district"
                            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
                        >
                            Partido judicial
                        </label>
                        <select
                            id="filter-district"
                            value={filters.district}
                            onChange={(e) =>
                                pushParams({ district: e.target.value || null })
                            }
                            className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="">Todos los partidos</option>
                            {courts.map((c) => (
                                <option key={c.value} value={c.value}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="filter-from"
                            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
                        >
                            Creado desde
                        </label>
                        <input
                            id="filter-from"
                            type="date"
                            value={filters.from}
                            onChange={(e) => pushParams({ from: e.target.value || null })}
                            className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="filter-to"
                            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
                        >
                            Creado hasta
                        </label>
                        <input
                            id="filter-to"
                            type="date"
                            value={filters.to}
                            onChange={(e) => pushParams({ to: e.target.value || null })}
                            className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>

                    <div className="flex items-end gap-2">
                        {hasExtraFilters && (
                            <button
                                type="button"
                                onClick={resetAllFilters}
                                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Limpiar</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {loadError ? (
                <div className="p-6 bg-white rounded-2xl border border-red-200 text-red-700 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Error cargando casos: {loadError}</span>
                </div>
            ) : cases.length === 0 ? (
                <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
                    <Gavel className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-slate-700 font-semibold text-sm">
                        No hay casos que coincidan con los filtros actuales.
                    </p>
                    {hasExtraFilters && (
                        <button
                            type="button"
                            onClick={resetAllFilters}
                            className="mt-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                            Restablecer filtros
                        </button>
                    )}
                </div>
            ) : (
                <>
                    {/* Mobile sort bar */}
                    <div className="flex md:hidden items-center justify-between gap-2 bg-white px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                        <span className="font-semibold text-slate-500">Ordenar:</span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => toggleSort('created_at')}
                                className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer ${
                                    filters.sort === 'created_at'
                                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                        : 'bg-white text-slate-600 border-slate-200'
                                }`}
                            >
                                Creación{' '}
                                {filters.sort === 'created_at'
                                    ? filters.dir === 'asc'
                                        ? '↑'
                                        : '↓'
                                    : ''}
                            </button>
                            <button
                                type="button"
                                onClick={() => toggleSort('citation_date_time')}
                                className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer ${
                                    filters.sort === 'citation_date_time'
                                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                        : 'bg-white text-slate-600 border-slate-200'
                                }`}
                            >
                                Citación{' '}
                                {filters.sort === 'citation_date_time'
                                    ? filters.dir === 'asc'
                                        ? '↑'
                                        : '↓'
                                    : ''}
                            </button>
                        </div>
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    <th className="py-3.5 px-4">Cliente</th>
                                    <th className="py-3.5 px-4">Tipo</th>
                                    <th className="py-3.5 px-4">Partido</th>
                                    <th className="py-3.5 px-4">Hecho</th>
                                    <th className="py-3.5 px-4">
                                        <button
                                            type="button"
                                            onClick={() => toggleSort('citation_date_time')}
                                            className="inline-flex items-center gap-1 hover:text-indigo-700 cursor-pointer"
                                        >
                                            <span>Citación</span>
                                            {filters.sort === 'citation_date_time' ? (
                                                filters.dir === 'asc' ? (
                                                    <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                                                ) : (
                                                    <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                                                )
                                            ) : (
                                                <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-4">Abogado</th>
                                    <th className="py-3.5 px-4">Estado</th>
                                    <th className="py-3.5 px-4">
                                        <button
                                            type="button"
                                            onClick={() => toggleSort('created_at')}
                                            className="inline-flex items-center gap-1 hover:text-indigo-700 cursor-pointer"
                                        >
                                            <span>Última act.</span>
                                            {filters.sort === 'created_at' ? (
                                                filters.dir === 'asc' ? (
                                                    <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                                                ) : (
                                                    <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                                                )
                                            ) : (
                                                <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                                            )}
                                        </button>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                                {cases.map((row) => {
                                    const statusMeta = getCaseStatusMeta(row.status);
                                    const incidentLabel = row.incident_type
                                        ? INCIDENT_TYPE_LABELS[row.incident_type] ||
                                          row.incident_type
                                        : 'Sin especificar';
                                    const urgentCitation = isUrgentCitation(
                                        row.citation_date_time,
                                        row.has_citation,
                                        row.status
                                    );
                                    const lawyerLabel = resolveLawyerLabel(row);

                                    return (
                                        <tr
                                            key={row.id}
                                            onClick={() =>
                                                router.push(`/admin/cases/${row.id}`)
                                            }
                                            className="hover:bg-indigo-50/40 transition-colors cursor-pointer"
                                        >
                                            <td className="py-3.5 px-4">
                                                <Link
                                                    href={`/admin/cases/${row.id}`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="font-bold text-slate-900 hover:text-indigo-600 block"
                                                >
                                                    {row.client_name || 'Sin nombre'}
                                                </Link>
                                                <span className="text-xs text-slate-500">
                                                    {row.client_phone || row.client_email || '—'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className="font-medium text-slate-800">
                                                    {incidentLabel}
                                                </span>
                                                {row.jail && (
                                                    <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                                                        <ShieldAlert className="w-3 h-3" />
                                                        24h
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-700">
                                                {row.judicial_district || '—'}
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap text-xs">
                                                {formatMadridDate(row.incident_date_time)}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                                                {row.has_citation ? (
                                                    <span
                                                        className={
                                                            urgentCitation
                                                                ? 'font-bold text-red-600 inline-flex items-center gap-1'
                                                                : 'font-medium text-slate-700'
                                                        }
                                                    >
                                                        {formatMadridDate(
                                                            row.citation_date_time,
                                                            true
                                                        )}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">No</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-700 text-xs">
                                                {lawyerLabel}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${statusMeta.badgeClass}`}
                                                >
                                                    <span
                                                        className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                                                    />
                                                    {statusMeta.label}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                                                {formatMadridDate(
                                                    row.updated_at || row.created_at,
                                                    true
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="md:hidden space-y-3">
                        {cases.map((row) => {
                            const statusMeta = getCaseStatusMeta(row.status);
                            const incidentLabel = row.incident_type
                                ? INCIDENT_TYPE_LABELS[row.incident_type] || row.incident_type
                                : 'Sin especificar';
                            const urgentCitation = isUrgentCitation(
                                row.citation_date_time,
                                row.has_citation,
                                row.status
                            );
                            const lawyerLabel = resolveLawyerLabel(row);

                            return (
                                <Link
                                    key={row.id}
                                    href={`/admin/cases/${row.id}`}
                                    className="block bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5 active:bg-slate-50"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="font-bold text-slate-900 truncate">
                                                {row.client_name || 'Sin nombre'}
                                            </p>
                                            {row.client_phone && (
                                                <p className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5">
                                                    <Phone className="w-3 h-3" />
                                                    {row.client_phone}
                                                </p>
                                            )}
                                        </div>
                                        <span
                                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg shrink-0 ${statusMeta.badgeClass}`}
                                        >
                                            {statusMeta.label}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="font-semibold text-slate-800">
                                            {incidentLabel}
                                        </span>
                                        {row.judicial_district && (
                                            <span className="text-slate-500">
                                                · {row.judicial_district}
                                            </span>
                                        )}
                                        {row.jail && (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                                                <ShieldAlert className="w-3 h-3" />
                                                Guardia 24h
                                            </span>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                                        <div className="flex items-center gap-1 truncate">
                                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                            <span className="truncate">{lawyerLabel}</span>
                                        </div>
                                        <div className="flex items-center justify-end gap-1">
                                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                            {row.has_citation ? (
                                                <span
                                                    className={
                                                        urgentCitation
                                                            ? 'font-bold text-red-600'
                                                            : ''
                                                    }
                                                >
                                                    {formatMadridDate(row.citation_date_time)}
                                                </span>
                                            ) : (
                                                <span className="text-slate-400">
                                                    Sin citación
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-slate-200 text-xs text-slate-600">
                        <span>
                            Mostrando <strong>{rangeStart}</strong>–<strong>{rangeEnd}</strong>{' '}
                            de <strong>{totalCount}</strong> casos
                        </span>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={filters.page <= 1}
                                onClick={() =>
                                    pushParams({ page: String(filters.page - 1) }, false)
                                }
                                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 font-semibold cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                Anterior
                            </button>
                            <span className="px-2 font-semibold text-slate-700">
                                Página {filters.page} de {totalPages}
                            </span>
                            <button
                                type="button"
                                disabled={filters.page >= totalPages}
                                onClick={() =>
                                    pushParams({ page: String(filters.page + 1) }, false)
                                }
                                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 font-semibold cursor-pointer"
                            >
                                Siguiente
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

import React from 'react';
import {
    ArrowRight,
    Ban,
    CheckCircle2,
    Clock,
    Edit3,
    History,
    PlusCircle,
    RefreshCw,
    RotateCcw,
    UserCheck,
} from 'lucide-react';
import type { CaseEventRow, CaseEventType } from '@/types/database.types';
import {
    CANCEL_REASONS,
    CASE_EVENT_LABELS,
    CASE_FIELD_LABELS,
    CLOSE_OUTCOMES,
    getCaseStatusMeta,
} from '@/lib/crm/case-constants';

interface CaseEventsTimelineProps {
    events: CaseEventRow[];
    actorNameById: Record<string, string>;
}

function formatRelativeSpanish(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60) return 'Hace un momento';
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) {
        return diffMin === 1 ? 'Hace 1 minuto' : `Hace ${diffMin} minutos`;
    }
    const diffHours = Math.round(diffMin / 60);
    if (diffHours < 24) {
        return diffHours === 1 ? 'Hace 1 hora' : `Hace ${diffHours} horas`;
    }
    const diffDays = Math.round(diffHours / 24);
    if (diffDays < 30) {
        return diffDays === 1 ? 'Hace 1 día' : `Hace ${diffDays} días`;
    }
    return d.toLocaleDateString('es-ES', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

function formatExactMadrid(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('es-ES', {
        timeZone: 'Europe/Madrid',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function getEventIcon(type: CaseEventType) {
    switch (type) {
        case 'created':
            return {
                Icon: PlusCircle,
                wrapper: 'bg-sky-50 text-sky-600 border-sky-200',
            };
        case 'status_changed':
            return {
                Icon: RefreshCw,
                wrapper: 'bg-indigo-50 text-indigo-600 border-indigo-200',
            };
        case 'closed':
            return {
                Icon: CheckCircle2,
                wrapper: 'bg-emerald-50 text-emerald-600 border-emerald-200',
            };
        case 'cancelled':
            return {
                Icon: Ban,
                wrapper: 'bg-red-50 text-red-600 border-red-200',
            };
        case 'reopened':
            return {
                Icon: RotateCcw,
                wrapper: 'bg-amber-50 text-amber-600 border-amber-200',
            };
        case 'assigned':
            return {
                Icon: UserCheck,
                wrapper: 'bg-violet-50 text-violet-600 border-violet-200',
            };
        case 'edited':
            return {
                Icon: Edit3,
                wrapper: 'bg-slate-100 text-slate-600 border-slate-200',
            };
        default:
            return {
                Icon: Clock,
                wrapper: 'bg-slate-100 text-slate-600 border-slate-200',
            };
    }
}

function extractEditedFields(detail: Record<string, unknown> | null): string[] {
    if (!detail) return [];
    const raw =
        detail.fields ?? detail.changed_fields ?? detail.columns ?? null;
    if (Array.isArray(raw)) {
        return raw.map((item) => String(item));
    }
    if (raw && typeof raw === 'object') {
        return Object.keys(raw as Record<string, unknown>);
    }
    // Fallback if detail itself maps column -> value (excluding metadata keys)
    const metaKeys = new Set([
        'outcome',
        'close_outcome',
        'reason',
        'cancel_reason',
        'lead_id',
        'client_id',
        'backfill',
        'from_lawyer',
        'to_lawyer',
        'lawyer_id',
    ]);
    return Object.keys(detail).filter((k) => !metaKeys.has(k));
}

export function CaseEventsTimeline({
    events,
    actorNameById,
}: CaseEventsTimelineProps) {
    return (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-base font-bold text-slate-900">
                        Historial del caso ({events.length})
                    </h2>
                </div>
            </div>

            {events.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                    Todavía no hay eventos registrados en este caso.
                </p>
            ) : (
                <ol className="space-y-4">
                    {events.map((ev) => {
                        const { Icon, wrapper } = getEventIcon(ev.event_type);
                        const title =
                            CASE_EVENT_LABELS[ev.event_type] || ev.event_type;
                        const actorLabel = ev.actor
                            ? actorNameById[ev.actor] || 'Usuario'
                            : 'Sistema';
                        const detailObj =
                            ev.detail &&
                            typeof ev.detail === 'object' &&
                            !Array.isArray(ev.detail)
                                ? (ev.detail as Record<string, unknown>)
                                : null;

                        const outcomeRaw =
                            (detailObj?.outcome as string | undefined) ||
                            (detailObj?.close_outcome as string | undefined);
                        const reasonRaw =
                            (detailObj?.reason as string | undefined) ||
                            (detailObj?.cancel_reason as string | undefined);
                        const toLawyerRaw =
                            (detailObj?.to_lawyer as string | undefined) ||
                            (detailObj?.lawyer_id as string | undefined);
                        const editedFields =
                            ev.event_type === 'edited'
                                ? extractEditedFields(detailObj)
                                : [];

                        return (
                            <li
                                key={ev.id}
                                className="flex items-start gap-3 pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
                            >
                                <div
                                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${wrapper}`}
                                >
                                    <Icon className="w-4 h-4" />
                                </div>

                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="font-bold text-slate-900">
                                                {title}
                                            </span>
                                            <span className="text-xs text-slate-500">
                                                por{' '}
                                                <strong className="font-semibold text-slate-700">
                                                    {actorLabel}
                                                </strong>
                                            </span>
                                        </div>
                                        <time
                                            dateTime={ev.created_at}
                                            title={formatExactMadrid(ev.created_at)}
                                            className="text-xs text-slate-500 whitespace-nowrap"
                                        >
                                            {formatRelativeSpanish(ev.created_at)} ·{' '}
                                            {formatExactMadrid(ev.created_at)}
                                        </time>
                                    </div>

                                    {(ev.from_status || ev.to_status) && (
                                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                            {ev.from_status && (
                                                <span
                                                    className={`px-2 py-0.5 rounded-md font-semibold ${
                                                        getCaseStatusMeta(ev.from_status)
                                                            .badgeClass
                                                    }`}
                                                >
                                                    {
                                                        getCaseStatusMeta(ev.from_status)
                                                            .label
                                                    }
                                                </span>
                                            )}
                                            {ev.from_status && ev.to_status && (
                                                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                                            )}
                                            {ev.to_status && (
                                                <span
                                                    className={`px-2 py-0.5 rounded-md font-semibold ${
                                                        getCaseStatusMeta(ev.to_status)
                                                            .badgeClass
                                                    }`}
                                                >
                                                    {getCaseStatusMeta(ev.to_status).label}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {outcomeRaw && (
                                        <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 inline-block px-2.5 py-1 rounded-lg font-semibold">
                                            Resultado:{' '}
                                            {CLOSE_OUTCOMES[
                                                outcomeRaw as keyof typeof CLOSE_OUTCOMES
                                            ] || outcomeRaw}
                                        </p>
                                    )}

                                    {reasonRaw && (
                                        <p className="text-xs text-red-800 bg-red-50 border border-red-200 inline-block px-2.5 py-1 rounded-lg font-semibold">
                                            Motivo:{' '}
                                            {CANCEL_REASONS[
                                                reasonRaw as keyof typeof CANCEL_REASONS
                                            ] || reasonRaw}
                                        </p>
                                    )}

                                    {toLawyerRaw && (
                                        <p className="text-xs text-slate-700">
                                            Asignado a:{' '}
                                            <span className="font-semibold">
                                                {actorNameById[toLawyerRaw] || toLawyerRaw}
                                            </span>
                                        </p>
                                    )}

                                    {editedFields.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                            <span className="text-slate-500">
                                                Campos editados:
                                            </span>
                                            {editedFields.map((field) => {
                                                const label = CASE_FIELD_LABELS[field];
                                                return (
                                                    <span
                                                        key={field}
                                                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium"
                                                    >
                                                        {label
                                                            ? `${label} (${field})`
                                                            : field}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {ev.note && (
                                        <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 whitespace-pre-wrap">
                                            {ev.note}
                                        </p>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
        </section>
    );
}

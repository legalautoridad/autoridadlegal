'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    AlertTriangle,
    CalendarClock,
    ChevronDown,
    ChevronUp,
    Edit3,
    History,
    Loader2,
    Trash2,
    X,
} from 'lucide-react';
import type {
    ServicePriceKind,
    ServicePriceRow,
    ServiceRow,
} from '@/types/database.types';
import {
    PRICE_KIND_LABELS,
    computeWithVat,
    formatDateEs,
    formatEur,
    parseDecimalInput,
    previousCalendarDay,
} from '@/lib/pricing/admin-schemas';
import {
    endServicePriceAction,
    setServicePriceAction,
} from '@/lib/pricing/actions';

interface ServicesPricingTabProps {
    services: Pick<ServiceRow, 'id' | 'slug' | 'name'>[];
    servicePrices: ServicePriceRow[];
    todayMadrid: string;
    onNotify: (toast: { type: 'success' | 'error'; text: string } | null) => void;
}

function formatUpdatedAt(iso: string | null | undefined): string {
    if (!iso) return '—';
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

function findCurrentPrice(
    prices: ServicePriceRow[],
    kind: ServicePriceKind,
    today: string
): ServicePriceRow | null {
    return (
        prices.find(
            (p) =>
                p.price_kind === kind &&
                p.valid_from <= today &&
                (p.valid_to === null || p.valid_to >= today)
        ) || null
    );
}

function findOpenPrice(
    prices: ServicePriceRow[],
    kind: ServicePriceKind
): ServicePriceRow | null {
    return prices.find((p) => p.price_kind === kind && p.valid_to === null) || null;
}

function findFuturePrices(
    prices: ServicePriceRow[],
    today: string
): ServicePriceRow[] {
    return prices
        .filter((p) => p.valid_from > today)
        .sort((a, b) => a.valid_from.localeCompare(b.valid_from));
}

export function ServicesPricingTab({
    services,
    servicePrices,
    todayMadrid,
    onNotify,
}: ServicesPricingTabProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});

    // Edit/Schedule price modal state
    const [editService, setEditService] = useState<Pick<
        ServiceRow,
        'id' | 'slug' | 'name'
    > | null>(null);
    const [priceKind, setPriceKind] = useState<ServicePriceKind>('base');
    const [amountText, setAmountText] = useState('');
    const [validFrom, setValidFrom] = useState(todayMadrid);
    const [priceName, setPriceName] = useState('');
    const [description, setDescription] = useState('');
    const [includes, setIncludes] = useState('');
    const [conditions, setConditions] = useState('');
    const [modalError, setModalError] = useState<string | null>(null);

    // End success fee modal state
    const [endTargetService, setEndTargetService] = useState<Pick<
        ServiceRow,
        'id' | 'slug' | 'name'
    > | null>(null);
    const [endLastDay, setEndLastDay] = useState(todayMadrid);
    const [endError, setEndError] = useState<string | null>(null);

    const prefillForKind = (
        serviceId: string,
        kind: ServicePriceKind,
        svcName: string
    ) => {
        const prices = servicePrices.filter((p) => p.service_id === serviceId);
        const ref =
            findOpenPrice(prices, kind) || findCurrentPrice(prices, kind, todayMadrid);
        setPriceKind(kind);
        setAmountText(
            ref ? String(Number(ref.amount)).replace('.', ',') : ''
        );
        setValidFrom(todayMadrid);
        setPriceName(
            ref?.name ||
                (kind === 'base' ? `Defensa ${svcName}` : 'Bono de éxito')
        );
        setDescription(ref?.description || '');
        setIncludes(ref?.includes || '');
        setConditions(ref?.conditions || '');
        setModalError(null);
    };

    const openEditModal = (
        svc: Pick<ServiceRow, 'id' | 'slug' | 'name'>,
        kind: ServicePriceKind = 'base'
    ) => {
        onNotify(null);
        setEditService(svc);
        prefillForKind(svc.id, kind, svc.name);
    };

    const openEndBonusModal = (svc: Pick<ServiceRow, 'id' | 'slug' | 'name'>) => {
        onNotify(null);
        setEndTargetService(svc);
        setEndLastDay(todayMadrid);
        setEndError(null);
    };

    const handleSavePrice = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editService) return;
        setModalError(null);

        startTransition(async () => {
            const res = await setServicePriceAction({
                serviceId: editService.id,
                priceKind,
                amount: amountText,
                validFrom,
                name: priceName,
                description,
                includes,
                conditions,
            });
            if (!res.ok) {
                setModalError(res.error);
                return;
            }
            setEditService(null);
            onNotify({
                type: 'success',
                text: `Tarifa actualizada para ${editService.name}.`,
            });
            router.refresh();
        });
    };

    const handleEndSuccessFee = (e: React.FormEvent) => {
        e.preventDefault();
        if (!endTargetService) return;
        setEndError(null);

        startTransition(async () => {
            const res = await endServicePriceAction({
                serviceId: endTargetService.id,
                priceKind: 'success_fee',
                lastDay: endLastDay,
            });
            if (!res.ok) {
                setEndError(res.error);
                return;
            }
            setEndTargetService(null);
            onNotify({
                type: 'success',
                text: `Bono de éxito cerrado hasta el ${formatDateEs(endLastDay)}.`,
            });
            router.refresh();
        });
    };

    const parsedModalAmount = parseDecimalInput(amountText);
    const editServicePrices = editService
        ? servicePrices.filter((p) => p.service_id === editService.id)
        : [];
    const currentOpenForModal = editService
        ? findOpenPrice(editServicePrices, priceKind)
        : null;
    const modalVatRate = currentOpenForModal?.vat_rate ?? 21;
    const prevDay = previousCalendarDay(validFrom);

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-200">
                {services.map((svc) => {
                    const svcPrices = servicePrices.filter(
                        (p) => p.service_id === svc.id
                    );
                    const currentBase = findCurrentPrice(
                        svcPrices,
                        'base',
                        todayMadrid
                    );
                    const currentBonus = findCurrentPrice(
                        svcPrices,
                        'success_fee',
                        todayMadrid
                    );
                    const openBonus = findOpenPrice(svcPrices, 'success_fee');
                    const futurePrices = findFuturePrices(svcPrices, todayMadrid);
                    const isHistoryOpen = Boolean(expandedHistory[svc.id]);

                    const vatRate = currentBase?.vat_rate ?? 21;
                    const baseWithVat = currentBase
                        ? computeWithVat(Number(currentBase.amount), vatRate)
                        : null;
                    const latestUpdatedAt =
                        svcPrices
                            .map((p) => p.updated_at)
                            .sort()
                            .reverse()[0] || null;

                    return (
                        <div key={svc.id} className="p-4 sm:p-5 space-y-3">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                <div className="space-y-1.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-base sm:text-lg font-bold text-slate-900">
                                            {svc.name}
                                        </h2>
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                            {svc.slug}
                                        </span>
                                        {!currentBase && (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-lg bg-red-50 text-red-700 border border-red-200">
                                                <AlertTriangle className="w-3.5 h-3.5" />
                                                Sin precio: no se podrán crear presupuestos
                                            </span>
                                        )}
                                        {futurePrices.map((fp) => (
                                            <span
                                                key={fp.id}
                                                className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200"
                                            >
                                                <CalendarClock className="w-3.5 h-3.5" />
                                                Programado:{' '}
                                                {PRICE_KIND_LABELS[fp.price_kind]}{' '}
                                                {formatEur(Number(fp.amount))} desde{' '}
                                                {formatDateEs(fp.valid_from)}
                                            </span>
                                        ))}
                                    </div>

                                    {currentBase && (
                                        <p className="text-xs text-slate-500">
                                            {currentBase.name}
                                            {currentBase.description
                                                ? ` · ${currentBase.description}`
                                                : ''}
                                        </p>
                                    )}

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs sm:text-sm">
                                        <div>
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                Base (sin IVA)
                                            </p>
                                            <p className="font-bold text-slate-900">
                                                {currentBase
                                                    ? formatEur(
                                                          Number(currentBase.amount)
                                                      )
                                                    : '—'}
                                            </p>
                                            {currentBase && (
                                                <p className="text-[11px] text-slate-500">
                                                    desde{' '}
                                                    {formatDateEs(
                                                        currentBase.valid_from
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                Con IVA ({vatRate}%)
                                            </p>
                                            <p className="font-bold text-indigo-700">
                                                {baseWithVat !== null
                                                    ? formatEur(baseWithVat)
                                                    : '—'}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                Bono de éxito
                                            </p>
                                            <p className="font-semibold text-slate-800">
                                                {currentBonus
                                                    ? `${formatEur(
                                                          Number(currentBonus.amount)
                                                      )} + IVA`
                                                    : '—'}
                                            </p>
                                            {currentBonus?.valid_to && (
                                                <p className="text-[11px] text-amber-700">
                                                    hasta{' '}
                                                    {formatDateEs(
                                                        currentBonus.valid_to
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                Última modificación
                                            </p>
                                            <p className="text-xs text-slate-600">
                                                {formatUpdatedAt(latestUpdatedAt)}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        disabled={isPending}
                                        onClick={() => openEditModal(svc, 'base')}
                                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                                    >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        <span>Cambiar precio</span>
                                    </button>

                                    {openBonus && (
                                        <button
                                            type="button"
                                            disabled={isPending}
                                            onClick={() => openEndBonusModal(svc)}
                                            className="min-h-[40px] px-3 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>Quitar bono de éxito</span>
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setExpandedHistory((prev) => ({
                                                ...prev,
                                                [svc.id]: !prev[svc.id],
                                            }))
                                        }
                                        className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <History className="w-3.5 h-3.5 text-slate-400" />
                                        <span>Historial ({svcPrices.length})</span>
                                        {isHistoryOpen ? (
                                            <ChevronUp className="w-3.5 h-3.5" />
                                        ) : (
                                            <ChevronDown className="w-3.5 h-3.5" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {isHistoryOpen && (
                                <div className="pt-3 border-t border-slate-100">
                                    {svcPrices.length === 0 ? (
                                        <p className="text-xs text-slate-500">
                                            Sin periodos registrados.
                                        </p>
                                    ) : (
                                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                                            <table className="w-full text-left text-xs border-collapse">
                                                <thead>
                                                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                                                        <th className="py-2 px-3">Tipo</th>
                                                        <th className="py-2 px-3">
                                                            Importe (sin IVA)
                                                        </th>
                                                        <th className="py-2 px-3">Desde</th>
                                                        <th className="py-2 px-3">Hasta</th>
                                                        <th className="py-2 px-3">Origen</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {svcPrices.map((row) => (
                                                        <tr key={row.id}>
                                                            <td className="py-2 px-3 font-semibold text-slate-800">
                                                                {PRICE_KIND_LABELS[
                                                                    row.price_kind
                                                                ] || row.price_kind}
                                                            </td>
                                                            <td className="py-2 px-3 font-bold text-slate-900">
                                                                {formatEur(
                                                                    Number(row.amount)
                                                                )}
                                                            </td>
                                                            <td className="py-2 px-3 text-slate-600">
                                                                {formatDateEs(
                                                                    row.valid_from
                                                                )}
                                                            </td>
                                                            <td className="py-2 px-3 text-slate-600">
                                                                {row.valid_to ? (
                                                                    formatDateEs(
                                                                        row.valid_to
                                                                    )
                                                                ) : (
                                                                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                                                                        Abierto
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="py-2 px-3 text-slate-500">
                                                                {row.source || '—'}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Change / Schedule Price Modal */}
            {editService && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="edit-price-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
                >
                    <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 my-8 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <h3
                                    id="edit-price-title"
                                    className="text-lg font-bold text-slate-900"
                                >
                                    Cambiar precio · {editService.name}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Importes sin IVA. Los presupuestos existentes mantienen su tarifa.
                                </p>
                            </div>
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={() => setEditService(null)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {modalError && (
                            <div
                                role="alert"
                                className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium flex items-center gap-2"
                            >
                                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                                <span>{modalError}</span>
                            </div>
                        )}

                        <form onSubmit={handleSavePrice} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="price-kind-select"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Tipo *
                                    </label>
                                    <select
                                        id="price-kind-select"
                                        value={priceKind}
                                        disabled={isPending}
                                        onChange={(e) =>
                                            prefillForKind(
                                                editService.id,
                                                e.target.value as ServicePriceKind,
                                                editService.name
                                            )
                                        }
                                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="base">Precio base</option>
                                        <option value="success_fee">Bono de éxito</option>
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="price-valid-from"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Aplicar desde *
                                    </label>
                                    <input
                                        id="price-valid-from"
                                        type="date"
                                        required
                                        value={validFrom}
                                        disabled={isPending}
                                        onChange={(e) => setValidFrom(e.target.value)}
                                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="price-amount-input"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Nuevo importe sin IVA (€) *
                                </label>
                                <input
                                    id="price-amount-input"
                                    type="text"
                                    inputMode="decimal"
                                    required
                                    value={amountText}
                                    disabled={isPending}
                                    onChange={(e) => setAmountText(e.target.value)}
                                    placeholder="Ej. 680,00"
                                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                                <p className="mt-1 text-xs font-semibold text-indigo-700">
                                    Precio con IVA ({modalVatRate}%):{' '}
                                    {parsedModalAmount !== null && parsedModalAmount >= 0
                                        ? formatEur(
                                              computeWithVat(
                                                  parsedModalAmount,
                                                  modalVatRate
                                              )
                                          )
                                        : '—'}
                                </p>
                            </div>

                            <div>
                                <label
                                    htmlFor="price-name-input"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Nombre de la tarifa
                                </label>
                                <input
                                    id="price-name-input"
                                    type="text"
                                    value={priceName}
                                    disabled={isPending}
                                    onChange={(e) => setPriceName(e.target.value)}
                                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="price-description-input"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Descripción
                                </label>
                                <input
                                    id="price-description-input"
                                    type="text"
                                    value={description}
                                    disabled={isPending}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="price-includes-input"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Qué incluye
                                    </label>
                                    <textarea
                                        id="price-includes-input"
                                        rows={2}
                                        value={includes}
                                        disabled={isPending}
                                        onChange={(e) => setIncludes(e.target.value)}
                                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="price-conditions-input"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Condiciones
                                    </label>
                                    <textarea
                                        id="price-conditions-input"
                                        rows={2}
                                        value={conditions}
                                        disabled={isPending}
                                        onChange={(e) => setConditions(e.target.value)}
                                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>

                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                                {currentOpenForModal &&
                                currentOpenForModal.valid_from === validFrom
                                    ? `Se actualizará el precio actual del ${formatDateEs(
                                          validFrom
                                      )}; los presupuestos ya creados no cambian.`
                                    : currentOpenForModal && prevDay
                                      ? `El precio actual ${formatEur(
                                            Number(currentOpenForModal.amount)
                                        )} se mantiene hasta ${formatDateEs(
                                            prevDay
                                        )}; los presupuestos ya creados no cambian.`
                                      : `Se aplicará desde ${formatDateEs(
                                            validFrom
                                        )}; los presupuestos ya creados no cambian.`}
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setEditService(null)}
                                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending}
                                    className="min-h-[42px] px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
                                >
                                    {isPending && (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    )}
                                    <span>Guardar tarifa</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* End Success Fee Modal */}
            {endTargetService && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="end-bonus-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                >
                    <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3
                                id="end-bonus-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                Quitar bono de éxito · {endTargetService.name}
                            </h3>
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={() => setEndTargetService(null)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {endError && (
                            <div
                                role="alert"
                                className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium"
                            >
                                {endError}
                            </div>
                        )}

                        <form onSubmit={handleEndSuccessFee} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="end-bonus-last-day"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Último día aplicable (inclusive) *
                                </label>
                                <input
                                    id="end-bonus-last-day"
                                    type="date"
                                    required
                                    value={endLastDay}
                                    disabled={isPending}
                                    onChange={(e) => setEndLastDay(e.target.value)}
                                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                                />
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Ejemplo: para dejar de aplicar el bono desde el 1 de
                                    enero, indica el 31 de diciembre.
                                </p>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setEndTargetService(null)}
                                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isPending}
                                    className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
                                >
                                    {isPending && (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    )}
                                    <span>Confirmar cierre</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

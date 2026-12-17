'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    AlertTriangle,
    Edit3,
    Info,
    Loader2,
    Plus,
    Power,
    Trash2,
    X,
} from 'lucide-react';
import type {
    PriceSupplementRow,
    PriceSupplementServiceRow,
    ServiceRow,
    SupplementPricingMode,
} from '@/types/database.types';
import {
    SUPPLEMENT_MODE_LABELS,
    computeWithVat,
    formatEur,
    parseDecimalInput,
    slugifySupplementCode,
} from '@/lib/pricing/admin-schemas';
import {
    deleteSupplementAction,
    saveSupplementAction,
    toggleSupplementActiveAction,
} from '@/lib/pricing/actions';

interface SupplementsTabProps {
    services: Pick<ServiceRow, 'id' | 'slug' | 'name'>[];
    supplements: PriceSupplementRow[];
    supplementLinks: PriceSupplementServiceRow[];
    usedSupplementIds: string[];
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

export function SupplementsTab({
    services,
    supplements,
    supplementLinks,
    usedSupplementIds,
    onNotify,
}: SupplementsTabProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState('');
    const [code, setCode] = useState('');
    const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
    const [description, setDescription] = useState('');
    const [pricingMode, setPricingMode] = useState<SupplementPricingMode>('fixed');
    const [amountText, setAmountText] = useState('');
    const [sortOrder, setSortOrder] = useState('0');
    const [isActive, setIsActive] = useState(true);
    const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
    const [modalError, setModalError] = useState<string | null>(null);

    const usedSet = new Set(usedSupplementIds);
    const serviceById = new Map(services.map((s) => [s.id, s]));

    const openCreateModal = () => {
        onNotify(null);
        setEditingId(null);
        setName('');
        setCode('');
        setCodeManuallyEdited(false);
        setDescription('');
        setPricingMode('fixed');
        setAmountText('');
        setSortOrder(
            String(
                supplements.length > 0
                    ? Math.max(...supplements.map((s) => s.sort_order)) + 10
                    : 10
            )
        );
        setIsActive(true);
        setSelectedServiceIds([]);
        setModalError(null);
        setShowModal(true);
    };

    const openEditModal = (supp: PriceSupplementRow) => {
        onNotify(null);
        const linkedIds = supplementLinks
            .filter((l) => l.supplement_id === supp.id)
            .map((l) => l.service_id);
        setEditingId(supp.id);
        setName(supp.name);
        setCode(supp.code);
        setCodeManuallyEdited(true);
        setDescription(supp.description || '');
        setPricingMode(supp.pricing_mode);
        setAmountText(
            supp.amount !== null && supp.amount !== undefined
                ? String(Number(supp.amount)).replace('.', ',')
                : ''
        );
        setSortOrder(String(supp.sort_order));
        setIsActive(supp.is_active);
        setSelectedServiceIds(linkedIds);
        setModalError(null);
        setShowModal(true);
    };

    const handleNameChange = (nextName: string) => {
        setName(nextName);
        if (!editingId && !codeManuallyEdited) {
            setCode(slugifySupplementCode(nextName));
        }
    };

    const toggleService = (serviceId: string) => {
        setSelectedServiceIds((prev) =>
            prev.includes(serviceId)
                ? prev.filter((id) => id !== serviceId)
                : [...prev, serviceId]
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setModalError(null);

        startTransition(async () => {
            const res = await saveSupplementAction({
                id: editingId,
                code,
                name,
                description,
                pricing_mode: pricingMode,
                amount: pricingMode === 'quote' ? null : amountText,
                sort_order: sortOrder,
                is_active: isActive,
                service_ids: selectedServiceIds,
            });
            if (!res.ok) {
                setModalError(res.error);
                return;
            }
            setShowModal(false);
            onNotify({
                type: 'success',
                text: editingId
                    ? 'Suplemento actualizado correctamente.'
                    : 'Suplemento creado correctamente.',
            });
            router.refresh();
        });
    };

    const handleToggleActive = (supp: PriceSupplementRow) => {
        onNotify(null);
        startTransition(async () => {
            const res = await toggleSupplementActiveAction(
                supp.id,
                !supp.is_active
            );
            if (!res.ok) {
                onNotify({ type: 'error', text: res.error });
                return;
            }
            onNotify({
                type: 'success',
                text: supp.is_active
                    ? 'Suplemento desactivado.'
                    : 'Suplemento activado.',
            });
            router.refresh();
        });
    };

    const handleDelete = (supp: PriceSupplementRow) => {
        onNotify(null);
        startTransition(async () => {
            const res = await deleteSupplementAction(supp.id);
            if (!res.ok) {
                onNotify({ type: 'error', text: res.error });
                return;
            }
            onNotify({ type: 'success', text: 'Suplemento eliminado.' });
            router.refresh();
        });
    };

    const parsedAmount = parseDecimalInput(amountText);

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs sm:text-sm font-medium flex items-center gap-2">
                    <Info className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>
                        Cambiar el importe de un suplemento no modifica presupuestos ya
                        creados.
                    </span>
                </div>

                <button
                    type="button"
                    disabled={isPending}
                    onClick={openCreateModal}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Nuevo suplemento</span>
                </button>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <th className="py-3.5 px-4">Suplemento</th>
                            <th className="py-3.5 px-4">Código</th>
                            <th className="py-3.5 px-4">Modo</th>
                            <th className="py-3.5 px-4">Importe (sin IVA)</th>
                            <th className="py-3.5 px-4">Aplica a</th>
                            <th className="py-3.5 px-4">Estado</th>
                            <th className="py-3.5 px-4 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {supplements.map((supp) => {
                            const linkedServices = supplementLinks
                                .filter((l) => l.supplement_id === supp.id)
                                .map((l) => serviceById.get(l.service_id))
                                .filter(
                                    (s): s is Pick<ServiceRow, 'id' | 'slug' | 'name'> =>
                                        Boolean(s)
                                );
                            const isUsed = usedSet.has(supp.id);

                            return (
                                <tr
                                    key={supp.id}
                                    className={!supp.is_active ? 'opacity-65 bg-slate-50/50' : ''}
                                >
                                    <td className="py-3.5 px-4">
                                        <p className="font-bold text-slate-900">
                                            {supp.name}
                                        </p>
                                        {supp.description && (
                                            <p className="text-xs text-slate-500">
                                                {supp.description}
                                            </p>
                                        )}
                                        <p className="text-[11px] text-slate-400 mt-0.5">
                                            Última modificación:{' '}
                                            {formatUpdatedAt(supp.updated_at)}
                                        </p>
                                    </td>
                                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                                        {supp.code}
                                    </td>
                                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                                        {SUPPLEMENT_MODE_LABELS[supp.pricing_mode]}
                                    </td>
                                    <td className="py-3.5 px-4 text-xs">
                                        {supp.pricing_mode === 'fixed' &&
                                        supp.amount !== null ? (
                                            <div>
                                                <p className="font-bold text-slate-900">
                                                    {formatEur(Number(supp.amount))}
                                                </p>
                                                <p className="text-[11px] text-slate-500">
                                                    {formatEur(
                                                        computeWithVat(
                                                            Number(supp.amount),
                                                            supp.vat_rate
                                                        )
                                                    )}{' '}
                                                    c/IVA
                                                </p>
                                            </div>
                                        ) : (
                                            <span className="text-slate-500">
                                                A medida
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <div className="flex flex-wrap gap-1 max-w-xs">
                                            {linkedServices.length === 0 ? (
                                                <span className="text-xs text-slate-400">
                                                    Ninguno
                                                </span>
                                            ) : (
                                                linkedServices.map((s) => (
                                                    <span
                                                        key={s.id}
                                                        className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200"
                                                    >
                                                        {s.name}
                                                    </span>
                                                ))
                                            )}
                                        </div>
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span
                                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                                                supp.is_active
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                            }`}
                                        >
                                            {supp.is_active ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                        <div className="inline-flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                disabled={isPending}
                                                onClick={() => openEditModal(supp)}
                                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Edit3 className="w-3.5 h-3.5" />
                                                <span>Editar</span>
                                            </button>

                                            <button
                                                type="button"
                                                disabled={isPending}
                                                onClick={() => handleToggleActive(supp)}
                                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Power className="w-3.5 h-3.5" />
                                                <span>
                                                    {supp.is_active
                                                        ? 'Desactivar'
                                                        : 'Activar'}
                                                </span>
                                            </button>

                                            {!isUsed && (
                                                <button
                                                    type="button"
                                                    disabled={isPending}
                                                    onClick={() => handleDelete(supp)}
                                                    title="Eliminar suplemento (no usado en presupuestos)"
                                                    className="p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 cursor-pointer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
                {supplements.map((supp) => {
                    const linkedServices = supplementLinks
                        .filter((l) => l.supplement_id === supp.id)
                        .map((l) => serviceById.get(l.service_id))
                        .filter(
                            (s): s is Pick<ServiceRow, 'id' | 'slug' | 'name'> =>
                                Boolean(s)
                        );
                    const isUsed = usedSet.has(supp.id);

                    return (
                        <div
                            key={supp.id}
                            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-bold text-slate-900 text-sm">
                                        {supp.name}
                                    </p>
                                    <p className="text-[11px] font-mono text-slate-500">
                                        {supp.code}
                                    </p>
                                </div>
                                <span
                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                        supp.is_active
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-slate-100 text-slate-600'
                                    }`}
                                >
                                    {supp.is_active ? 'Activo' : 'Inactivo'}
                                </span>
                            </div>

                            <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-600">
                                    {SUPPLEMENT_MODE_LABELS[supp.pricing_mode]}
                                </span>
                                <span className="font-bold text-slate-900">
                                    {supp.pricing_mode === 'fixed' &&
                                    supp.amount !== null
                                        ? `${formatEur(Number(supp.amount))} + IVA`
                                        : 'A medida'}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-1">
                                {linkedServices.map((s) => (
                                    <span
                                        key={s.id}
                                        className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700"
                                    >
                                        {s.name}
                                    </span>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => openEditModal(supp)}
                                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                                >
                                    Editar
                                </button>
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => handleToggleActive(supp)}
                                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                                >
                                    {supp.is_active ? 'Desactivar' : 'Activar'}
                                </button>
                                {!isUsed && (
                                    <button
                                        type="button"
                                        disabled={isPending}
                                        onClick={() => handleDelete(supp)}
                                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700"
                                    >
                                        Eliminar
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Create / Edit Supplement Modal */}
            {showModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="supplement-modal-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
                >
                    <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 my-8 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3
                                id="supplement-modal-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                {editingId ? 'Editar suplemento' : 'Nuevo suplemento'}
                            </h3>
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={() => setShowModal(false)}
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

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="supp-name"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Nombre *
                                </label>
                                <input
                                    id="supp-name"
                                    type="text"
                                    required
                                    value={name}
                                    disabled={isPending}
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    placeholder="Ej. Desplazamiento fuera de provincia"
                                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="supp-code"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Código *
                                    </label>
                                    <input
                                        id="supp-code"
                                        type="text"
                                        required
                                        value={code}
                                        disabled={Boolean(editingId) || isPending}
                                        onChange={(e) => {
                                            setCodeManuallyEdited(true);
                                            setCode(e.target.value);
                                        }}
                                        placeholder="desplazamiento_provincia"
                                        className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="supp-order"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Orden
                                    </label>
                                    <input
                                        id="supp-order"
                                        type="number"
                                        value={sortOrder}
                                        disabled={isPending}
                                        onChange={(e) => setSortOrder(e.target.value)}
                                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="supp-desc"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Descripción
                                </label>
                                <input
                                    id="supp-desc"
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
                                        htmlFor="supp-mode"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Modo *
                                    </label>
                                    <select
                                        id="supp-mode"
                                        value={pricingMode}
                                        disabled={isPending}
                                        onChange={(e) =>
                                            setPricingMode(
                                                e.target.value as SupplementPricingMode
                                            )
                                        }
                                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="fixed">Importe fijo</option>
                                        <option value="quote">
                                            Presupuesto a medida
                                        </option>
                                    </select>
                                </div>

                                {pricingMode === 'fixed' && (
                                    <div>
                                        <label
                                            htmlFor="supp-amount"
                                            className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                        >
                                            Importe sin IVA (€) *
                                        </label>
                                        <input
                                            id="supp-amount"
                                            type="text"
                                            inputMode="decimal"
                                            required
                                            value={amountText}
                                            disabled={isPending}
                                            onChange={(e) => setAmountText(e.target.value)}
                                            placeholder="100,00"
                                            className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                        <p className="mt-1 text-xs text-indigo-700 font-semibold">
                                            Con IVA (21%):{' '}
                                            {parsedAmount !== null && parsedAmount >= 0
                                                ? formatEur(
                                                      computeWithVat(parsedAmount, 21)
                                                  )
                                                : '—'}
                                        </p>
                                    </div>
                                )}
                            </div>

                            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={isActive}
                                    disabled={isPending}
                                    onChange={(e) => setIsActive(e.target.checked)}
                                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span>Suplemento activo</span>
                            </label>

                            <div>
                                <p className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
                                    Aplica a
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {services.map((svc) => (
                                        <label
                                            key={svc.id}
                                            className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedServiceIds.includes(
                                                    svc.id
                                                )}
                                                disabled={isPending}
                                                onChange={() => toggleService(svc.id)}
                                                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                            />
                                            <span>{svc.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setShowModal(false)}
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
                                    <span>Guardar suplemento</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

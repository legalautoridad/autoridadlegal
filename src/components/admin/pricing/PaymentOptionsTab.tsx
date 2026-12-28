'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
    AlertTriangle,
    Edit3,
    Loader2,
    Plus,
    Power,
    X,
} from 'lucide-react';
import type {
    PaymentOptionKind,
    PaymentOptionRow,
} from '@/types/database.types';
import {
    PAYMENT_KIND_LABELS,
    formatEur,
    slugifySupplementCode,
} from '@/lib/pricing/admin-schemas';
import {
    savePaymentOptionAction,
    togglePaymentOptionActiveAction,
} from '@/lib/pricing/actions';

interface PaymentOptionsTabProps {
    paymentOptions: PaymentOptionRow[];
    cheapestBaseAmount: number;
    onNotify: (toast: { type: 'success' | 'error'; text: string } | null) => void;
}

function buildSplitExample(
    option: PaymentOptionRow,
    cheapestBase: number
): string | null {
    if (
        option.kind !== 'split' ||
        option.first_payment_pct === null ||
        option.second_payment_days === null
    ) {
        return null;
    }
    const pct = Number(option.first_payment_pct);
    const first = Math.round(cheapestBase * (pct / 100) * 100) / 100;
    const second = Math.round((cheapestBase - first) * 100) / 100;
    return `Con ${formatEur(cheapestBase)}: ${formatEur(first)} a la firma + ${formatEur(
        second
    )} a los ${option.second_payment_days} días`;
}

export function PaymentOptionsTab({
    paymentOptions,
    cheapestBaseAmount,
    onNotify,
}: PaymentOptionsTabProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const [showModal, setShowModal] = useState(false);
    const [isNew, setIsNew] = useState(true);
    const [code, setCode] = useState('');
    const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [kind, setKind] = useState<PaymentOptionKind>('full');
    const [firstPaymentPct, setFirstPaymentPct] = useState('100');
    const [secondPaymentDays, setSecondPaymentDays] = useState('');
    const [maxMonths, setMaxMonths] = useState('');
    const [provider, setProvider] = useState('');
    const [sortOrder, setSortOrder] = useState('10');
    const [isActive, setIsActive] = useState(true);
    const [modalError, setModalError] = useState<string | null>(null);

    const openCreateModal = () => {
        onNotify(null);
        setIsNew(true);
        setCode('');
        setCodeManuallyEdited(false);
        setName('');
        setDescription('');
        setKind('full');
        setFirstPaymentPct('100');
        setSecondPaymentDays('');
        setMaxMonths('');
        setProvider('');
        setSortOrder(
            String(
                paymentOptions.length > 0
                    ? Math.max(...paymentOptions.map((p) => p.sort_order)) + 10
                    : 10
            )
        );
        setIsActive(true);
        setModalError(null);
        setShowModal(true);
    };

    const openEditModal = (opt: PaymentOptionRow) => {
        onNotify(null);
        setIsNew(false);
        setCode(opt.code);
        setCodeManuallyEdited(true);
        setName(opt.name);
        setDescription(opt.description || '');
        setKind(opt.kind);
        setFirstPaymentPct(
            opt.first_payment_pct !== null && opt.first_payment_pct !== undefined
                ? String(Number(opt.first_payment_pct)).replace('.', ',')
                : ''
        );
        setSecondPaymentDays(
            opt.second_payment_days !== null && opt.second_payment_days !== undefined
                ? String(opt.second_payment_days)
                : ''
        );
        setMaxMonths(
            opt.max_months !== null && opt.max_months !== undefined
                ? String(opt.max_months)
                : ''
        );
        setProvider(opt.provider || '');
        setSortOrder(String(opt.sort_order));
        setIsActive(opt.is_active);
        setModalError(null);
        setShowModal(true);
    };

    const handleNameChange = (nextName: string) => {
        setName(nextName);
        if (isNew && !codeManuallyEdited) {
            setCode(slugifySupplementCode(nextName));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setModalError(null);

        startTransition(async () => {
            const res = await savePaymentOptionAction({
                isNew,
                code,
                name,
                description,
                kind,
                first_payment_pct:
                    kind === 'financing' ? null : firstPaymentPct || null,
                second_payment_days:
                    kind === 'split' ? secondPaymentDays || null : null,
                max_months: kind === 'financing' ? maxMonths || null : null,
                provider,
                is_active: isActive,
                sort_order: sortOrder,
            });

            if (!res.ok) {
                setModalError(res.error);
                return;
            }
            setShowModal(false);
            onNotify({
                type: 'success',
                text: isNew
                    ? 'Forma de pago creada correctamente.'
                    : 'Forma de pago actualizada.',
            });
            router.refresh();
        });
    };

    const handleToggleActive = (opt: PaymentOptionRow) => {
        onNotify(null);
        startTransition(async () => {
            const res = await togglePaymentOptionActiveAction(
                opt.code,
                !opt.is_active
            );
            if (!res.ok) {
                onNotify({ type: 'error', text: res.error });
                return;
            }
            onNotify({
                type: 'success',
                text: opt.is_active
                    ? 'Forma de pago desactivada.'
                    : 'Forma de pago activada.',
            });
            router.refresh();
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <button
                    type="button"
                    disabled={isPending}
                    onClick={openCreateModal}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Nueva forma de pago</span>
                </button>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <th className="py-3.5 px-4">Nombre</th>
                            <th className="py-3.5 px-4">Tipo</th>
                            <th className="py-3.5 px-4">% primer pago</th>
                            <th className="py-3.5 px-4">Días 2.º pago</th>
                            <th className="py-3.5 px-4">Máx. meses</th>
                            <th className="py-3.5 px-4">Proveedor</th>
                            <th className="py-3.5 px-4">Estado</th>
                            <th className="py-3.5 px-4 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {paymentOptions.map((opt) => {
                            const splitExample = buildSplitExample(
                                opt,
                                cheapestBaseAmount
                            );
                            return (
                                <tr
                                    key={opt.code}
                                    className={!opt.is_active ? 'opacity-65 bg-slate-50/50' : ''}
                                >
                                    <td className="py-3.5 px-4">
                                        <p className="font-bold text-slate-900">
                                            {opt.name}
                                        </p>
                                        {opt.description && (
                                            <p className="text-xs text-slate-500">
                                                {opt.description}
                                            </p>
                                        )}
                                        {splitExample && (
                                            <p className="text-xs text-indigo-700 font-medium mt-1">
                                                Ejemplo: {splitExample}
                                            </p>
                                        )}
                                    </td>
                                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                                        {PAYMENT_KIND_LABELS[opt.kind]}
                                    </td>
                                    <td className="py-3.5 px-4 text-xs text-slate-700">
                                        {opt.first_payment_pct !== null
                                            ? `${opt.first_payment_pct}%`
                                            : '—'}
                                    </td>
                                    <td className="py-3.5 px-4 text-xs text-slate-700">
                                        {opt.second_payment_days !== null
                                            ? `${opt.second_payment_days} días`
                                            : '—'}
                                    </td>
                                    <td className="py-3.5 px-4 text-xs text-slate-700">
                                        {opt.max_months !== null
                                            ? `${opt.max_months} meses`
                                            : '—'}
                                    </td>
                                    <td className="py-3.5 px-4 text-xs text-slate-700">
                                        {opt.provider || '—'}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span
                                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                                                opt.is_active
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                            }`}
                                        >
                                            {opt.is_active ? 'Activa' : 'Inactiva'}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                        <div className="inline-flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                disabled={isPending}
                                                onClick={() => openEditModal(opt)}
                                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Edit3 className="w-3.5 h-3.5" />
                                                <span>Editar</span>
                                            </button>
                                            <button
                                                type="button"
                                                disabled={isPending}
                                                onClick={() => handleToggleActive(opt)}
                                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Power className="w-3.5 h-3.5" />
                                                <span>
                                                    {opt.is_active
                                                        ? 'Desactivar'
                                                        : 'Activar'}
                                                </span>
                                            </button>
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
                {paymentOptions.map((opt) => {
                    const splitExample = buildSplitExample(opt, cheapestBaseAmount);
                    return (
                        <div
                            key={opt.code}
                            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-bold text-slate-900 text-sm">
                                        {opt.name}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {PAYMENT_KIND_LABELS[opt.kind]}
                                        {opt.provider ? ` · ${opt.provider}` : ''}
                                    </p>
                                </div>
                                <span
                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                        opt.is_active
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-slate-100 text-slate-600'
                                    }`}
                                >
                                    {opt.is_active ? 'Activa' : 'Inactiva'}
                                </span>
                            </div>

                            {splitExample && (
                                <p className="text-xs text-indigo-700 font-medium bg-indigo-50 p-2 rounded-lg">
                                    {splitExample}
                                </p>
                            )}

                            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => openEditModal(opt)}
                                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                                >
                                    Editar
                                </button>
                                <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => handleToggleActive(opt)}
                                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                                >
                                    {opt.is_active ? 'Desactivar' : 'Activar'}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Create / Edit Payment Option Modal */}
            {showModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="payment-modal-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
                >
                    <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 my-8 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3
                                id="payment-modal-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                {isNew ? 'Nueva forma de pago' : 'Editar forma de pago'}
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
                                    htmlFor="pay-name"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Nombre *
                                </label>
                                <input
                                    id="pay-name"
                                    type="text"
                                    required
                                    value={name}
                                    disabled={isPending}
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="pay-code"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Código *
                                    </label>
                                    <input
                                        id="pay-code"
                                        type="text"
                                        required
                                        value={code}
                                        disabled={!isNew || isPending}
                                        onChange={(e) => {
                                            setCodeManuallyEdited(true);
                                            setCode(e.target.value);
                                        }}
                                        className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="pay-kind"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Tipo *
                                    </label>
                                    <select
                                        id="pay-kind"
                                        value={kind}
                                        disabled={isPending}
                                        onChange={(e) =>
                                            setKind(e.target.value as PaymentOptionKind)
                                        }
                                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="full">Pago íntegro</option>
                                        <option value="split">Pago fraccionado</option>
                                        <option value="financing">Financiación</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="pay-desc"
                                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                >
                                    Descripción
                                </label>
                                <input
                                    id="pay-desc"
                                    type="text"
                                    value={description}
                                    disabled={isPending}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {kind !== 'financing' && (
                                    <div>
                                        <label
                                            htmlFor="pay-pct"
                                            className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                        >
                                            % primer pago
                                        </label>
                                        <input
                                            id="pay-pct"
                                            type="text"
                                            inputMode="decimal"
                                            value={firstPaymentPct}
                                            disabled={isPending}
                                            onChange={(e) =>
                                                setFirstPaymentPct(e.target.value)
                                            }
                                            placeholder="60"
                                            className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                )}

                                {kind === 'split' && (
                                    <div>
                                        <label
                                            htmlFor="pay-days"
                                            className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                        >
                                            Días hasta 2.º pago *
                                        </label>
                                        <input
                                            id="pay-days"
                                            type="number"
                                            min="1"
                                            required
                                            value={secondPaymentDays}
                                            disabled={isPending}
                                            onChange={(e) =>
                                                setSecondPaymentDays(e.target.value)
                                            }
                                            placeholder="30"
                                            className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                )}

                                {kind === 'financing' && (
                                    <div>
                                        <label
                                            htmlFor="pay-months"
                                            className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                        >
                                            Máximo meses *
                                        </label>
                                        <input
                                            id="pay-months"
                                            type="number"
                                            min="1"
                                            required
                                            value={maxMonths}
                                            disabled={isPending}
                                            onChange={(e) =>
                                                setMaxMonths(e.target.value)
                                            }
                                            placeholder="12"
                                            className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                )}

                                <div>
                                    <label
                                        htmlFor="pay-provider"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Proveedor
                                    </label>
                                    <input
                                        id="pay-provider"
                                        type="text"
                                        value={provider}
                                        disabled={isPending}
                                        onChange={(e) => setProvider(e.target.value)}
                                        placeholder="Klarna / Stripe"
                                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="pay-order"
                                        className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                                    >
                                        Orden
                                    </label>
                                    <input
                                        id="pay-order"
                                        type="number"
                                        value={sortOrder}
                                        disabled={isPending}
                                        onChange={(e) => setSortOrder(e.target.value)}
                                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={isActive}
                                    disabled={isPending}
                                    onChange={(e) => setIsActive(e.target.checked)}
                                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span>Forma de pago activa</span>
                            </label>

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
                                    <span>Guardar</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

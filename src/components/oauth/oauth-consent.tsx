'use client';

import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    useOAuthConsent,
    type OAuthConsentDecision,
} from '@/hooks/use-oauth-consent';

const getInitial = (value: string) =>
    value.trim().charAt(0).toUpperCase() || '?';

interface ConsentCardShellProps extends React.ComponentPropsWithoutRef<'div'> {
    clientName: string;
    productName: string;
    title: string;
    description: string;
}

function ConsentCardShell({
    clientName,
    productName,
    title,
    description,
    className,
    children,
    ...props
}: ConsentCardShellProps) {
    return (
        <div className={cn('flex flex-col gap-6', className)} {...props}>
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden relative">
                <div className="absolute top-0 left-0 w-full h-1 bg-indigo-600" />
                <div className="p-8 space-y-6">
                    <div className="flex flex-col items-center text-center space-y-4">
                        <div
                            className="flex items-center justify-center"
                            aria-label={`${clientName} conectando con ${productName}`}
                        >
                            <div className="flex size-12 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-900 font-bold text-base">
                                {getInitial(clientName)}
                            </div>
                            <div
                                className="h-px w-8 bg-slate-300"
                                aria-hidden="true"
                            />
                            <div className="flex size-12 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold text-base">
                                {getInitial(productName)}
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                                {title}
                            </h1>
                            <p className="text-sm text-slate-500">
                                {description}
                            </p>
                        </div>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}

export interface OAuthConsentCardProps
    extends React.ComponentPropsWithoutRef<'div'> {
    clientName: string;
    clientUri?: string | null;
    productName?: string;
    redirectUri?: string | null;
    email: string;
    scopes?: string[];
    error?: string | null;
    decision?: OAuthConsentDecision | null;
    onApprove?: () => void;
    onDeny?: () => void;
}

export function OAuthConsentCard({
    clientName,
    clientUri = null,
    productName = 'Autoridad Legal CRM',
    redirectUri = null,
    email,
    scopes = [],
    error = null,
    decision = null,
    onApprove,
    onDeny,
    ...props
}: OAuthConsentCardProps) {
    return (
        <ConsentCardShell
            clientName={clientName}
            productName={productName}
            title={`Autorizar a ${clientName}`}
            description={`Revisa a qué tendrá acceso esta aplicación en ${productName}.`}
            {...props}
        >
            <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 text-sm bg-slate-50/50">
                <div className="flex items-center justify-between gap-6 p-4">
                    <dt className="text-slate-500 shrink-0">Aplicación</dt>
                    <dd className="min-w-0 break-all text-right font-semibold text-slate-900">
                        {clientName}
                    </dd>
                </div>
                {clientUri && (
                    <div className="flex items-center justify-between gap-6 p-4">
                        <dt className="text-slate-500 shrink-0">Sitio web</dt>
                        <dd className="min-w-0 break-all text-right font-medium text-slate-700">
                            {clientUri}
                        </dd>
                    </div>
                )}
                {redirectUri && (
                    <div className="flex items-center justify-between gap-6 p-4">
                        <dt className="text-slate-500 shrink-0">Redirige a</dt>
                        <dd className="min-w-0 break-all text-right font-medium text-slate-700">
                            {redirectUri}
                        </dd>
                    </div>
                )}
                <div className="flex items-center justify-between gap-6 p-4">
                    <dt className="text-slate-500 shrink-0">
                        Sesión iniciada como
                    </dt>
                    <dd className="min-w-0 break-all text-right font-medium text-slate-900">
                        {email}
                    </dd>
                </div>
                {scopes.length > 0 && (
                    <div className="flex items-center justify-between gap-6 p-4">
                        <dt className="text-slate-500 shrink-0">Permisos</dt>
                        <dd className="min-w-0 break-all text-right font-medium text-slate-700">
                            {scopes.join(', ')}
                        </dd>
                    </div>
                )}
            </dl>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-100 flex gap-3 items-start">
                <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 leading-relaxed">
                    Concede acceso únicamente si reconoces esta aplicación. Solo
                    podrá actuar en tu nombre dentro de los permisos solicitados
                    y del acceso que ya tienes en {productName}.
                </p>
            </div>

            {error && (
                <div
                    role="alert"
                    className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100"
                >
                    {error}
                </div>
            )}

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end pt-1">
                <button
                    type="button"
                    disabled={decision !== null}
                    onClick={onDeny}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                    {decision === 'deny' ? 'Denegando...' : 'Denegar'}
                </button>
                <button
                    type="button"
                    disabled={decision !== null}
                    onClick={onApprove}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                    {decision === 'approve'
                        ? 'Autorizando...'
                        : 'Autorizar acceso'}
                </button>
            </div>
        </ConsentCardShell>
    );
}

interface OAuthConsentProps extends React.ComponentPropsWithoutRef<'div'> {
    authorizationId?: string | null;
    signInPath?: string;
    productName?: string;
}

export function OAuthConsent({
    authorizationId,
    signInPath = '/admin/login',
    productName = 'Autoridad Legal CRM',
    ...props
}: OAuthConsentProps) {
    const { details, redirectUri, email, error, isLoading, decision, approve, deny } =
        useOAuthConsent({
            authorizationId,
            signInPath,
        });

    if (isLoading || !details || !email) {
        return (
            <ConsentCardShell
                clientName="Aplicación OAuth"
                productName={productName}
                title={`Autorización en ${productName}`}
                description="Verificando la solicitud de acceso."
                {...props}
            >
                {isLoading ? (
                    <p
                        role="status"
                        className="text-sm text-slate-500 text-center py-4"
                    >
                        Cargando solicitud de autorización...
                    </p>
                ) : (
                    <div
                        role="alert"
                        className="p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100"
                    >
                        {error ??
                            'No se pudo cargar la solicitud de autorización. Vuelve a iniciar el proceso desde tu cliente OAuth.'}
                    </div>
                )}
            </ConsentCardShell>
        );
    }

    const clientName = details.client?.name?.trim() || 'Aplicación OAuth';
    const scopes = (details.scope ?? '').split(' ').filter(Boolean);

    return (
        <OAuthConsentCard
            clientName={clientName}
            clientUri={details.client?.uri || null}
            productName={productName}
            redirectUri={redirectUri}
            email={email}
            scopes={scopes}
            error={error}
            decision={decision}
            onApprove={() => void approve()}
            onDeny={() => void deny()}
            {...props}
        />
    );
}

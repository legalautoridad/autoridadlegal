import { isAuthSessionMissingError } from '@supabase/supabase-js';
import type { OAuthAuthorizationDetails } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { safeNextPath } from '@/lib/safe-next-path';
import { createClient } from '@/lib/supabase/client';

export type OAuthConsentDecision = 'approve' | 'deny';

export interface UseOAuthConsentOptions {
    authorizationId?: string | null;
    signInPath?: string;
}

const withNextParam = (path: string, next: string) => {
    const url = new URL(path, window.location.origin);
    const searchParams = new URLSearchParams(url.search);
    searchParams.set('next', next);
    url.search = searchParams.toString();
    return `${url.pathname}${url.search}${url.hash}`;
};

export function useOAuthConsent({
    authorizationId,
    signInPath = '/admin/login',
}: UseOAuthConsentOptions) {
    const [details, setDetails] = useState<OAuthAuthorizationDetails | null>(
        null
    );
    const [fallbackEmail, setFallbackEmail] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [decision, setDecision] = useState<OAuthConsentDecision | null>(null);
    const isDeciding = useRef(false);

    useEffect(() => {
        let active = true;

        const loadAuthorization = async () => {
            setIsLoading(true);
            setError(null);
            setDetails(null);
            setFallbackEmail(null);
            setDecision(null);

            if (!authorizationId) {
                setError(
                    'Esta página necesita un parámetro authorization_id. Vuelve a iniciar el proceso desde tu cliente OAuth.'
                );
                setIsLoading(false);
                return;
            }

            const supabase = createClient();
            const {
                data: { user },
                error: userError,
            } = await supabase.auth.getUser();

            if (userError && !isAuthSessionMissingError(userError)) {
                if (active) {
                    setError(userError.message);
                    setIsLoading(false);
                }
                return;
            }

            if (!user) {
                const next = `${window.location.pathname}${window.location.search}`;
                if (active) {
                    window.location.replace(
                        withNextParam(safeNextPath(signInPath, '/admin/login'), next)
                    );
                }
                return;
            }

            if (active) {
                setFallbackEmail(user.email ?? null);
            }

            const { data, error: detailsError } =
                await supabase.auth.oauth.getAuthorizationDetails(authorizationId);

            if (detailsError) {
                if (active) {
                    setError(detailsError.message);
                    setIsLoading(false);
                }
                return;
            }

            if (active) {
                setDetails(data);
                setIsLoading(false);
            }
        };

        void loadAuthorization();
        return () => {
            active = false;
        };
    }, [authorizationId, signInPath]);

    const decide = useCallback(
        async (action: OAuthConsentDecision) => {
            if (!authorizationId || isDeciding.current) return;

            isDeciding.current = true;
            setDecision(action);
            setError(null);

            const supabase = createClient();
            const result =
                action === 'approve'
                    ? await supabase.auth.oauth.approveAuthorization(
                          authorizationId,
                          { skipBrowserRedirect: true }
                      )
                    : await supabase.auth.oauth.denyAuthorization(
                          authorizationId,
                          { skipBrowserRedirect: true }
                      );

            if (result.error) {
                setError(result.error.message);
                setDecision(null);
                isDeciding.current = false;
                return;
            }

            if (!result.data?.redirect_url) {
                setError(
                    'El servidor no devolvió ninguna URL de redirección. Vuelve a iniciar el proceso desde tu cliente OAuth.'
                );
                setDecision(null);
                isDeciding.current = false;
                return;
            }

            window.location.assign(result.data.redirect_url);
        },
        [authorizationId]
    );

    const rawDetails = details as (OAuthAuthorizationDetails & {
        redirect_uri?: unknown;
    }) | null;
    const redirectUri = rawDetails
        ? (typeof rawDetails.redirect_uri === 'string'
              ? rawDetails.redirect_uri
              : rawDetails.redirect_url) ?? null
        : null;

    return {
        details,
        redirectUri,
        email: details?.user?.email ?? fallbackEmail ?? null,
        error,
        isLoading,
        decision,
        approve: () => decide('approve'),
        deny: () => decide('deny'),
    };
}

export type { OAuthAuthorizationDetails };

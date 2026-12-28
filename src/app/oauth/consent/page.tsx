import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { OAuthConsent } from '@/components/oauth/oauth-consent';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
    title: 'Autorizar acceso | Autoridad Legal CRM',
    robots: {
        index: false,
        follow: false,
    },
};

export default async function ConsentPage({
    searchParams,
}: {
    searchParams: Promise<{ authorization_id?: string }>;
}) {
    const { authorization_id } = await searchParams;

    if (authorization_id) {
        const supabase = await createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            const next = `/oauth/consent?authorization_id=${encodeURIComponent(
                authorization_id
            )}`;
            redirect(`/admin/login?next=${encodeURIComponent(next)}`);
        }
    }

    return (
        <main className="min-h-svh bg-slate-50 flex items-center justify-center p-6 md:p-10">
            <OAuthConsent
                className="w-full max-w-lg"
                authorizationId={authorization_id}
                signInPath="/admin/login"
                productName="Autoridad Legal CRM"
            />
        </main>
    );
}

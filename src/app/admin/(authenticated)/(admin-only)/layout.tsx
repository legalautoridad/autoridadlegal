import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export default async function AdminOnlyLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    const { data: adminRow } = user
        ? await supabase
              .from('users')
              .select('role')
              .eq('id', user.id)
              .maybeSingle()
        : { data: null };

    const isAdmin = adminRow?.role === 'ADMIN' || adminRow?.role === 'SUPERADMIN';

    if (!isAdmin) {
        return (
            <div className="py-16 px-4 flex items-center justify-center">
                <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                        <ShieldAlert className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                            Error 403
                        </p>
                        <h1 className="text-xl font-bold text-slate-900">
                            Sección solo para administradores
                        </h1>
                        <p className="text-sm text-slate-600">
                            No tienes permisos para acceder a esta sección de configuración.
                        </p>
                    </div>
                    <Link
                        href="/admin"
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm inline-flex items-center justify-center"
                    >
                        Volver al panel
                    </Link>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}

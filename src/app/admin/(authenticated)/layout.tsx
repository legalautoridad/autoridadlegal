import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { logoutAdmin } from '@/lib/actions/auth';
import { AdminHeader, type AdminHeaderRole } from '@/components/admin/AdminHeader';

export default async function AuthenticatedAdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect('/admin/login');
    }

    const [{ data: adminRow }, { data: lawyerRow }] = await Promise.all([
        supabase
            .from('users')
            .select('role, email')
            .eq('id', user.id)
            .maybeSingle(),
        supabase
            .from('lawyer_members')
            .select('is_active, full_name, email')
            .eq('id', user.id)
            .maybeSingle(),
    ]);

    const isAdmin = adminRow?.role === 'ADMIN' || adminRow?.role === 'SUPERADMIN';
    const isActiveLawyer = Boolean(lawyerRow?.is_active);

    if (!isAdmin && !isActiveLawyer) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-5">
                    <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center mx-auto">
                        <ShieldAlert className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-red-600">
                            Error 403
                        </p>
                        <h1 className="text-2xl font-bold text-slate-900">
                            Acceso denegado
                        </h1>
                        <p className="text-sm text-slate-600">
                            Tu cuenta no tiene permisos de administrador ni de abogado activo
                            para acceder al panel.
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
                        <Link
                            href="/"
                            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm inline-flex items-center justify-center"
                        >
                            Ir a la web
                        </Link>
                        <form action={logoutAdmin}>
                            <button
                                type="submit"
                                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm cursor-pointer"
                            >
                                Cerrar sesión
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        );
    }

    const role: AdminHeaderRole = isAdmin ? 'admin' : 'lawyer';
    const userName =
        lawyerRow?.full_name?.trim() ||
        adminRow?.email ||
        lawyerRow?.email ||
        user.email ||
        (isAdmin ? 'Administrador' : 'Abogado');

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <AdminHeader
                role={role}
                user={{
                    name: userName,
                    email: user.email || adminRow?.email || lawyerRow?.email || undefined,
                }}
            />
            <main className="flex-1">{children}</main>
        </div>
    );
}

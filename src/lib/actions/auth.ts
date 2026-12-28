'use server';

import { createClient } from '@/lib/supabase/server';
import { safeNextPath } from '@/lib/safe-next-path';
import { redirect } from 'next/navigation';

export async function memberLogin(formData: FormData) {
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) {
        return { error: 'Credenciales inválidas.' };
    }

    const { data: { user: authUser } } = await supabase.auth.getUser();
    const { data: member } = await supabase
        .from('lawyer_members')
        .select('id')
        .eq('id', authUser?.id)
        .maybeSingle();

    if (!member) {
        await supabase.auth.signOut();
        return { error: 'No tienes permisos de acceso al panel de especialistas.' };
    }

    return redirect('/lawyer/dashboard');
}

export async function adminLogin(formData: FormData) {
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) {
        return { error: 'Credenciales inválidas.' };
    }

    // Verify they are an admin or an active lawyer (matching /admin layout access)
    const { data: { user: authUser } } = await supabase.auth.getUser();
    const [{ data: admin }, { data: lawyer }] = await Promise.all([
        supabase
            .from('users')
            .select('role')
            .eq('id', authUser?.id)
            .maybeSingle(),
        supabase
            .from('lawyer_members')
            .select('is_active')
            .eq('id', authUser?.id)
            .maybeSingle(),
    ]);

    const isAdmin = admin?.role === 'ADMIN' || admin?.role === 'SUPERADMIN';
    const isActiveLawyer = Boolean(lawyer?.is_active);

    if (!isAdmin && !isActiveLawyer) {
        await supabase.auth.signOut();
        return { error: 'Acceso denegado. Este panel es solo para personal autorizado.' };
    }

    const rawNext = formData.get('next');
    const redirectTo = safeNextPath(
        typeof rawNext === 'string' ? rawNext : null,
        '/admin'
    );

    return redirect(redirectTo);
}

export async function login(formData: FormData) {
    // Keep for backwards compatibility or generic use
    return memberLogin(formData);
}

export async function logoutAdmin() {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return redirect('/admin/login');
}

export async function logoutLawyer() {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return redirect('/login');
}

'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { PRICING_CACHE_TAG } from '@/lib/pricing/config';
import { createClient } from '@/lib/supabase/server';
import {
    endServicePriceSchema,
    mapPricingPostgresError,
    savePaymentOptionSchema,
    saveSupplementSchema,
    setServicePriceSchema,
    type EndServicePriceInput,
    type SavePaymentOptionInput,
    type SaveSupplementInput,
    type SetServicePriceInput,
} from '@/lib/pricing/admin-schemas';

export type PricingActionResult<T = null> =
    | { ok: true; data: T }
    | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

async function requirePlatformAdmin() {
    const supabase = await createClient();
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return { error: 'No tienes permiso' as const, supabase: null };
    }

    const { data: adminRow } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

    const isAdmin = adminRow?.role === 'ADMIN' || adminRow?.role === 'SUPERADMIN';
    if (!isAdmin) {
        return { error: 'No tienes permiso' as const, supabase: null };
    }

    return { error: null, supabase };
}

function revalidatePricingRoutes() {
    revalidateTag(PRICING_CACHE_TAG, 'max');
    revalidatePath('/admin/precios');
    revalidatePath('/');
    revalidatePath('/honorarios');
    revalidatePath('/alcoholemia');
    revalidatePath('/drogas');
    revalidatePath('/velocidad');
    revalidatePath('/sin-carnet');
    revalidatePath('/profesionales');
    revalidatePath('/defensa-puntos-carnet');
    revalidatePath('/llms.txt');
    revalidatePath('/llms-full.txt');
}

export async function setServicePriceAction(
    input: SetServicePriceInput
): Promise<PricingActionResult<{ priceId: string }>> {
    const auth = await requirePlatformAdmin();
    if (auth.error || !auth.supabase) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = setServicePriceSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const d = parsed.data;
    const { data, error } = await auth.supabase.rpc('set_service_price', {
        p_service_id: d.serviceId,
        p_price_kind: d.priceKind,
        p_amount: d.amount,
        p_valid_from: d.validFrom,
        p_name: d.name,
        p_description: d.description,
        p_includes: d.includes,
        p_conditions: d.conditions,
    });

    if (error) {
        console.error('[PRICING] set_service_price error:', error);
        return { ok: false, error: mapPricingPostgresError(error, 'price') };
    }

    revalidatePricingRoutes();
    return { ok: true, data: { priceId: String(data) } };
}

export async function endServicePriceAction(
    input: EndServicePriceInput
): Promise<PricingActionResult> {
    const auth = await requirePlatformAdmin();
    if (auth.error || !auth.supabase) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = endServicePriceSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos no válidos',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const { error } = await auth.supabase.rpc('end_service_price', {
        p_service_id: parsed.data.serviceId,
        p_price_kind: parsed.data.priceKind,
        p_last_day: parsed.data.lastDay,
    });

    if (error) {
        console.error('[PRICING] end_service_price error:', error);
        return { ok: false, error: mapPricingPostgresError(error, 'price') };
    }

    revalidatePricingRoutes();
    return { ok: true, data: null };
}

export async function saveSupplementAction(
    input: SaveSupplementInput
): Promise<PricingActionResult<{ supplementId: string }>> {
    const auth = await requirePlatformAdmin();
    if (auth.error || !auth.supabase) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = saveSupplementSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Revisa los campos del suplemento',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const d = parsed.data;
    const supabase = auth.supabase;
    const uniqueServiceIds = Array.from(new Set(d.service_ids));
    const nowIso = new Date().toISOString();

    if (!d.id) {
        const { data: inserted, error: insertError } = await supabase
            .from('price_supplements')
            .insert({
                code: d.code,
                name: d.name,
                description: d.description,
                pricing_mode: d.pricing_mode,
                amount: d.amount,
                sort_order: d.sort_order,
                is_active: d.is_active,
                source: 'admin',
                updated_at: nowIso,
            })
            .select('id')
            .single();

        if (insertError || !inserted) {
            console.error('[PRICING] insert supplement error:', insertError);
            return {
                ok: false,
                error: mapPricingPostgresError(insertError, 'supplement'),
            };
        }

        if (uniqueServiceIds.length > 0) {
            const { error: linkError } = await supabase
                .from('price_supplement_services')
                .insert(
                    uniqueServiceIds.map((serviceId) => ({
                        supplement_id: inserted.id,
                        service_id: serviceId,
                    }))
                );

            if (linkError) {
                console.error('[PRICING] insert supplement links error:', linkError);
                // Roll back the created supplement so partial data isn't left behind
                await supabase
                    .from('price_supplements')
                    .delete()
                    .eq('id', inserted.id);
                return {
                    ok: false,
                    error: mapPricingPostgresError(linkError, 'supplement'),
                };
            }
        }

        revalidatePricingRoutes();
        return { ok: true, data: { supplementId: inserted.id } };
    }

    // Update existing supplement (code is immutable after creation)
    const { data: existingLinks } = await supabase
        .from('price_supplement_services')
        .select('service_id')
        .eq('supplement_id', d.id);

    const prevIds = (existingLinks || []).map((r) => r.service_id);
    const toRemove = prevIds.filter((sid) => !uniqueServiceIds.includes(sid));
    const toAdd = uniqueServiceIds.filter((sid) => !prevIds.includes(sid));

    const { error: updateError } = await supabase
        .from('price_supplements')
        .update({
            name: d.name,
            description: d.description,
            pricing_mode: d.pricing_mode,
            amount: d.amount,
            sort_order: d.sort_order,
            is_active: d.is_active,
            updated_at: nowIso,
        })
        .eq('id', d.id);

    if (updateError) {
        console.error('[PRICING] update supplement error:', updateError);
        return {
            ok: false,
            error: mapPricingPostgresError(updateError, 'supplement'),
        };
    }

    if (toRemove.length > 0) {
        const { error: delError } = await supabase
            .from('price_supplement_services')
            .delete()
            .eq('supplement_id', d.id)
            .in('service_id', toRemove);

        if (delError) {
            console.error('[PRICING] delete supplement links error:', delError);
            return {
                ok: false,
                error: mapPricingPostgresError(delError, 'supplement'),
            };
        }
    }

    if (toAdd.length > 0) {
        const { error: addError } = await supabase
            .from('price_supplement_services')
            .insert(
                toAdd.map((serviceId) => ({
                    supplement_id: d.id!,
                    service_id: serviceId,
                }))
            );

        if (addError) {
            console.error('[PRICING] add supplement links error:', addError);
            if (toRemove.length > 0) {
                await supabase
                    .from('price_supplement_services')
                    .insert(
                        toRemove.map((serviceId) => ({
                            supplement_id: d.id!,
                            service_id: serviceId,
                        }))
                    );
            }
            return {
                ok: false,
                error: mapPricingPostgresError(addError, 'supplement'),
            };
        }
    }

    revalidatePricingRoutes();
    return { ok: true, data: { supplementId: d.id } };
}

export async function toggleSupplementActiveAction(
    id: string,
    isActive: boolean
): Promise<PricingActionResult> {
    const auth = await requirePlatformAdmin();
    if (auth.error || !auth.supabase) {
        return { ok: false, error: 'No tienes permiso' };
    }

    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
        return { ok: false, error: 'Suplemento no válido' };
    }

    const { error } = await auth.supabase
        .from('price_supplements')
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq('id', id);

    if (error) {
        console.error('[PRICING] toggle supplement active error:', error);
        return { ok: false, error: mapPricingPostgresError(error, 'supplement') };
    }

    revalidatePricingRoutes();
    return { ok: true, data: null };
}

export async function deleteSupplementAction(
    id: string
): Promise<PricingActionResult> {
    const auth = await requirePlatformAdmin();
    if (auth.error || !auth.supabase) {
        return { ok: false, error: 'No tienes permiso' };
    }

    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
        return { ok: false, error: 'Suplemento no válido' };
    }

    const { count, error: countError } = await auth.supabase
        .from('case_quote_items')
        .select('id', { count: 'exact', head: true })
        .eq('supplement_id', id);

    if (countError) {
        console.error('[PRICING] check supplement usage error:', countError);
        return {
            ok: false,
            error: mapPricingPostgresError(countError, 'supplement'),
        };
    }

    if ((count ?? 0) > 0) {
        return {
            ok: false,
            error: 'Este suplemento ya se ha usado en presupuestos. Desactívalo en lugar de eliminarlo.',
        };
    }

    const { error: deleteError } = await auth.supabase
        .from('price_supplements')
        .delete()
        .eq('id', id);

    if (deleteError) {
        console.error('[PRICING] delete supplement error:', deleteError);
        return {
            ok: false,
            error: mapPricingPostgresError(deleteError, 'supplement'),
        };
    }

    revalidatePricingRoutes();
    return { ok: true, data: null };
}

export async function savePaymentOptionAction(
    input: SavePaymentOptionInput
): Promise<PricingActionResult<{ code: string }>> {
    const auth = await requirePlatformAdmin();
    if (auth.error || !auth.supabase) {
        return { ok: false, error: 'No tienes permiso' };
    }

    const parsed = savePaymentOptionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: parsed.error.issues[0]?.message || 'Revisa los campos de la forma de pago',
            fieldErrors: parsed.error.flatten().fieldErrors,
        };
    }

    const d = parsed.data;
    const payload = {
        name: d.name,
        description: d.description,
        kind: d.kind,
        first_payment_pct: d.kind === 'financing' ? null : d.first_payment_pct,
        second_payment_days: d.kind === 'split' ? d.second_payment_days : null,
        max_months: d.kind === 'financing' ? d.max_months : null,
        provider: d.provider,
        is_active: d.is_active,
        sort_order: d.sort_order,
    };

    if (d.isNew) {
        const { error } = await auth.supabase
            .from('payment_options')
            .insert({ code: d.code, ...payload });
        if (error) {
            console.error('[PRICING] insert payment_option error:', error);
            return { ok: false, error: mapPricingPostgresError(error, 'payment') };
        }
    } else {
        const { error } = await auth.supabase
            .from('payment_options')
            .update(payload)
            .eq('code', d.code);
        if (error) {
            console.error('[PRICING] update payment_option error:', error);
            return { ok: false, error: mapPricingPostgresError(error, 'payment') };
        }
    }

    revalidatePricingRoutes();
    return { ok: true, data: { code: d.code } };
}

export async function togglePaymentOptionActiveAction(
    code: string,
    isActive: boolean
): Promise<PricingActionResult> {
    const auth = await requirePlatformAdmin();
    if (auth.error || !auth.supabase) {
        return { ok: false, error: 'No tienes permiso' };
    }

    if (!code || !/^[a-z0-9_]{1,64}$/i.test(code)) {
        return { ok: false, error: 'Forma de pago no válida' };
    }

    const { error } = await auth.supabase
        .from('payment_options')
        .update({ is_active: isActive })
        .eq('code', code);

    if (error) {
        console.error('[PRICING] toggle payment_option active error:', error);
        return { ok: false, error: mapPricingPostgresError(error, 'payment') };
    }

    revalidatePricingRoutes();
    return { ok: true, data: null };
}

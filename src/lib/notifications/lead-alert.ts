import { createClient } from '@supabase/supabase-js';
import { sendWhatsAppMessage } from '@/lib/whatsapp/wasender';
import type { ConversationItem } from '@/lib/whatsapp/triage-machine';

export type LeadAlertReason = 'new_lead' | 'triage_complete';

export interface LeadAlertRecord {
    id: string;
    name?: string | null;
    phone?: string | null;
    incident_type?: string | null;
    city?: string | null;
    concerns?: string | null;
    conversation?: ConversationItem[] | unknown;
    alerted_at?: string | null;
    triage_alerted_at?: string | null;
}

const MEDIA_MESSAGE_TYPES = new Set(['audio', 'image', 'document', 'video', 'sticker', 'other']);

function getSupabaseAdmin() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
        throw new Error('Missing Supabase server configuration');
    }

    return createClient(supabaseUrl, serviceRoleKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    });
}

function truncateText(text: string, maxLength = 200): string {
    const normalized = text.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) return normalized;
    return `${normalized.slice(0, maxLength - 1)}…`;
}

function normalizeE164(phone?: string | null): { e164: string; digits: string } {
    const raw = (phone || '').trim();
    const digits = raw.replace(/\D/g, '');
    return {
        e164: digits ? `+${digits}` : raw || 'sin teléfono',
        digits,
    };
}

function getClientMessages(conversation: unknown): ConversationItem[] {
    if (!Array.isArray(conversation)) return [];
    return conversation.filter(
        (item): item is ConversationItem =>
            Boolean(item) && typeof item === 'object' && (item as ConversationItem).direction === 'in'
    );
}

function formatAlertMessage(lead: LeadAlertRecord, reason: LeadAlertReason): string {
    const name = lead.name?.trim() || 'sin nombre';
    const { e164, digits } = normalizeE164(lead.phone);
    const clientMessages = getClientMessages(lead.conversation);
    const mediaCount = clientMessages.filter((m) => MEDIA_MESSAGE_TYPES.has(m.type)).length;

    const lines: string[] = [];

    if (reason === 'new_lead') {
        const firstText = clientMessages[0]?.text || lead.concerns || '(sin texto)';
        lines.push('🔔 Nuevo lead WhatsApp');
        lines.push(`Nombre: ${name}`);
        lines.push(`Tel: ${e164}`);
        if (digits) {
            lines.push(`https://wa.me/${digits}`);
        }
        lines.push(`Primer mensaje: ${truncateText(firstText, 200)}`);
    } else {
        const lastText =
            clientMessages[clientMessages.length - 1]?.text || lead.concerns || '(sin resumen)';
        lines.push('✅ Triaje completado');
        lines.push(`Nombre: ${name}`);
        lines.push(`Tel: ${e164}`);
        if (lead.incident_type?.trim()) {
            lines.push(`Tipo: ${lead.incident_type.trim()}`);
        }
        if (lead.city?.trim()) {
            lines.push(`Partido judicial: ${lead.city.trim()}`);
        }
        lines.push(`Resumen: ${truncateText(lastText, 200)}`);
    }

    if (mediaCount > 0) {
        lines.push(`📎 Adjuntos: ${mediaCount}`);
    }

    return lines.join('\n');
}

export async function sendLeadAlert(lead: LeadAlertRecord, reason: LeadAlertReason): Promise<void> {
    const destination = process.env.LEAD_ALERT_WHATSAPP_TO?.trim();
    if (!destination) {
        console.warn('[LEAD_ALERT] LEAD_ALERT_WHATSAPP_TO is not configured; skipping alert.');
        return;
    }

    if (reason === 'new_lead' && lead.alerted_at) {
        return;
    }
    if (reason === 'triage_complete' && lead.triage_alerted_at) {
        return;
    }

    try {
        const message = formatAlertMessage(lead, reason);
        const sendResult = await sendWhatsAppMessage(destination, message);

        if (!sendResult.success) {
            console.error(
                `[LEAD_ALERT] Failed to send ${reason} alert for lead ${lead.id}:`,
                sendResult.error
            );
            return;
        }

        const supabase = getSupabaseAdmin();
        const timestampColumn = reason === 'new_lead' ? 'alerted_at' : 'triage_alerted_at';
        const { error: updateError } = await supabase
            .from('leads')
            .update({ [timestampColumn]: new Date().toISOString() })
            .eq('id', lead.id);

        if (updateError) {
            console.error(
                `[LEAD_ALERT] Alert sent for lead ${lead.id}, but failed to update ${timestampColumn}:`,
                updateError
            );
        }
    } catch (error) {
        console.error(`[LEAD_ALERT] Unexpected error sending ${reason} alert for lead ${lead.id}:`, error);
    }
}

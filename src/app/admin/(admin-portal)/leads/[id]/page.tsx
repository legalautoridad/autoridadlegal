import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, MessageSquare, ChevronDown } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import {
    ManualLeadForm,
    type CourtOption,
    type EditableLeadData,
} from '@/components/admin/ManualLeadForm';
import { LEAD_CHANNEL_LABELS } from '@/lib/constants/leads';
import type { ConversationItem } from '@/lib/whatsapp/triage-machine';

export const dynamic = 'force-dynamic';

interface EditLeadPageProps {
    params: Promise<{ id: string }>;
}

export default async function EditLeadPage({ params }: EditLeadPageProps) {
    const { id } = await params;
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect('/admin/login');
    }

    const { data: admin } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .single();

    if (!admin || (admin.role !== 'ADMIN' && admin.role !== 'SUPERADMIN')) {
        redirect('/');
    }

    const [{ data: lead, error: leadError }, { data: courtsRows }] = await Promise.all([
        supabase
            .from('leads')
            .select(
                'id, name, phone, email, systemin, city, incident_type, incident_date_time, judicial_district, rate, has_citation, citation_date_time, jail, priors, priors_details, work_status, needs_license_for_work, dependents, income_data, concerns, internal_notes, contact_date_time, is_taken, calculated_price, created_at, conversation'
            )
            .eq('id', id)
            .single(),
        supabase
            .from('courts')
            .select('judicial_district, name')
            .order('judicial_district', { ascending: true }),
    ]);

    if (leadError || !lead) {
        notFound();
    }

    const seen = new Set<string>();
    const courts: CourtOption[] = [];
    for (const row of courtsRows || []) {
        const value = (row.judicial_district || row.name || '').trim();
        if (!value || seen.has(value)) continue;
        seen.add(value);
        courts.push({
            value,
            label: row.judicial_district ? `${row.judicial_district} (${row.name})` : row.name,
        });
    }

    const conversation: ConversationItem[] = Array.isArray(lead.conversation)
        ? (lead.conversation as ConversationItem[])
        : [];
    const channelLabel =
        LEAD_CHANNEL_LABELS[lead.systemin || 'other'] || lead.systemin || 'Otro';

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto space-y-6">
                <header className="space-y-2">
                    <Link
                        href="/admin/leads"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Volver a leads</span>
                    </Link>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                            {lead.name || 'Editar lead'}
                        </h1>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700">
                            {channelLabel}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500">
                        Creado el{' '}
                        {new Date(lead.created_at).toLocaleString('es-ES', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                    </p>
                </header>

                {conversation.length > 0 && (
                    <details className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                        <summary className="flex items-center justify-between cursor-pointer list-none select-none">
                            <div className="flex items-center gap-2">
                                <MessageSquare className="w-4 h-4 text-emerald-600" />
                                <span className="text-sm font-bold text-slate-900">
                                    Conversación WhatsApp ({conversation.length} mensajes)
                                </span>
                            </div>
                            <ChevronDown className="w-5 h-5 text-slate-400 transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5 max-h-80 overflow-y-auto">
                            {conversation.map((msg, idx) => (
                                <div
                                    key={msg.message_id || idx}
                                    className={`p-3 rounded-xl text-xs sm:text-sm ${
                                        msg.direction === 'in'
                                            ? 'bg-slate-100 text-slate-900 mr-6'
                                            : 'bg-emerald-50 text-emerald-950 ml-6'
                                    }`}
                                >
                                    <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500 block mb-0.5">
                                        {msg.direction === 'in' ? 'Cliente' : 'Bot'}
                                    </span>
                                    <p className="whitespace-pre-wrap">{msg.text}</p>
                                </div>
                            ))}
                        </div>
                    </details>
                )}

                <ManualLeadForm
                    mode="edit"
                    initialLead={lead as EditableLeadData}
                    courts={courts}
                />
            </div>
        </div>
    );
}

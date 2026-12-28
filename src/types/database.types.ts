export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[];

export type LeadStatusCode = 'new' | 'contacted' | 'converted' | 'discarded';

export type LeadPriceEstimateStatus =
    | 'ok'
    | 'requiere_presupuesto'
    | 'sin_servicio'
    | 'sin_precio';

export interface LeadPriceEstimateLine {
    kind: 'base' | 'supplement';
    code: string | null;
    name: string;
    amount: number;
    vat_rate: number;
    vat: number;
    total: number;
    auto: boolean;
    reason: string;
}

export interface LeadPriceEstimateQuoteItem {
    code: string;
    name: string;
    auto: boolean;
    reason: string;
}

export interface LeadPriceEstimateSuccessFee {
    name: string;
    amount: number;
    vat: number;
    total: number;
    conditions?: string | null;
}

export interface LeadPriceEstimateIgnoredItem {
    code: string;
    name: string;
    reason: string;
}

export interface LeadPriceEstimate {
    status: LeadPriceEstimateStatus;
    message?: string | null;
    incident_type?: string | null;
    service_slug?: string | null;
    service_name?: string | null;
    valid_from?: string | null;
    lines?: LeadPriceEstimateLine[];
    net?: number | null;
    vat?: number | null;
    total?: number | null;
    requires_quote?: boolean;
    quote_items?: LeadPriceEstimateQuoteItem[];
    success_fee?: LeadPriceEstimateSuccessFee | null;
    ignored?: LeadPriceEstimateIgnoredItem[];
    add?: string[];
    remove?: string[];
    computed_at?: string | null;
}

export type DiscardReasonCode =
    | 'no_contesta'
    | 'precio'
    | 'contrata_otro'
    | 'solo_informacion'
    | 'fuera_de_ambito'
    | 'fuera_de_zona'
    | 'sin_caso'
    | 'duplicado'
    | 'spam'
    | 'otro';

export type CaseStatusCode =
    | 'PENDING'
    | 'OPEN'
    | 'IN_PROGRESS'
    | 'CLOSED'
    | 'CANCELLED';

export type CloseOutcomeCode =
    | 'absolucion'
    | 'archivo'
    | 'conformidad'
    | 'condena_reducida'
    | 'condena'
    | 'multa_anulada'
    | 'multa_reducida'
    | 'multa_confirmada'
    | 'otro';

export type CancelReasonCode =
    | 'cliente_desiste'
    | 'impago'
    | 'ilocalizable'
    | 'otro_abogado'
    | 'conflicto_interes'
    | 'duplicado'
    | 'error'
    | 'otro';

export type CaseEventType =
    | 'created'
    | 'status_changed'
    | 'closed'
    | 'cancelled'
    | 'reopened'
    | 'assigned'
    | 'edited';

export type ServicePriceKind = 'base' | 'success_fee';

export type SupplementPricingMode = 'fixed' | 'quote';

export type PaymentOptionKind = 'full' | 'financing' | 'split';

export interface OpenCaseFromLeadResult {
    case_id: string;
    client_id: string;
    client_was_existing: boolean;
    already_converted: boolean;
}

export interface AssignLeadResult {
    lead_id: string;
    claimed_by: string | null;
    status: LeadStatusCode;
    changed: boolean;
}

export interface Database {
    public: {
        Tables: {
            clients: {
                Row: {
                    id: string;
                    source_lead_id: string | null;
                    client_type: string | null;
                    full_name: string;
                    company_name: string | null;
                    nif: string | null;
                    email: string | null;
                    phone: string | null;
                    preferred_channel: string | null;
                    address: string | null;
                    postal_code: string | null;
                    city: string | null;
                    province: string | null;
                    country: string | null;
                    work_status: string | null;
                    marketing_consent: boolean | null;
                    notes: string | null;
                    converted_by: string | null;
                    converted_at: string | null;
                    created_at: string;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    source_lead_id?: string | null;
                    client_type?: string | null;
                    full_name: string;
                    company_name?: string | null;
                    nif?: string | null;
                    email?: string | null;
                    phone?: string | null;
                    preferred_channel?: string | null;
                    address?: string | null;
                    postal_code?: string | null;
                    city?: string | null;
                    province?: string | null;
                    country?: string | null;
                    work_status?: string | null;
                    marketing_consent?: boolean | null;
                    notes?: string | null;
                    converted_by?: string | null;
                    converted_at?: string | null;
                    created_at?: string;
                    updated_at?: string | null;
                };
                Update: Partial<Database['public']['Tables']['clients']['Insert']>;
            };
            leads: {
                Row: {
                    id: string;
                    name: string | null;
                    phone: string | null;
                    email: string | null;
                    work_status: string | null;
                    incident_date_time: string | null;
                    incident_type: string | null;
                    city: string | null;
                    needs_license_for_work: boolean | null;
                    rate: string | null;
                    judicial_district: string | null;
                    citation_date_time: string | null;
                    has_citation: boolean | null;
                    priors: boolean | null;
                    priors_details: string | null;
                    concerns: string | null;
                    calculated_price: number | null;
                    chosen_quota: string | null;
                    dependents: string | null;
                    income_data: string | null;
                    contact_date_time: string | null;
                    lastUpdate: string | null;
                    created_at: string;
                    jail: boolean | null;
                    systemin: string | null;
                    ipaddress: string | null;
                    is_taken: boolean | null;
                    claimed_by: string | null;
                    claimed_at: string | null;
                    wa_state: string | null;
                    conversation: Json;
                    alerted_at: string | null;
                    triage_alerted_at: string | null;
                    created_by: string | null;
                    internal_notes: string | null;
                    status: LeadStatusCode;
                    converted_at: string | null;
                    converted_case_id: string | null;
                    discard_reason: DiscardReasonCode | null;
                    discard_notes: string | null;
                    discarded_at: string | null;
                    discarded_by: string | null;
                    price_estimate: LeadPriceEstimate | Json | null;
                    price_estimate_net: number | null;
                    price_estimate_vat: number | null;
                    price_estimate_total: number | null;
                    price_estimate_add: string[] | null;
                    price_estimate_remove: string[] | null;
                    price_estimate_at: string | null;
                    price_estimate_stale: boolean | null;
                };
                Insert: Partial<Database['public']['Tables']['leads']['Row']>;
                Update: Partial<Database['public']['Tables']['leads']['Row']>;
            };
            cases: {
                Row: {
                    id: string;
                    client_id: string;
                    lead_id: string | null;
                    user_id: string | null;
                    status: CaseStatusCode;
                    assigned_lawyer_id: string | null;
                    client_name: string | null;
                    client_phone: string | null;
                    client_email: string | null;
                    client_city: string | null;
                    work_status: string | null;
                    incident_type: string | null;
                    incident_date_time: string | null;
                    judicial_district: string | null;
                    rate: string | null;
                    rate_detected: string | null;
                    has_citation: boolean | null;
                    citation_date_time: string | null;
                    jail: boolean | null;
                    priors: boolean | null;
                    priors_details: string | null;
                    concerns: string | null;
                    dependents: string | null;
                    income_data: string | null;
                    needs_license_for_work: boolean | null;
                    calculated_price: number | null;
                    chosen_quota: string | null;
                    reservation_amount: number | null;
                    contact_date_time: string | null;
                    contact_confirmed_at: string | null;
                    ai_summary: string | null;
                    client_profile: Json | null;
                    systemin: string | null;
                    notes: string | null;
                    observations: string | null;
                    honorarios: number | null;
                    close_reason: string | null;
                    close_outcome: CloseOutcomeCode | null;
                    closed_at: string | null;
                    closed_by: string | null;
                    cancel_reason: CancelReasonCode | null;
                    cancel_notes: string | null;
                    cancelled_at: string | null;
                    cancelled_by: string | null;
                    created_at: string;
                    updated_at: string | null;
                    updated_by: string | null;
                    service_id: string | null;
                };
                Insert: Partial<Database['public']['Tables']['cases']['Row']>;
                Update: Partial<Database['public']['Tables']['cases']['Row']>;
            };
            case_events: {
                Row: {
                    id: string;
                    case_id: string;
                    event_type: CaseEventType;
                    from_status: string | null;
                    to_status: string | null;
                    detail: Json | null;
                    note: string | null;
                    actor: string | null;
                    created_at: string;
                };
                Insert: Partial<Database['public']['Tables']['case_events']['Row']>;
                Update: Partial<Database['public']['Tables']['case_events']['Row']>;
            };
            services: {
                Row: {
                    id: string;
                    slug: string;
                    name: string;
                    theme: string | null;
                    colors: Json | null;
                    seo: Json | null;
                    hero: Json | null;
                    stats: Json | null;
                    pain_points: Json | null;
                    features: Json | null;
                    created_at: string;
                    updated_at: string | null;
                    last_reviewed: string | null;
                };
                Insert: Partial<Database['public']['Tables']['services']['Row']>;
                Update: Partial<Database['public']['Tables']['services']['Row']>;
            };
            service_prices: {
                Row: {
                    id: string;
                    service_id: string;
                    price_kind: ServicePriceKind;
                    name: string;
                    description: string | null;
                    amount: number;
                    currency: string;
                    vat_rate: number;
                    amount_includes_vat: boolean;
                    includes: string | null;
                    conditions: string | null;
                    valid_from: string;
                    valid_to: string | null;
                    source: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Partial<Database['public']['Tables']['service_prices']['Row']>;
                Update: Partial<Database['public']['Tables']['service_prices']['Row']>;
            };
            price_supplements: {
                Row: {
                    id: string;
                    code: string;
                    name: string;
                    description: string | null;
                    pricing_mode: SupplementPricingMode;
                    amount: number | null;
                    currency: string;
                    vat_rate: number;
                    sort_order: number;
                    is_active: boolean;
                    valid_from: string;
                    valid_to: string | null;
                    source: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: Partial<Database['public']['Tables']['price_supplements']['Row']>;
                Update: Partial<Database['public']['Tables']['price_supplements']['Row']>;
            };
            price_supplement_services: {
                Row: {
                    supplement_id: string;
                    service_id: string;
                };
                Insert: Database['public']['Tables']['price_supplement_services']['Row'];
                Update: Partial<Database['public']['Tables']['price_supplement_services']['Row']>;
            };
            payment_options: {
                Row: {
                    code: string;
                    name: string;
                    description: string | null;
                    kind: PaymentOptionKind;
                    first_payment_pct: number | null;
                    second_payment_days: number | null;
                    max_months: number | null;
                    provider: string | null;
                    is_active: boolean;
                    sort_order: number;
                };
                Insert: Partial<Database['public']['Tables']['payment_options']['Row']> & {
                    code: string;
                    name: string;
                    kind: PaymentOptionKind;
                };
                Update: Partial<Database['public']['Tables']['payment_options']['Row']>;
            };
            case_quotes: {
                Row: {
                    id: string;
                    case_id: string;
                    version: number;
                    status: 'draft' | 'proposed' | 'accepted' | 'rejected' | 'superseded';
                    service_id: string | null;
                    payment_option_code: string | null;
                    subtotal: number;
                    discount_type: 'amount' | 'percent' | null;
                    discount_value: number | null;
                    discount_amount: number;
                    discount_note: string | null;
                    taxable_base: number;
                    vat_rate: number;
                    vat_amount: number;
                    total: number;
                    success_fee_total: number;
                    notes: string | null;
                    created_by: string | null;
                    created_at: string;
                    updated_at: string;
                    proposed_at: string | null;
                    decided_at: string | null;
                };
                Insert: Partial<Database['public']['Tables']['case_quotes']['Row']>;
                Update: Partial<Database['public']['Tables']['case_quotes']['Row']>;
            };
            case_quote_items: {
                Row: {
                    id: string;
                    quote_id: string;
                    item_kind: 'base' | 'supplement' | 'success_fee' | 'custom';
                    service_price_id: string | null;
                    supplement_id: string | null;
                    description: string;
                    quantity: number;
                    unit_amount: number;
                    sort_order: number;
                    created_at: string;
                };
                Insert: Partial<Database['public']['Tables']['case_quote_items']['Row']>;
                Update: Partial<Database['public']['Tables']['case_quote_items']['Row']>;
            };
        };
        Views: {
            client_case_summary: {
                Row: {
                    client_id: string;
                    total_cases: number;
                    open_cases: number;
                    last_case_at: string | null;
                };
            };
            admin_case_list: {
                Row: {
                    id: string;
                    status: CaseStatusCode;
                    created_at: string;
                    updated_at: string | null;
                    incident_type: string | null;
                    incident_date_time: string | null;
                    judicial_district: string | null;
                    has_citation: boolean | null;
                    citation_date_time: string | null;
                    jail: boolean | null;
                    systemin: string | null;
                    lead_id: string | null;
                    assigned_lawyer_id: string | null;
                    lawyer_name: string | null;
                    client_id: string;
                    client_name: string | null;
                    client_phone: string | null;
                    client_email: string | null;
                    client_nif: string | null;
                    close_outcome: CloseOutcomeCode | null;
                    closed_at: string | null;
                    cancel_reason: CancelReasonCode | null;
                    cancelled_at: string | null;
                    search_text: string | null;
                };
            };
        };
        Functions: {
            set_case_status: {
                Args: {
                    p_case_id: string;
                    p_status: string;
                    p_note?: string | null;
                };
                Returns: void;
            };
            close_case: {
                Args: {
                    p_case_id: string;
                    p_outcome: string;
                    p_notes?: string | null;
                };
                Returns: void;
            };
            cancel_case: {
                Args: {
                    p_case_id: string;
                    p_reason: string;
                    p_notes?: string | null;
                };
                Returns: void;
            };
            reopen_case: {
                Args: {
                    p_case_id: string;
                    p_note?: string | null;
                };
                Returns: void;
            };
            assign_case: {
                Args: {
                    p_case_id: string;
                    p_lawyer_id: string;
                    p_note?: string | null;
                };
                Returns: void;
            };
            open_case_from_lead: {
                Args: {
                    p_lead_id: string;
                    p_assigned_lawyer_id?: string | null;
                };
                Returns: OpenCaseFromLeadResult;
            };
            open_case_for_client: {
                Args: {
                    p_client_id: string;
                    p_incident_type: string;
                    p_incident_date_time?: string | null;
                    p_judicial_district?: string | null;
                    p_rate?: string | null;
                    p_has_citation?: boolean;
                    p_citation_date_time?: string | null;
                    p_jail?: boolean;
                    p_concerns?: string | null;
                    p_notes?: string | null;
                    p_assigned_lawyer_id?: string | null;
                };
                Returns: string;
            };
            discard_lead: {
                Args: {
                    p_lead_id: string;
                    p_reason: DiscardReasonCode;
                    p_notes?: string | null;
                };
                Returns: void;
            };
            reopen_lead: {
                Args: {
                    p_lead_id: string;
                };
                Returns: void;
            };
            convert_lead_to_client: {
                Args: {
                    p_lead_id: string;
                    p_case_id?: string | null;
                };
                Returns: string;
            };
            assign_lead: {
                Args: {
                    p_lead_id: string;
                    p_lawyer_id: string | null;
                };
                Returns: AssignLeadResult;
            };
            set_service_price: {
                Args: {
                    p_service_id: string;
                    p_price_kind: string;
                    p_amount: number;
                    p_valid_from?: string;
                    p_name?: string | null;
                    p_description?: string | null;
                    p_includes?: string | null;
                    p_conditions?: string | null;
                };
                Returns: string;
            };
            end_service_price: {
                Args: {
                    p_service_id: string;
                    p_price_kind: string;
                    p_last_day?: string;
                };
                Returns: void;
            };
            create_case_quote: {
                Args: {
                    p_case_id: string;
                    p_payment_option?: string;
                };
                Returns: string;
            };
            estimate_price: {
                Args: {
                    p_incident_type: string | null;
                    p_priors?: boolean;
                    p_jail?: boolean;
                    p_work_status?: string | null;
                    p_needs_license_for_work?: boolean;
                    p_add?: string[];
                    p_remove?: string[];
                };
                Returns: LeadPriceEstimate;
            };
            recalculate_lead_price: {
                Args: {
                    p_lead_id: string;
                    p_add?: string[] | null;
                    p_remove?: string[] | null;
                };
                Returns: LeadPriceEstimate;
            };
        };
    };
}

export type AdminCaseListRow = Database['public']['Views']['admin_case_list']['Row'];
export type CaseEventRow = Database['public']['Tables']['case_events']['Row'];
export type CaseRow = Database['public']['Tables']['cases']['Row'];
export type ServiceRow = Database['public']['Tables']['services']['Row'];
export type ServicePriceRow = Database['public']['Tables']['service_prices']['Row'];
export type PriceSupplementRow = Database['public']['Tables']['price_supplements']['Row'];
export type PriceSupplementServiceRow = Database['public']['Tables']['price_supplement_services']['Row'];
export type PaymentOptionRow = Database['public']['Tables']['payment_options']['Row'];

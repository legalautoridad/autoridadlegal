export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[];

export type LeadStatusCode = 'new' | 'contacted' | 'converted' | 'discarded';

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

export interface OpenCaseFromLeadResult {
    case_id: string;
    client_id: string;
    client_was_existing: boolean;
    already_converted: boolean;
}

export interface Database {
    public: {
        Tables: {
            clients: {
                Row: {
                    id: string;
                    source_lead_id: string | null;
                    full_name: string;
                    email: string | null;
                    phone: string | null;
                    city: string | null;
                    work_status: string | null;
                    converted_by: string | null;
                    created_at: string;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    source_lead_id?: string | null;
                    full_name: string;
                    email?: string | null;
                    phone?: string | null;
                    city?: string | null;
                    work_status?: string | null;
                    converted_by?: string | null;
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
                };
                Insert: Partial<Database['public']['Tables']['leads']['Row']>;
                Update: Partial<Database['public']['Tables']['leads']['Row']>;
            };
            cases: {
                Row: {
                    id: string;
                    client_id: string;
                    lead_id: string | null;
                    status: string;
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
                    contact_date_time: string | null;
                    systemin: string | null;
                    notes: string | null;
                    observations: string | null;
                    honorarios: number | null;
                    created_at: string;
                    updated_at: string | null;
                };
                Insert: Partial<Database['public']['Tables']['cases']['Row']>;
                Update: Partial<Database['public']['Tables']['cases']['Row']>;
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
        };
        Functions: {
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
        };
    };
}

-- MIGRATION: 20261210_lead_whatsapp_alerts.sql
-- OBJECTIVE: Track internal WhatsApp lead alert timestamps to prevent duplicate notifications

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS alerted_at timestamptz,
  ADD COLUMN IF NOT EXISTS triage_alerted_at timestamptz;

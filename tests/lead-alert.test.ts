import test from 'node:test';
import assert from 'node:assert/strict';
import { isLeadAlertMutedPhone, sendLeadAlert } from '../src/lib/notifications/lead-alert';

test('isLeadAlertMutedPhone matches the test number in any common format', () => {
    assert.strictEqual(isLeadAlertMutedPhone('+18583809491'), true);
    assert.strictEqual(isLeadAlertMutedPhone('18583809491'), true);
    assert.strictEqual(isLeadAlertMutedPhone('+1 (858) 380-9491'), true);
    assert.strictEqual(isLeadAlertMutedPhone('18583809491@s.whatsapp.net'), true);
});

test('isLeadAlertMutedPhone ignores non-muted and empty numbers', () => {
    assert.strictEqual(isLeadAlertMutedPhone('+34612345678'), false);
    assert.strictEqual(isLeadAlertMutedPhone(''), false);
    assert.strictEqual(isLeadAlertMutedPhone(null), false);
    assert.strictEqual(isLeadAlertMutedPhone(undefined), false);
});

test('isLeadAlertMutedPhone respects optional LEAD_ALERT_MUTED_PHONES env var', () => {
    const prev = process.env.LEAD_ALERT_MUTED_PHONES;
    process.env.LEAD_ALERT_MUTED_PHONES = '+34600111222, +44 7700 900077';
    try {
        assert.strictEqual(isLeadAlertMutedPhone('+34600111222'), true);
        assert.strictEqual(isLeadAlertMutedPhone('447700900077'), true);
        assert.strictEqual(isLeadAlertMutedPhone('+18583809491'), true);
        assert.strictEqual(isLeadAlertMutedPhone('+34699888777'), false);
    } finally {
        if (prev === undefined) {
            delete process.env.LEAD_ALERT_MUTED_PHONES;
        } else {
            process.env.LEAD_ALERT_MUTED_PHONES = prev;
        }
    }
});

test('sendLeadAlert skips WaSender call for muted test number +18583809491', async () => {
    const prevTo = process.env.LEAD_ALERT_WHATSAPP_TO;
    const origFetch = globalThis.fetch;
    let fetchCalls = 0;

    process.env.LEAD_ALERT_WHATSAPP_TO = '+34617633459';
    globalThis.fetch = (async () => {
        fetchCalls += 1;
        throw new Error('fetch should not be called for muted test numbers');
    }) as typeof fetch;

    try {
        await sendLeadAlert(
            { id: 'test-lead-1', phone: '+18583809491', name: 'Test User' },
            'new_lead'
        );
        await sendLeadAlert(
            { id: 'test-lead-1', phone: '18583809491@s.whatsapp.net', name: 'Test User' },
            'triage_complete'
        );
        assert.strictEqual(fetchCalls, 0);
    } finally {
        globalThis.fetch = origFetch;
        if (prevTo === undefined) {
            delete process.env.LEAD_ALERT_WHATSAPP_TO;
        } else {
            process.env.LEAD_ALERT_WHATSAPP_TO = prevTo;
        }
    }
});

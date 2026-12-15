import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhoneToE164, splitE164Phone } from '../src/lib/leads/phone';
import {
    madridDateTimeLocalToUtcIso,
    utcIsoToMadridDateTimeLocal,
} from '../src/lib/leads/madrid-datetime';
import { editLeadSchema, manualLeadSchema } from '../src/lib/leads/manual-lead-schema';
import { INCIDENT_TYPE_VALUES, PHONE_COUNTRY_PREFIXES } from '../src/lib/constants/leads';

test('normalizePhoneToE164 normalizes Spanish and international numbers', () => {
    assert.strictEqual(normalizePhoneToE164('600 11 22 33'), '+34600112233');
    assert.strictEqual(normalizePhoneToE164('600-11-22-33'), '+34600112233');
    assert.strictEqual(normalizePhoneToE164('0034 600 11 22 33'), '+34600112233');
    assert.strictEqual(normalizePhoneToE164('+34 (600) 11.22.33'), '+34600112233');
    assert.strictEqual(normalizePhoneToE164('001 858 380 9491'), '+18583809491');
    assert.strictEqual(normalizePhoneToE164('+33612345678'), '+33612345678');
    assert.strictEqual(normalizePhoneToE164(''), null);
    assert.strictEqual(normalizePhoneToE164('   '), null);
    assert.strictEqual(normalizePhoneToE164('123'), null);
    assert.strictEqual(normalizePhoneToE164(null), null);
});

test('madridDateTimeLocalToUtcIso converts Europe/Madrid across CET/CEST DST boundaries', () => {
    // Winter (CET = UTC+1)
    assert.strictEqual(
        madridDateTimeLocalToUtcIso('2026-01-15T23:30'),
        '2026-01-15T22:30:00.000Z'
    );
    // Summer (CEST = UTC+2)
    assert.strictEqual(
        madridDateTimeLocalToUtcIso('2026-07-15T23:30'),
        '2026-07-15T21:30:00.000Z'
    );
    // Spring DST transition on 2026-03-29 (02:00 -> 03:00)
    assert.strictEqual(
        madridDateTimeLocalToUtcIso('2026-03-29T01:30'),
        '2026-03-29T00:30:00.000Z'
    );
    assert.strictEqual(
        madridDateTimeLocalToUtcIso('2026-03-29T03:30'),
        '2026-03-29T01:30:00.000Z'
    );
    // Autumn DST transition on 2026-10-25 (03:00 -> 02:00)
    assert.strictEqual(
        madridDateTimeLocalToUtcIso('2026-10-25T23:30'),
        '2026-10-25T22:30:00.000Z'
    );
    assert.strictEqual(madridDateTimeLocalToUtcIso(''), null);
    assert.strictEqual(madridDateTimeLocalToUtcIso('invalid'), null);
});

test('manualLeadSchema validates required fields, trims empty strings, and rejects whatsapp', () => {
    const minimalPhone = manualLeadSchema.safeParse({
        name: '  Carlos López  ',
        phone: '600 11 22 33',
        email: '',
        systemin: 'phone',
    });
    assert.strictEqual(minimalPhone.success, true);
    if (minimalPhone.success) {
        assert.strictEqual(minimalPhone.data.name, 'Carlos López');
        assert.strictEqual(minimalPhone.data.email, null);
        assert.strictEqual(minimalPhone.data.has_citation, false);
        assert.strictEqual(minimalPhone.data.jail, false);
        assert.strictEqual(minimalPhone.data.priors, false);
        assert.strictEqual(minimalPhone.data.needs_license_for_work, false);
        assert.strictEqual(minimalPhone.data.assign_to_me, false);
    }

    const minimalEmail = manualLeadSchema.safeParse({
        name: 'Laura Martín',
        phone: '',
        email: '  LAURA@Ejemplo.COM ',
        systemin: 'email',
    });
    assert.strictEqual(minimalEmail.success, true);
    if (minimalEmail.success) {
        assert.strictEqual(minimalEmail.data.phone, null);
        assert.strictEqual(minimalEmail.data.email, 'laura@ejemplo.com');
    }

    const missingContact = manualLeadSchema.safeParse({
        name: 'Sin Contacto',
        phone: '',
        email: '',
        systemin: 'phone',
    });
    assert.strictEqual(missingContact.success, false);

    const whatsappRejected = manualLeadSchema.safeParse({
        name: 'Test',
        phone: '600112233',
        systemin: 'whatsapp',
    });
    assert.strictEqual(whatsappRejected.success, false);

    for (const incident of INCIDENT_TYPE_VALUES) {
        const res = manualLeadSchema.safeParse({
            name: 'Test',
            phone: '600112233',
            systemin: 'phone',
            incident_type: incident,
        });
        assert.strictEqual(res.success, true, `Expected incident_type ${incident} to pass`);
    }
});

test('splitE164Phone and utcIsoToMadridDateTimeLocal support lead editing', () => {
    const prefixes = PHONE_COUNTRY_PREFIXES.map((p) => p.value);
    assert.deepStrictEqual(splitE164Phone('+34617633459', prefixes), {
        prefix: '+34',
        customPrefix: '+',
        localNumber: '617633459',
    });
    assert.deepStrictEqual(splitE164Phone('+447911123456', prefixes), {
        prefix: '+44',
        customPrefix: '+',
        localNumber: '7911123456',
    });
    assert.deepStrictEqual(splitE164Phone('+59899123456', prefixes), {
        prefix: 'custom',
        customPrefix: '+',
        localNumber: '+59899123456',
    });

    assert.strictEqual(
        utcIsoToMadridDateTimeLocal('2026-01-15T22:30:00.000Z'),
        '2026-01-15T23:30'
    );
    assert.strictEqual(
        utcIsoToMadridDateTimeLocal('2026-07-15T21:30:00.000Z'),
        '2026-07-15T23:30'
    );

    const whatsappEdit = editLeadSchema.safeParse({
        name: 'Lead WhatsApp',
        phone: '+34600112233',
        systemin: 'whatsapp',
        incident_type: 'alcoholemia',
    });
    assert.strictEqual(whatsappEdit.success, true);
});

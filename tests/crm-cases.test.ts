import test from 'node:test';
import assert from 'node:assert/strict';
import {
    ACTIVE_CASE_STATUS_VALUES,
    CANCEL_REASONS,
    CANCEL_REASON_VALUES,
    CASE_EVENT_LABELS,
    CASE_PG_ERROR_MESSAGES,
    CASE_STATUS,
    CASE_STATUS_VALUES,
    CLOSE_OUTCOMES,
    CLOSE_OUTCOME_VALUES,
    isTerminalCaseStatus,
    mapCasePostgresError,
} from '../src/lib/crm/case-constants';
import {
    assignCaseSchema,
    cancelCaseSchema,
    closeCaseSchema,
    reopenCaseSchema,
    setCaseStatusSchema,
    updateCaseSchema,
} from '../src/lib/crm/case-schemas';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

test('Case status, close outcomes and cancel reasons constants match DB constraints', () => {
    assert.deepStrictEqual(
        [...CASE_STATUS_VALUES],
        ['PENDING', 'OPEN', 'IN_PROGRESS', 'CLOSED', 'CANCELLED']
    );
    assert.deepStrictEqual(
        [...ACTIVE_CASE_STATUS_VALUES],
        ['PENDING', 'OPEN', 'IN_PROGRESS']
    );
    for (const status of CASE_STATUS_VALUES) {
        assert.ok(CASE_STATUS[status].label, `Missing label for ${status}`);
        assert.ok(CASE_STATUS[status].badgeClass, `Missing badgeClass for ${status}`);
    }
    assert.strictEqual(isTerminalCaseStatus('CLOSED'), true);
    assert.strictEqual(isTerminalCaseStatus('CANCELLED'), true);
    assert.strictEqual(isTerminalCaseStatus('OPEN'), false);

    assert.strictEqual(CLOSE_OUTCOME_VALUES.length, 9);
    for (const outcome of CLOSE_OUTCOME_VALUES) {
        assert.ok(CLOSE_OUTCOMES[outcome], `Missing close outcome label for ${outcome}`);
    }

    assert.strictEqual(CANCEL_REASON_VALUES.length, 8);
    for (const reason of CANCEL_REASON_VALUES) {
        assert.ok(CANCEL_REASONS[reason], `Missing cancel reason label for ${reason}`);
    }

    assert.strictEqual(Object.keys(CASE_EVENT_LABELS).length, 7);
});

test('mapCasePostgresError maps all required case SQLSTATE codes to Spanish', () => {
    assert.strictEqual(CASE_PG_ERROR_MESSAGES['42501'], 'No tienes permiso');
    assert.strictEqual(mapCasePostgresError({ code: '42501', message: 'Forbidden' }), 'No tienes permiso');
    assert.strictEqual(mapCasePostgresError({ code: 'P0002', message: 'Missing' }), 'No encontrado');
    assert.strictEqual(mapCasePostgresError({ code: '23502', message: 'Null' }), 'Faltan datos obligatorios');
    assert.strictEqual(mapCasePostgresError({ code: '22023', message: 'State' }), 'Acción no válida en este estado');
    assert.strictEqual(mapCasePostgresError({ code: '23514', message: 'Check' }), 'Datos no válidos');
});

test('setCaseStatusSchema allows only active statuses and trims notes', () => {
    const ok = setCaseStatusSchema.safeParse({
        caseId: VALID_UUID,
        status: 'IN_PROGRESS',
        note: '  Revisión de atestado  ',
    });
    assert.strictEqual(ok.success, true);
    if (ok.success) {
        assert.strictEqual(ok.data.note, 'Revisión de atestado');
    }

    const terminalRejected = setCaseStatusSchema.safeParse({
        caseId: VALID_UUID,
        status: 'CLOSED',
    });
    assert.strictEqual(terminalRejected.success, false);

    const cancelledRejected = setCaseStatusSchema.safeParse({
        caseId: VALID_UUID,
        status: 'CANCELLED',
    });
    assert.strictEqual(cancelledRejected.success, false);
});

test('closeCaseSchema and cancelCaseSchema require outcome/reason', () => {
    assert.strictEqual(
        closeCaseSchema.safeParse({ caseId: VALID_UUID, outcome: 'absolucion', notes: '' }).success,
        true
    );
    assert.strictEqual(
        closeCaseSchema.safeParse({ caseId: VALID_UUID, outcome: '' }).success,
        false
    );
    assert.strictEqual(
        closeCaseSchema.safeParse({ caseId: VALID_UUID, outcome: 'inventado' }).success,
        false
    );

    assert.strictEqual(
        cancelCaseSchema.safeParse({ caseId: VALID_UUID, reason: 'cliente_desiste', notes: '  ' }).success,
        true
    );
    assert.strictEqual(
        cancelCaseSchema.safeParse({ caseId: VALID_UUID, reason: '' }).success,
        false
    );
});

test('reopenCaseSchema and assignCaseSchema validate UUIDs', () => {
    assert.strictEqual(
        reopenCaseSchema.safeParse({ caseId: VALID_UUID, note: 'Recurso' }).success,
        true
    );
    assert.strictEqual(
        assignCaseSchema.safeParse({ caseId: VALID_UUID, lawyerId: VALID_UUID }).success,
        true
    );
    assert.strictEqual(
        assignCaseSchema.safeParse({ caseId: VALID_UUID, lawyerId: 'not-a-uuid' }).success,
        false
    );
});

test('updateCaseSchema rejects protected fields (.strict) and cleans conditional fields', () => {
    const valid = updateCaseSchema.safeParse({
        incident_type: 'alcoholemia',
        incident_date_time: '2026-07-15T23:30',
        judicial_district: 'Barcelona',
        rate: ' 0,68 mg/l ',
        has_citation: false,
        citation_date_time: '2026-07-16T10:00',
        jail: false,
        priors: false,
        priors_details: 'Texto que debe limpiarse',
        concerns: '   ',
        work_status: 'Autónomo',
        needs_license_for_work: true,
        dependents: '1',
        income_data: '',
        notes: ' Nota actualizada ',
        observations: '  Obs  ',
    });
    assert.strictEqual(valid.success, true);
    if (valid.success) {
        assert.strictEqual(valid.data.rate, '0,68 mg/l');
        assert.strictEqual(valid.data.citation_date_time, null);
        assert.strictEqual(valid.data.priors_details, null);
        assert.strictEqual(valid.data.concerns, null);
        assert.strictEqual(valid.data.income_data, null);
        assert.strictEqual(valid.data.notes, 'Nota actualizada');
        assert.strictEqual(valid.data.observations, 'Obs');
    }

    const withProtectedStatus = updateCaseSchema.safeParse({
        incident_type: 'alcoholemia',
        status: 'CLOSED',
    });
    assert.strictEqual(withProtectedStatus.success, false);

    const withProtectedLawyer = updateCaseSchema.safeParse({
        incident_type: 'alcoholemia',
        assigned_lawyer_id: VALID_UUID,
    });
    assert.strictEqual(withProtectedLawyer.success, false);
});

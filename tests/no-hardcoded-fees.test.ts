import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const TARGET_ROOTS = [
    'src/app/(site)',
    'src/components',
    'src/lib/seo',
    'src/lib/llms',
    'src/lib/db',
    'src/lib/data',
    'src/lib/config/acuerdo-honorarios-source.ts',
];

const EXCLUDED_FILES = new Set<string>([
    // Intentionally excluded: 150€ in Step2Zones.tsx is the B2B lawyer registration subscription, not a public legal fee.
    path.normalize('src/components/register/Step2Zones.tsx'),
]);

const EXCLUDED_DIRS = new Set<string>([
    path.normalize('src/components/admin'),
    path.normalize('src/lib/okf'),
]);

const FORBIDDEN_PATTERNS: { label: string; regex: RegExp }[] = [
    { label: 'Hardcoded 680', regex: /(?<!\.)\b680(?:[,.]00)?\b(?!\.)/ },
    { label: 'Hardcoded 1180 / 1.180', regex: /(?<!\.)\b1\.?180(?:[,.]00)?\b(?!\.)/ },
    { label: 'Hardcoded 408', regex: /(?<!\.)\b408(?:[,.]00)?\b(?!\.)/ },
    { label: 'Hardcoded 272', regex: /(?<!\.)\b272(?:[,.]00)?\b(?!\.)/ },
    { label: 'Hardcoded 708', regex: /(?<!\.)\b708(?:[,.]00)?\b(?!\.)/ },
    { label: 'Hardcoded 472', regex: /(?<!\.)\b472(?:[,.]00)?\b(?!\.)/ },
    { label: 'Hardcoded 350 EUR', regex: /\b350(?:[,.]00)?\s*€/ },
    { label: 'Hardcoded 150 EUR', regex: /\b150(?:[,.]00)?\s*€/ },
    { label: 'Hardcoded +500/+300/+200 EUR', regex: /\+(?:500|300|200)\s*€/ },
    { label: 'False "IVA incluido" claim', regex: /IVA\s+incluidos?/i },
    { label: 'False "IVA e Inclusiones" header', regex: /IVA\s+e\s+Inclusiones/i },
    { label: 'False "IVA INC." label', regex: /\(IVA\s+INC\.\)/i },
    { label: 'Legacy pricing import', regex: /from\s+['"]@\/lib\/(?:config\/)?pricing['"]/ },
];

function collectFiles(target: string, out: string[]) {
    const abs = path.join(process.cwd(), target);
    if (!fs.existsSync(abs)) return;
    const stat = fs.statSync(abs);
    if (stat.isFile()) {
        out.push(target);
        return;
    }

    const entries = fs.readdirSync(abs, { withFileTypes: true });
    for (const entry of entries) {
        const rel = path.normalize(path.join(target, entry.name));
        if (entry.isDirectory()) {
            if (EXCLUDED_DIRS.has(rel)) continue;
            collectFiles(rel, out);
        } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
            if (!EXCLUDED_FILES.has(rel)) {
                out.push(rel);
            }
        }
    }
}

test('No hardcoded client fees, legacy pricing imports, or false VAT-included claims remain in public code', () => {
    const files: string[] = [];
    for (const root of TARGET_ROOTS) {
        collectFiles(root, files);
    }

    assert.ok(files.length > 0, 'Expected target files to scan');

    const violations: string[] = [];
    for (const relPath of files) {
        const lines = fs.readFileSync(path.join(process.cwd(), relPath), 'utf-8').split(/\r?\n/);
        lines.forEach((line, idx) => {
            if (/<path\b/i.test(line)) return;
            for (const rule of FORBIDDEN_PATTERNS) {
                if (rule.regex.test(line)) {
                    violations.push(`${relPath}:${idx + 1} [${rule.label}] -> ${line.trim()}`);
                }
            }
        });
    }

    assert.deepStrictEqual(
        violations,
        [],
        `Found hardcoded fees or legacy pricing references:\n${violations.join('\n')}`
    );
});

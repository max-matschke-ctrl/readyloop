// BE-38 (I4b, F-59, F-61, F-64): statische Prüfungen – KI nur serverseitig hinter dem Adapter.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = path.resolve(__dirname, '../src');

function dateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((n) => {
    const p = path.join(ordner, n);
    return statSync(p).isDirectory() ? dateien(p) : /\.(ts|tsx|js|mjs)$/.test(n) ? [p] : [];
  });
}

const alle = dateien(SRC).map((p) => ({ datei: path.relative(SRC, p).split(path.sep).join('/'), text: readFileSync(p, 'utf8') }));

describe('KI nur serverseitig hinter dem Adapter (F-59)', () => {
  it('@anthropic-ai/sdk wird nur in src/server/ki/claude.ts importiert', () => {
    const treffer = alle.filter((d) => /from\s+['"]@anthropic-ai\/sdk|import\(\s*['"]@anthropic-ai\/sdk|require\(\s*['"]@anthropic-ai\/sdk/.test(d.text));
    expect(treffer.map((d) => d.datei)).toEqual(['server/ki/claude.ts']);
  });

  it('ANTHROPIC_API_KEY kommt nur in src/server/ki/index.ts oder claude.ts vor', () => {
    const treffer = alle.filter((d) => d.text.includes('ANTHROPIC_API_KEY')).map((d) => d.datei);
    expect(treffer.length).toBeGreaterThan(0);
    for (const d of treffer) expect(['server/ki/index.ts', 'server/ki/claude.ts']).toContain(d);
  });

  it('nichts unter src/app/** oder src/components/** importiert src/server/ki/*', () => {
    const ui = alle.filter((d) => d.datei.startsWith('app/') || d.datei.startsWith('components/'));
    expect(ui.length).toBeGreaterThan(0);
    for (const d of ui) expect(d.text, d.datei).not.toMatch(/['"](@\/server\/ki|(\.\.\/)+server\/ki)(\/[^'"]*)?['"]/);
  });

  it('kein NEXT_PUBLIC_-Schlüssel für die KI', () => {
    for (const d of alle) expect(d.text, d.datei).not.toMatch(/NEXT_PUBLIC_[A-Z_]*(ANTHROPIC|KI_)/);
  });

  it('KI-Adapter und KI-Dienste loggen nichts und halten keine Datei in globalThis (F-61, F-64)', () => {
    for (const d of alle.filter((x) => x.datei.startsWith('server/ki/') || x.datei === 'server/dienste-ki.ts' || x.datei === 'server/import/pdf.ts')) {
      // Einzige Ausnahme (Review I4b): Abschluss des Aufrufs scheitert → nur Fehlercode, keine Ein-/Ausgabe.
      const erlaubt = "console.error('kiAufrufAbschliessen', fehlerCode(e));";
      if (d.datei === 'server/dienste-ki.ts') expect(d.text.split(erlaubt)).toHaveLength(2);
      expect(d.text.split(erlaubt).join(''), d.datei).not.toMatch(/console\.(log|info|warn|error|debug)/);
      expect(d.text, d.datei).not.toContain('globalThis');
      expect(d.text, d.datei).not.toMatch(/writeFile|createWriteStream|tmpdir/);
    }
  });

  it('die Domäne importiert nichts aus src/server und kein SDK', () => {
    for (const d of alle.filter((x) => x.datei.startsWith('domain/'))) {
      expect(d.text, d.datei).not.toMatch(/from\s+['"](@\/server|\.\.\/server|@anthropic-ai|unpdf)/);
    }
  });
});

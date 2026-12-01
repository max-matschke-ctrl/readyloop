// BE-38 (I4b, F-59): Claude-Adapter. Einzige Datei, die @anthropic-ai/sdk importiert (statischer Test).
// PDF-Dateien werden nie gesendet – nur Text- und Bild-Blöcke. Keine Ein- oder Ausgaben in Logs.
import Anthropic, { APIConnectionTimeoutError, APIError, APIUserAbortError } from '@anthropic-ai/sdk';
import { KI_MAX_AUSGABE_TOKEN, KI_ZEITLIMIT_MS } from '@/domain/types';
import { KI_SYSTEM, kiAnfrage } from './prompt';
import type { KiAdapter, KiAnalyseErgebnis, KiFehler } from './types';

/** SDK-Fehler → KiFehler (F-59). */
export function kiFehlerAus(e: unknown): KiFehler {
  if (e instanceof APIConnectionTimeoutError || e instanceof APIUserAbortError) return 'zeitueberschreitung';
  if (e instanceof Error && (e.name === 'AbortError' || e.name === 'TimeoutError')) return 'zeitueberschreitung';
  if (e instanceof APIError) {
    const status = e.status;
    if (status === 429) return 'rate_limit';
    if (status === 401 || status === 403) return 'konfiguration';
    if (status === 408) return 'zeitueberschreitung';
    return 'anbieter_fehler'; // 5xx, Netz (status undefined), übrige 4xx
  }
  return 'anbieter_fehler';
}

export function claudeAdapter(opt: { apiKey: string; modell: string }): KiAdapter {
  const client = new Anthropic({ apiKey: opt.apiKey, timeout: KI_ZEITLIMIT_MS, maxRetries: 0 });
  return {
    name: 'claude',
    modell: opt.modell,
    async analysiere(eingabe, { signal }): Promise<KiAnalyseErgebnis> {
      const { werkzeug, text } = kiAnfrage(eingabe);
      const inhalt: Anthropic.ContentBlockParam[] = [];
      if (eingabe.art === 'bild') {
        inhalt.push({
          type: 'image',
          source: { type: 'base64', media_type: eingabe.mime, data: Buffer.from(eingabe.daten).toString('base64') },
        });
      }
      inhalt.push({ type: 'text', text });
      try {
        const antwort = await client.messages.create(
          {
            model: opt.modell,
            max_tokens: KI_MAX_AUSGABE_TOKEN,
            system: KI_SYSTEM,
            tools: [werkzeug as Anthropic.Tool],
            tool_choice: { type: 'tool', name: werkzeug.name },
            messages: [{ role: 'user', content: inhalt }],
          },
          { signal, timeout: KI_ZEITLIMIT_MS, maxRetries: 0 },
        );
        const aufruf = antwort.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use' && b.name === werkzeug.name);
        if (!aufruf) return { ok: false, fehler: 'ungueltige_antwort' };
        return { ok: true, roh: aufruf.input, tokenEin: antwort.usage.input_tokens, tokenAus: antwort.usage.output_tokens };
      } catch (e) {
        return { ok: false, fehler: kiFehlerAus(e) };
      }
    },
  };
}

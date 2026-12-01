// GET /api/export/xlsx – Excel zum Stichtag (BE-45, F-68). Recht export.erstellen + Bereiche im Geltungsbereich; sonst 404.
import { exportXlsxAntwort } from '@/server/export/routen';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request): Promise<Response> {
  return exportXlsxAntwort(request);
}

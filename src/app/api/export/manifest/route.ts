// GET /api/export/manifest – Manifest für das ZIP im Browser (BE-45, F-70). Recht export.erstellen; sonst 404.
import { exportManifestAntwort } from '@/server/export/routen';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request): Promise<Response> {
  return exportManifestAntwort(request);
}

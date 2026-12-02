/** Dateigröße deutsch (DS4 §6.44): ab 1 MB mit einer Nachkommastelle („2,0 MB“), darunter ganze KB („850 KB“). */
export function groesseText(bytes: number): string {
  const MB = 1024 * 1024;
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / MB).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
}

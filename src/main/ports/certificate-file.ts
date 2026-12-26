/**
 * Port „Bekanntes Zertifikat“ (agenten-zugriff/63, E188): die Datei mit dem Fingerabdruck des Zertifikats, mit dem Remote
 * Control in diesem Profil zuletzt lief, neben dem Bestand der Geräte (`./devices.ts`). Zertifikat und Schlüssel selbst
 * liegen im Ordner des Kontos, den sich alle Profile teilen.
 */
export interface CertificateFile {
  /**
   * Der Fingerabdruck; ohne Datei nichts. `broken`: gelesen, aber kein Fingerabdruck, `write` darf ihn ersetzen;
   * `unreadable`: nicht zu lesen oder neuerer Fassung, die Datei bleibt stehen.
   */
  read(): Promise<{ fingerprint: string | undefined } | { reason: 'broken' | 'unreadable' }>
  /** Eine kaputte Datei bleibt als Sicherung daneben; eine neuerer Fassung ersetzt es nie (A28). */
  write(fingerprint: string): Promise<{ ok: true } | { reason: 'write-failed' }>
}

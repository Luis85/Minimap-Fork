/**
 * Port „Bekanntes Zertifikat“ (agenten-zugriff/63, E188): die Datei mit dem Fingerabdruck des Zertifikats, mit dem Remote
 * Control in diesem Profil zuletzt lief, neben dem Bestand der Geräte (`./devices.ts`). Zertifikat und Schlüssel selbst
 * liegen im Ordner des Kontos, den sich alle Profile teilen.
 */
import type { WriteFailure } from './write-failure'

export interface CertificateFile {
  /**
   * Der Fingerabdruck und `pending`, das zuletzt angekündigte eigene Zertifikat (siehe `write`); ohne Datei nichts.
   * `broken`: gelesen, aber keines von beiden oder ungültig, `write` darf sie ersetzen; `unreadable`: nicht zu lesen oder
   * neuerer Fassung, die Datei bleibt stehen.
   */
  read(): Promise<{ fingerprint: string | undefined; pending?: string } | { reason: 'broken' | 'unreadable' }>
  /**
   * Ersetzt den ganzen Inhalt. `pending` kündigt ein Zertifikat an, das Minimap eben erzeugt hat und gleich ablegt; der
   * bekannte Fingerabdruck, beim ersten Start keiner, bleibt bis dahin stehen. Eine kaputte Datei bleibt als Sicherung
   * daneben; eine neuerer Fassung ersetzt es nie (A28).
   */
  write(fingerprint: string | undefined, pending?: string): Promise<{ ok: true } | WriteFailure>
}

# agenten-zugriff/32: `minimap serve` startet den Kern ohne Fenster

Geprüft auf `1400336ca44052d750b0b4b4dbaf406e46ea39e9`, 25. Dezember 2026: Wächter und Angreifer, je mit Gegenprüfer. **Kein P0, zwei P1. Hält, nicht mergen.** Die Merges `f95aa19ae` (Stand mit #351) und `b78d4241a` ändern am eigenen Code nichts; die Handauflösung in `f95aa19ae` ist richtig.

**Hält stand:** kein zweiter Kern und kein zweiter Schreiber im selben Profil, kein Weg am Tor vorbei, keine stille Zustimmung. Das Programm wird über den wirklichen Pfad der CLI gesucht, nie über `PATH`. App mit Fenster und Autopilot sind unverändert. E260 ist gebaut. Vier geänderte `expect`-Zeilen, nur der neue Text zu `app-not-running`.

| Kriterium | Urteil |
| --- | --- |
| 1 bis 4, 6 | erfüllt |
| 5 Programm im Paket finden | teilweise: Pfade je System geprüft, der Start aus dem gebauten Paket fehlt |
| 7 bereit in 5 s | teilweise: Linux 977 bis 1408 ms, Windows und macOS fehlen |

## SERVE-1. P1 · Ein Signal an den Kern geht am geordneten Ende vorbei

**Stelle:** `src/main/adapters/core-channel.ts:13` (`onSignal`), `src/main/app/serve-core.ts`, `src/main/app/quit-flow.ts` (`requestIfQuiet`)

**Beleg:** Der Kern meldet sich für SIGTERM und SIGINT an, bevor Electron bereit ist. Electron ersetzt den Handler danach durch seinen eigenen und meldet nur `before-quit`. Von allen vier Lesern mit dem echten Electron 45.7.0 nachgestellt. Folgen bei `kill`, `systemctl stop` oder Herunterfahren:

- **Es läuft noch etwas, keine Anzeige** (`--ozone-platform=headless`): Die Rückfrage als Dialog lässt Electron sofort abstürzen (SIGTRAP, Exitcode 133). Kein Schritt des Beendens läuft, die Arbeit bricht ab. Das widerspricht E263.
- **Es läuft noch etwas, mit Anzeige:** Der Ablauf bleibt auf `asking`. Jedes Strg+C meldet dann `busy`, auch wenn nichts mehr läuft.
- **Die Tür öffnet noch:** Das Ende wird nicht aufgehalten, die Datei der Tür kann liegen bleiben.

Strg+C an der CLI ist nicht betroffen, es geht als Zeile an den Kern. Der Test „endet geordnet (signal)“ ruft nur eine Ersatzleitung und sieht den Fehler nicht.

**Vorschlag:** Signale erst nach `whenReady()` anmelden, SIGHUP dazu. Im Betrieb mit `serve` ohne Anzeige nie einen Dialog öffnen, auf keinem Weg. Test mit einem echten Signal an die Prozesskennung des Kerns, mit und ohne laufende Arbeit.

## SERVE-2. P1 · Windows: Endet die CLI, beendet Windows den Kern hart

**Stelle:** `src/main/adapters/core-launcher.ts:77` (`detached: system !== 'win32'`)

**Beleg:** Aus der Quelle von libuv (`src/win/process.c`), nicht am Gerät gemessen. Ein nicht abgelöstes Kind steckt in einem Job-Objekt mit `KILL_ON_JOB_CLOSE`. Endet `minimap.exe` durch Absturz oder ein geschlossenes Terminal, beendet Windows den Kern im selben Moment. Laufende Arbeit bricht ab, das widerspricht E256 mit E263 und den Kopfkommentaren. Der eigene E2E-Fall „Stirbt die CLI, bleibt kein Kern zurück“ müsste unter Windows scheitern.

**Vorschlag:** `detached: true` auch unter Windows, danach den E2E-Fall dort laufen lassen, ergänzt um laufende Arbeit.

## P2

| Nr. | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| SERVE-3 | `src/main/app/phases/surface.ts:77`, Ende von `runServe` in `minimap-serve.ts` | Ein zweites `serve`, während der erste Kern noch startet, öffnet dort ein Fenster und meldet selbst `start-failed` | dem zweiten Start mitgeben, dass er `serve` ist, und kurz auf die Tür warten; als Kriterium in 33 |
| SERVE-4 | `core-launcher.ts:65`, Ticket 33, Kriterium 2 | Läuft unter Linux ein Kern ohne Anzeige, bleibt ein späterer Start der App am Desktop ohne sichtbares Fenster (aus dem Code, nicht nachgestellt) | als Kriterium in 33: als Wort sagen oder den ruhenden Kern ablösen |
| SERVE-5 | `core-launcher.ts`, `spawn` | Manche Startfehler wirft `spawn` sofort (nachgestellt: `ETXTBSY` während eines Updates), die CLI sagt dann nur `minimap: failed` | fangen und als `start-failed` melden, mit Test |
| SERVE-6 | `docs/architecture.md:196`, `docs/breaking-changes.md` | Die Ist-Tabelle sagt noch, ohne Fenster laufe nur der Autopilot; `serve` mit seinen Gründen und Exitcodes fehlt in den Änderungen | nachführen |

## Die zwei Lücken, die der Bau selbst gemeldet hat

1. **Sandbox-Projekt hält Strg+C auf: besteht nicht.** `mayAsk` in `src/main/app/sandbox-quit-parts.ts:75` verlangt ein bereites Fenster, ohne Fenster ist es immer `false`. Beim Ende löscht der Kern dann nur unveränderte Sandboxes ohne Arbeit darin.
2. **Verlierer meldet `start-failed`:** bestätigt, SERVE-3.

Die bekannte Abweichung (Terminal zu, der Kern wartet, bis nichts mehr läuft) ist seit E263 richtig; unter Windows gilt sie erst mit SERVE-2.

**Für agenten-zugriff/33:** E263 fehlt dort noch im Wortlaut der Kriterien. Nicht geprüft: Windows, macOS, das gebaute Paket, AppImage, zwei echte Starts zugleich, der E2E-Fall.

## Nachprüfung am 25. Dezember 2026

Prüfer und Gegenprüfer auf `cdc3d1a896b0fcaf0d5642ee39fdb3f9be022931` (`pr-369/agenten-zugriff-32`). **SERVE-1, 2, 5 und 6 sind weg, der Branch darf nach `pr-369/stand-m2`.** Mit echtem Electron (Zusammenbau und Tür als Ersatz): Einzelne Signale enden immer mit Exitcode 0 und ohne Türdatei, laufende Arbeit läuft zu Ende, kein Dialog. Keine `expect`-Zeile gelockert, der Merge des Standes verliert nichts. SERVE-3 und 4 bleiben bei Ticket 33.

- **SERVE-7 (P2).** Zweimal dasselbe Signal im Abstand weniger Millisekunden kurz vor `whenReady` beendet den Kern hart, die Türdatei bleibt liegen (2x SIGTERM: 6 von 12 Läufen). Folgenlos: Es läuft noch keine Arbeit, die CLI meldet `app-not-running`, der nächste Start schreibt neu. Der Kopfkommentar in `src/main/app/serve-core.ts` sagt es anders; ihn zu berichtigen genügt.
- **Noch nicht belegt:** SERVE-2 unter Windows. Der E2E-Fall „Stirbt die CLI“ mit laufender Arbeit muss dort laufen, bevor M2 abgenommen wird. Auch macOS, das gebaute Paket und ein Signal mit echter Anzeige sind offen.

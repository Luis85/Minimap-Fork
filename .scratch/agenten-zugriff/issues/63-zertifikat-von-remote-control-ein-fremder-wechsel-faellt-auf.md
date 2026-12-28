# 63: Zertifikat von Remote Control: Ein fremder Wechsel fällt auf

**What to build:** Remote Control startet nicht still mit einem Zertifikat, das der Besitzer nicht kennt.

**Type:** task

**Blocked by:** 59

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 84, 149, 169, 188, 229

**Anforderungen:** A11, A23, A26, A28

Zertifikat und Schlüssel bleiben unter `~/.minimap-remote/`; wer dort schreiben kann, kann heute den Schlüssel des Servers bestimmen (`src/main/adapters/remote-control/identity.ts`, Funktion `identity`). Grenze des Schutzes (ADR `0054`, „Folgen“): Das Ticket erkennt einen Tausch, nicht das Lesen von `local.pem`; wer den Schlüssel liest, braucht keinen Tausch. Fingerabdruck und Zertifikat liegen im selben Konto; ein Prozess dort kann beide ändern (E84). Zu Kriterium 5: Der Ordner hängt am Konto, nicht am Profil (`join(homedir(), '.minimap-remote')` in `src/main/adapters/remote-control/index.ts`). Zu Kriterium 6: Welche Zugriffsliste der Ordner unter Windows trägt, ist nicht gemessen. Entschieden mit E188; Abwägung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 15.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die zweite Fassung des Entwurfs vom 25. Dezember 2026 (E195 bis E208) hat die dritte Prüfung nicht bestanden ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md)): kein P0; „HTTP auf Loopback“ ist ohne offenen P1, fünf P1 betreffen Geräte am Tor. Freigegeben am 25. Dezember 2026 (E229): HTTP auf Loopback ist nach der dritten Prüfung ohne offenen P1.

**Zweite Fassung (25. Dezember 2026):** Die Kriterien sind nach den Befunden N1 bis N16 der [zweiten Prüfung](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md) und nach E195 bis E208 überarbeitet; welcher Befund wo steht, nennt die Erhebung in Teil 19.

**Runde 21 (25. Dezember 2026):** Die Entscheidungen E219 bis E224 und E234 bis E236 sind eingearbeitet. Stand je Befund der dritten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 19.5.

## Abnahmekriterien

- [x] Der Fingerabdruck des Zertifikats, mit dem Remote Control zuletzt lief, steht im Profil beim Bestand der Geräte.
  - Prüfung: standard · Test: Wert nach dem ersten Start · manual
  - Beleg: test · `tests/unit/main/remote-control/certificate.test.ts` grün: Wert nach dem ersten Start, danach derselbe ohne Zeile im Journal; Ort neben dem Bestand in `tests/unit/main/app/agent-api-host-parts.test.ts` · 767763d5
  - Beleg: test · `tests/unit/main/remote-control/certificate.test.ts` grün: Scheitert das Ablegen von `local.pem`, bleibt der bisherige Fingerabdruck; aus und gleich wieder ein, bekannt ist das Zertifikat des laufenden Servers · a079f4adc
- [x] Weicht der Fingerabdruck beim Einschalten ab (ein hinterlegtes `cert.pem`, eine ersetzte `local.pem`), startet der Server nicht: Das Fenster nennt den Zustand als Wort, und erst die Bestätigung des Besitzers übernimmt das neue Zertifikat. Die Bestätigung steht im Journal der Erteilungen.
  - Prüfung: critical · Test mit einem ausgetauschten Zertifikat, mit und ohne Bestätigung · manual
  - Beleg: test · `tests/unit/main/remote-control/certificate.test.ts` grün: ersetzte `local.pem` und hinterlegtes `cert.pem`, mit und ohne Bestätigung, am echten HTTPS-Server; eine Bestätigung für ein inzwischen getauschtes startet nichts · 767763d5
  - Beleg: test · `tests/unit/main/app/paired-devices.test.ts` und `tests/unit/main/agent-api/devices/handlers.test.ts` grün: im ganzen Zusammenbau, Zeile im Journal, jeder andere Aufrufer bekommt `human-only` · 767763d5
  - Beleg: test · `tests/unit/renderer/src/components/sessions/RemoteControl.test.ts` grün: der Zustand als Wort, beide Fingerabdrücke, der Knopf bestätigt genau den gezeigten · 767763d5
- [x] Erzeugt Minimap selbst ein neues Zertifikat (abgelaufen, neue Adresse), braucht es keine Bestätigung; das Journal nennt den Wechsel.
  - Prüfung: standard · Test mit abgelaufenem Zertifikat · manual
  - Beleg: test · `tests/unit/main/remote-control/certificate.test.ts` grün: abgelaufenes bekanntes Zertifikat, Start ohne Frage, Zeile `certificate-renewed`; ein abgelaufenes fremdes fragt · 767763d5
  - Beleg: test · `tests/unit/main/remote-control/certificate.test.ts` und `tests/unit/main/agent-api/remote-certificate.test.ts` grün: Eine Erneuerung, die beim Ablegen scheitert oder danach abbricht, geht beim nächsten Einschalten ohne Frage zu Ende · a079f4adc
- [x] Fehlt der gespeicherte Fingerabdruck oder ist er unlesbar, während der Bestand Geräte nennt, gilt der strengste Wert (A28): Der Server startet nicht, bis der Besitzer bestätigt. Nur ohne Fingerabdruck und ohne Geräte ist es ein erster Start.
  - Prüfung: critical · Test je Fall: kein Fingerabdruck und kein Gerät; kein Fingerabdruck und ein Gerät; unlesbarer Fingerabdruck · manual
  - Beleg: test · `tests/unit/main/remote-control/certificate.test.ts` grün: kein Fingerabdruck und kein Gerät; kein Fingerabdruck und ein Gerät; unlesbarer Fingerabdruck mit und ohne Gerät · 767763d5
  - Beleg: test · `tests/unit/main/agent-api/remote-certificate.test.ts` grün: auch ein kaputter oder unlesbarer Bestand und einer, dessen Gerät nicht gilt, zählen als Geräte · 767763d5
  - Beleg: test · `tests/unit/main/remote-control/certificate.test.ts` und `tests/unit/main/agent-api/remote-certificate.test.ts` grün: Auch ein erster Start, dessen Ablegen scheiterte, bleibt ein erster Start; ein angekündigtes Zertifikat neben Geräten fragt · a079f4adc
- [x] Zwei Profile eines Kontos teilen `~/.minimap-remote/local.pem`. Erneuert Minimap das Zertifikat aus einem Profil, sieht das andere beim nächsten Einschalten einen Wechsel, den es nicht selbst erneuert hat, und fragt nach wie in Kriterium 2. Kein Profil übernimmt ein Zertifikat still; `docs/remote-control.md` nennt den Fall.
  - Prüfung: standard · Test mit zwei Profilen und einem gemeinsamen Ordner: erneuern in einem, einschalten im anderen · manual
  - Beleg: test · `tests/unit/main/remote-control/certificate.test.ts` grün: zwei Profile, ein Ordner, erneuert im einen, das andere fragt; `docs/remote-control.md`, „Wenn sich das Zertifikat geändert hat“ · 767763d5
- [ ] Schlüssel und Zertifikat kann nur das Konto des Nutzers lesen (A26): unter macOS und Linux mit `0600` im Ordner `0700`, wie heute; unter Windows, wo diese Rechte nichts bewirken, über die Zugriffsliste von Ordner und Datei, ohne Eintrag für „Jeder“ oder „Benutzer“. Für den Fingerabdruck im Profil gilt Kriterium 8 aus 59.
  - Prüfung: standard · Test je System (`*.platform.test.ts`); unter Windows liest der Test die Zugriffsliste · manual

## Comments

- 2026-12-26 (Bau, 767763d5): Ob der Server startet, entscheidet `src/main/agent-api/remote-certificate.ts`; der Fingerabdruck liegt in `userData/agent-api/remote-certificate.json` neben `devices.json` (Port `src/main/ports/certificate-file.ts`).
  - **Neue Operation,** nur für den Menschen: `devices.accept-certificate`. Sie nimmt nur den Fingerabdruck an, der gerade wartet. `AGENT_API_VERSION` ist nicht gehoben; das macht die Leitung je Welle.
  - **Kriterium 6 ist offen:** `0600` im Ordner `0700` ist unter Linux geprüft (`tests/unit/main/adapters/remote-control/identity.platform.test.ts`). Der Test liest unter Windows die Zugriffsliste von Ordner und Datei im Benutzerordner und lief dort noch nie, ebenso der ganze Test unter macOS. Zu tun: den Lauf der Plattform-Jobs ansehen (Label `alle-systeme`), dann abhaken. Unter Windows setzt Minimap keine eigene Liste; zeigt der Lauf dort „Jeder“ oder „Benutzer“, fehlt noch Code.
  - **Strenger als heute:** Ordner und `local.pem` mit zu weiten Rechten stellt Minimap bei jedem Einschalten zurück. `cert.pem` und `key.pem` behalten ihre eigenen Rechte, denn sie gehören dem Nutzer; der Ordner schließt sie ab.
  - **Strenger als der Wortlaut,** Minimap erzeugt neu und fragt trotzdem: wenn `local.pem` gelöscht ist oder das abgelaufene nicht das bekannte war. Als selbst erneuert zählt nur, was genau das bekannte ersetzt. Ein unlesbarer Fingerabdruck fragt auch ohne Geräte.
  - **Lässt sich Zeile oder Fingerabdruck nicht schreiben,** startet der Server nicht (`certificate-not-saved`), auch beim ersten Mal. Steht die Zeile schon und nur die Datei scheitert, bleibt die Zeile stehen; beim nächsten Mal kommt eine zweite dazu.
  - **Bestehende Nutzer** merken nichts: Nach dem Umzug aus 59 gilt kein Gerät, also ist es ein erster Start. Wer mit dem Zwischenstand nach 59 schon gekoppelt hat, bestätigt einmal.
  - **Grenzen:** Der erste Start übernimmt, was im Ordner liegt, ohne Zeile im Journal. Der Verbindungstest `--test-remote-control` nutzt denselben Ordner ohne Profil; erneuert er das Zertifikat, fragt danach die App. Wer mit beiden Profilen oft das Netz wechselt, bestätigt je Wechsel im anderen.
  - **Nicht geprüft:** E2E und die laufende App (Sichtprüfung des Dialogs, Vergleich mit einem echten Handy). Job 18 ist mitgezogen: Er räumt den Fingerabdruck mit dem Zertifikat weg.
- 2026-12-26 (Behebung nach unabhängiger Prüfung, a079f4adc): Der Befund P2 stimmt und ist behoben.
  - **Ursache:** Der Fingerabdruck eines neuen Zertifikats stand im Profil und im Journal, bevor `local.pem` geschrieben war. Scheiterte das Ablegen, fragte das nächste Einschalten nach einem Wechsel, den es nie gab.
  - **Jetzt:** Der Kern kündigt das neue im Profil an (`pending` neben `fingerprint`), legt es ab, schreibt die Zeile und merkt es zuletzt. Bis dahin gilt das bisherige, beim ersten Start keines. Bricht es dazwischen ab, führt das nächste Einschalten die Übernahme ohne Frage zu Ende.
  - **Anders als vorgeschlagen:** Zeile und Fingerabdruck folgen auf das Umbenennen, statt davor zu stehen und zurückgenommen zu werden. Eine Rücknahme könnte selbst scheitern, und das Journal nennte eine Erneuerung, die es nie gab. Der Server läuft weiterhin nie ohne die Zeile.
  - **Nachbarstellen:** Scheiterte das Ablegen eines Zertifikats, das eine Bestätigung braucht, bot das Fenster es trotzdem zum Übernehmen an; jetzt wartet nur, was abgelegt ist. Wer aus- und gleich wieder einschaltete, konnte mit einem anderen Zertifikat laufen, als im Ordner lag; jetzt prüfen zwei Starts nacheinander.
  - **Grenze:** Lässt sich nach dem Ablegen die Zeile oder der Fingerabdruck nicht schreiben, liegt das neue schon im Ordner; der Server startet nicht, und der nächste Versuch übernimmt es ohne Frage. Ein zweites Profil fragt dann wie in Kriterium 5.
  - **Nicht geprüft:** der echte `rename`-Fehler unter Windows (im Test nachgestellt), E2E und die laufende App.
- 2026-12-27 (Behebung nach der Prüfung von Paket 13, 8113ccfbf): Lassen sich Fingerabdruck oder `local.pem` nicht schreiben, steht der Fehlercode des Systems im Protokoll (`write-failed (ENOSPC)`, `keep-failed (EPERM)`), nie der Pfad; geprüft in `tests/unit/main/remote-control/certificate.test.ts`. Alles Weitere steht bei agenten-zugriff/59. Kriterium 6 bleibt offen.
- 2026-12-27 (Behebung nach der Nachprüfung von Paket 13, af44c68f8): Am Zertifikat ändert sich nichts; die Punkte betreffen die Geräte und stehen bei agenten-zugriff/59. Kriterium 6 bleibt offen.
- 2026-12-27 (Behebung nach der dritten Prüfung von Paket 13, 9818b446c): Beim Abgleich mit dem Befund aus agenten-zugriff/59 gefunden: Lag während des Speicherns einer Bestätigung schon ein weiteres Zertifikat vor, verschwand die Frage danach aus dem Fenster, bis zum nächsten Einschalten. Jetzt bleibt sie stehen (`tests/unit/main/agent-api/remote-certificate.test.ts`). Übernommen wurde dabei nie ein unbestätigtes. Kriterium 6 bleibt offen.

# 59: Gerätetokens als Teil des Kerns, mit Bestand im Profil

**What to build:** Die Gerätetokens von Remote Control werden ein Teil des Kerns wie die Client-Tokens: nur als Hash, mit Zeit der Kopplung, Ablauf und Rechten je Gerät, abgelegt im Profil und gegen das Journal abgeglichen.

**Type:** task

**Blocked by:** 45, app-rahmen/119, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 132, 136, 148, 149, 169, 207, 208, 187, 229

**Anforderungen:** A11, A23, A26, A28

Abgleich, Frist und Umzug gegen den Code von heute und von #358: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 14. Zertifikat und Schlüssel bleiben unter `~/.minimap-remote/` (Teil 15). Ein Gerät ist an keinen Ordner gebunden (E148). Grenze des Abgleichs: Journal und Bestand liegen im selben Profil; er macht einen einzelnen fremden Eintrag unwirksam und sichtbar und schützt nicht vor einem Prozess im Konto, der beide fälscht (E84, E207; ADR `0054`, „Folgen“). Zu Kriterium 8: Der Code von heute schreibt mit `mode: 0o600` (`src/main/adapters/remote-control/identity.ts`), was unter Windows nichts bewirkt; welche Zugriffsliste ein Profilordner dort trägt, ist nicht gemessen. Aus E149 abgeleitet, vom Nutzer nicht eigens entschieden: die Verwaltung ohne laufenden Server (Kriterium 7). „Ein Recht ohne Zeile gilt als aus“ (Kriterium 3) hat der Nutzer mit E208 entschieden, das neue Koppeln nach dem Umzug (Kriterium 5) mit E187. Stand je Befund der ersten und der zweiten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18 und 19.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die zweite Fassung des Entwurfs vom 25. Dezember 2026 (E195 bis E208) hat die dritte Prüfung nicht bestanden ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md)): kein P0; „HTTP auf Loopback“ ist ohne offenen P1, fünf P1 betreffen Geräte am Tor. Freigegeben am 25. Dezember 2026 (E229): HTTP auf Loopback ist nach der dritten Prüfung ohne offenen P1.

**Zweite Fassung (25. Dezember 2026):** Die Kriterien sind nach den Befunden N1 bis N16 der [zweiten Prüfung](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md) und nach E195 bis E208 überarbeitet; welcher Befund wo steht, nennt die Erhebung in Teil 19.

**Runde 21 (25. Dezember 2026):** Die Entscheidungen E219 bis E224 und E234 bis E236 sind eingearbeitet. Stand je Befund der dritten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 19.5.

## Abnahmekriterien

- [x] Der Bestand der Geräte liegt im Profil als Register, das Rechte trägt. Je Gerät stehen Kennung, Hash, Zeit der Kopplung, Ablauf und die zwei Rechte („Zusatzrechte“, „Sessions starten“); ändern kann sie nur `owner`.
  - Prüfung: critical · Test je Art von Aufrufer · manual
  - Beleg: test · `tests/unit/main/agent-api/devices/handlers.test.ts` grün: eigener Agent, eigener Lauf, fremder Client und Erweiterung bekommen `human-only`, ein Gerätetoken `no-caller`; nur das Fenster ändert · ae2218b3
  - Beleg: test · `tests/unit/main/app/paired-devices.test.ts` grün: im ganzen Zusammenbau, auch über die CLI; Form des Eintrags in `tests/unit/main/agent-api/paired-devices.test.ts` · ae2218b3
- [x] Koppeln, Widerrufen und jede Änderung eines Rechts schreiben eine Zeile ins Journal der Erteilungen, mit Kennung und Hash des Geräts, nie mit dem Token.
  - Prüfung: standard · Test: Einträge im Journal; Test sucht das Token · manual
  - Beleg: test · `tests/unit/main/agent-api/paired-devices.test.ts` grün: je Änderung eine Zeile mit Kennung und Hash; Token weder in Journal, Bestand noch Protokoll, auch in `tests/unit/main/app/paired-devices.test.ts` · ae2218b3
- [x] Beim Start und bei jedem Einschalten von Remote Control gleicht der Kern den Bestand mit dem Journal ab (E169, E207). Es gilt der Stand, der sich je Gerät aus der Folge der Zeilen ergibt: Ein Eintrag ohne Zeile seiner Kopplung gilt nicht, auch wenn nur sein Hash abweicht; ein Recht ohne Zeile seiner Erteilung gilt als aus (E208). Widerruf und Entzug gewinnen immer über eine ältere Zeile: Ein Gerät, dessen letzte Zeile ein Widerruf ist, und ein Recht, dessen letzte Zeile ein Entzug ist, gelten nicht, auch wenn der Bestand sie wieder nennt. Der Abgleich liest auch die gedrehten Dateien des Journals. Das Fenster nennt solche Einträge als Wort.
  - Prüfung: critical · Test mit einem fremden Eintrag, mit geändertem Hash und mit einem von Hand gesetzten Recht; Test: ein widerrufenes Gerät, von Hand wieder eingetragen, gilt nicht, und sein altes Token ergibt keinen Aufrufer; Test: ein entzogenes Recht, von Hand wieder gesetzt, gilt als aus; Test: Eine Kopplung gilt weiter, nachdem das Journal gedreht wurde · manual
  - Beleg: test · `tests/unit/main/agent-api/paired-devices.reconcile.test.ts` grün: fremder Eintrag, geänderter Hash, Recht von Hand, widerrufenes Gerät und entzogenes Recht von Hand wieder gesetzt, gedrehtes Journal · ae2218b3
  - Beleg: test · `tests/unit/main/remote-control/shares.test.ts` (Abgleich vor dem Server) und `tests/unit/renderer/src/components/sessions/RemoteControl.test.ts` (Wörter im Fenster) grün · ae2218b3
  - Beleg: test · `tests/unit/main/agent-api/paired-devices.unread.test.ts` grün: Kopplung und nachgeholter Entzug lassen einen ungelesenen Bestand stehen · d4b350ba
- [x] Die Frist eines Tokens ist beim Lesen auf 90 Tage ab der Zeit der Kopplung aus dem Journal begrenzt; ein späterer Ablauf in der Datei wird gekürzt, nicht übernommen (E169).
  - Prüfung: critical · Test mit einem verlängerten Ablauf · manual
  - Beleg: test · `tests/unit/main/agent-api/paired-devices.reconcile.test.ts` grün: verlängerter Ablauf und spätere Zeit der Kopplung in der Datei, beides gekürzt auf 90 Tage ab der Zeile · ae2218b3
- [x] Umzug: Die Datei unter `~/.minimap-remote/` wird einmal gelesen. Für ihre Einträge gibt es keine Kopplung im Journal, also gilt keiner (E169): Jedes Gerät koppelt einmal neu, und das Fenster sagt das als Wort. Die alte Datei wird im Profil gesichert und am alten Ort gelöscht (A28); ein älterer Build findet dort keinen Bestand mehr.
  - Prüfung: critical · Test mit Daten beider alter Formen; Test: alte Datei weg, Sicherung im Profil · manual
  - Beleg: test · `tests/unit/main/adapters/app-data/device-file.platform.test.ts` grün: beide alte Formen, alte Datei fort, Sicherung im Profil, altes Token gilt nicht; der echte alte Ort in `tests/unit/main/app/agent-api-host-parts.test.ts` · ae2218b3
- [x] Ist die Ablage unlesbar, gilt kein Gerät als gekoppelt.
  - Prüfung: critical · Test mit beschädigter Datei · manual
  - Beleg: test · `tests/unit/main/adapters/app-data/device-file.platform.test.ts` (kein JSON, falsche Form, ohne Liste, neuere Fassung) und `tests/unit/main/agent-api/paired-devices.reconcile.test.ts` grün · ae2218b3
  - Beleg: test · `tests/unit/main/agent-api/paired-devices.unread.test.ts` grün: Bestand oder Journal unlesbar, Ordner fort; so lange gilt kein Gerät, und keines kommt dazu · d4b350ba
- [x] Geräte auflisten, entfernen und ihre Rechte ändern geht auch, während Remote Control aus ist. Ein Widerruf oder Entzug gilt für den nächsten Aufruf und beendet offene Ströme des Geräts sofort.
  - Prüfung: standard · Test bei ausgeschaltetem Server; Test: Strom endet beim Entzug · manual
  - Beleg: test · `tests/unit/main/remote-control/shares.test.ts` grün: auflisten, Rechte ändern, entfernen ohne Server; `tests/unit/main/adapters/remote-control/starts.test.ts` grün: offener Strom endet bei Rechtewechsel und Entfernen · ae2218b3
  - Beleg: test · `tests/unit/main/remote-control/unread-devices.test.ts` grün: Entfernen und Entziehen über `shares.change` mit echten Dateien, während Bestand oder Journal nicht lesbar ist · 8113ccfbf
  - Beleg: test · `tests/unit/main/remote-control/unread-devices.test.ts` und `tests/unit/main/agent-api/paired-devices.unread.test.ts` grün: Ist nur das Journal unlesbar, gilt der Entzug auch nach einem Neustart · af44c68f8
  - Beleg: test · dieselben zwei Dateien grün: „Alle Geräte entfernen“ während eines Abgleichs bei unlesbarem Journal gilt auch nach einem Neustart · 9d87af3fa
- [ ] Den Bestand kann nur das Konto des Nutzers lesen und schreiben (A26): unter macOS und Linux mit den Rechten `0600` im Ordner `0700`; unter Windows, wo diese Rechte nichts bewirken, über die Zugriffsliste, die die Datei vom Profilordner erbt, ohne Eintrag für „Jeder“ oder „Benutzer“.
  - Prüfung: standard · Test je System (`*.platform.test.ts`): Rechte der Datei nach dem Anlegen; unter Windows liest der Test die Zugriffsliste · manual

## Comments

- 2026-12-26 (Bau, ae2218b3): Das Register steht in `src/main/agent-api/paired-devices.ts`, der Abgleich rein in `src/shared/agent-api/device-stand.ts`, die Datei hinter dem Port `src/main/ports/devices.ts` (`userData/agent-api/devices.json`). Der Server bekommt nur `PairedDevices`: erkennen, koppeln, Änderungen hören.
  - **Neue Operationen,** nur für den Menschen und für das ganze Profil (E148): `devices.set-rights`, `devices.revoke`, `devices.revoke-all`. Der Eintrag `native.remote` des Fensters ruft sie am Tor. `AGENT_API_VERSION` ist nicht gehoben; das macht die Leitung je Welle.
  - **Kriterium 8 ist offen:** Rechte `0600` und `0700` sind unter Linux geprüft (`tests/unit/main/adapters/app-data/device-file.platform.test.ts`). Der Test liest unter Windows die Zugriffsliste mit `Get-Acl` und lief dort noch nie, ebenso unter macOS. Zu tun: den Lauf der Plattform-Jobs ansehen (Label `alle-systeme`), dann abhaken.
  - **Abweichung, „ungespeichert“ aus agenten-zugriff/58:** Ein Entzug heißt nur noch dann ungespeichert, wenn weder seine Zeile im Journal noch der Bestand geschrieben ist. Steht die Zeile, gewinnt sie beim nächsten Start.
  - **Strenger als das Ticket:** Hat eine neuere Fassung ins Journal geschrieben, zählen für Geräte nur die Zeilen dahinter, denn ihre Widerrufe kennt diese Fassung nicht. Nach einem Rückschritt der App koppelt also jedes Gerät neu.
  - **Was nicht gilt, bleibt in der Datei,** bis die nächste Änderung an den Geräten den Bestand neu schreibt; so lange nennt es der Dialog, auch nach einem Neustart. Ein Lesen schreibt nichts.
  - **Eine Journalzeile trägt den Hash** des Geräts, anders als bei Client-Tokens (Kriterium 2). Das Fenster zeigt ihn nicht; `access.journal` liefert ihn, aber nur dem Menschen.
  - **Grenzen:** Eine kaputte Zeile im Journal zählt nicht; war es ein Widerruf, schützt nur noch, dass das Gerät im Bestand fehlt. Bei unlesbarem Journal ist kein Gerät zu sehen und darum auch keines einzeln zu entfernen. Bestand und Journal zusammen zu fälschen, hält der Abgleich nicht auf (E84).
  - **Nicht geprüft:** E2E und die laufende App (Sichtprüfung des Dialogs bei ausgeschalteter Freigabe). Job 18 ist mitgezogen: Er räumt den Bestand im Testprofil auf und liest ihn nach „Entfernen“ dort.
  - **Frage:** A23 zählt „Geräte koppeln“ zu dem, was nur der Mensch am Tor auslöst. Das Einschalten und „Weiteres Gerät koppeln“ gehen weiter über den Fensterkanal `native.remote`, der nur Fenstern offensteht, nicht als Operation. Soll das hier noch eine werden? **Empfehlung:** nein, mit agenten-zugriff/49 oder 53, wenn die Freigabe selbst an das Tor zieht; das Koppeln hängt am Einmalcode im Fenster, und kein anderer Aufrufer erreicht den Kanal.
- 2026-12-26 (Behebung nach unabhängiger Prüfung, d4b350ba): Beide Befunde (P2) stimmten und sind behoben, Tests mit echten Dateien in `tests/unit/main/agent-api/paired-devices.unread.test.ts`.
  - **Koppeln bei unlesbarem Journal** ersetzte den Bestand, wenn nur eine ältere, gedrehte Datei unlesbar war. Jetzt endet es mit `not-saved`, bis beides wieder gelesen ist. Der Port unterscheidet dafür `broken` (die nächste Kopplung ersetzt es, der Inhalt bleibt als Sicherung) und `unreadable`.
  - **Nachgeholter Entzug** leerte den Bestand, wenn dazwischen ein Abgleich nichts lesen konnte. Jetzt liest „Erneut versuchen“ oder das nächste Einschalten zuerst neu und schreibt den abgeglichenen Stand; die übrigen Geräte gelten danach wieder.
  - **Dieselbe Schwäche daneben, mit behoben:** Fehlte der Ordner beim Einschalten ganz, galt das leere Journal als gelesen; fehlt darin ein Gerät, das in diesem Lauf schon galt, zählt es jetzt als unlesbar. „Alle Geräte entfernen“ meldete Erfolg, obwohl weder Journal noch Datei davon wussten; jetzt heißt es ungespeichert und wird nachgeholt. Ein Recht, das hinter einem gescheiterten Abgleich an die Reihe kommt, meldet `not-saved` statt Erfolg.
  - **Grenzen:** Wer das Journal im laufenden Betrieb löscht oder die Zeile einer Kopplung darin beschädigt, koppelt erst nach einem Neustart wieder. Fehlt der Ordner schon beim Start, weiß Minimap nichts von früheren Geräten. Bei unlesbarem Journal öffnet sich die Einladung weiter; das Handy erfährt erst beim Koppeln, dass es sich nicht speichern ließ.
- 2026-12-27 (Behebung nach der Prüfung von Paket 13, 8113ccfbf): Beide Befunde (P2) stimmten und sind behoben.
  - **P2-1, „Entfernen“ ohne Wirkung:** War Bestand oder Journal beim letzten Abgleich nicht lesbar, bleibt ein Widerruf oder Entzug jetzt für die Kennung vorgemerkt. Minimap liest dabei sofort neu und trägt ihn ein, sobald das Journal das Gerät nennt, bevor eines gilt. Bis dahin heißt er `removal-unsaved` oder `right-unsaved`, also „Getrennt, aber nicht gespeichert“ mit „Erneut versuchen“; kein neuer Text. Ist nur `devices.json` unlesbar, steht der Widerruf sofort im Journal. Eine Erteilung heißt so lange `right-not-granted`.
  - **P2-2, Grund im Protokoll:** Jede Datei über `src/main/adapters/private-file.ts`, die ein Port meldet, nennt jetzt den Fehlercode des Systems, etwa `write-failed (ENOSPC)`: Geräte, Umzug des alten Bestands, Zertifikat und Fingerabdruck, Client-Tokens (bisher ohne Zeile), Token des MCP-Endpunkts und das Geheimnis der Journalnamen. Nie die Meldung, denn sie nennt den Pfad. Antworten der Operationen bleiben unverändert.
  - **Grenzen:** Endet Minimap, bevor das Journal wieder lesbar war, ist der vorgemerkte Entzug verloren; der Text im Fenster sagt es. Ein gescheitertes Schreiben des Journals selbst und der Body für `az` (kein Protokoll an dieser Stelle) nennen weiter keinen Code.
  - **Nicht geprüft:** E2E, die laufende App, Windows und macOS. Kriterium 8 bleibt offen.
- 2026-12-27 (Behebung nach der Nachprüfung von Paket 13, af44c68f8):
  - **P2-1, Entzug beim Neustart verloren:** Ist nur das Journal unlesbar, schreibt Minimap den gelesenen Bestand ohne das entfernte Gerät zurück, bei einem Rechteentzug nur mit diesem Recht auf `false`. Das geschieht nur, wenn jede Kennung darin steht, die noch fehlt; sonst bleibt die Datei stehen, und der Entzug heißt ungespeichert. Die Vormerkung fürs Journal bleibt, bis es wieder lesbar ist. Damit ist die erste Grenze der Behebung 8113ccfbf überholt.
  - **Folge:** Ein solcher Entzug heißt nicht mehr „nicht gespeichert“, denn der Bestand hat ihn. Drei Tests aus 8113ccfbf und d4b350ba, die das Gegenteil festhielten, nennen jetzt das neue Verhalten.
  - **Dasselbe für ein Gerät, das in diesem Lauf galt:** Konnte Minimap den Entzug zuerst nirgends schreiben, geht er ebenso in den Bestand, sobald nur noch das Journal fehlt.
  - **P3-1:** Ein Fall blieb, nämlich ein Entzug, der sich erst kurz vor dem Beenden wieder speichern ließe. Darum gibt es beim Beenden den Schritt `devices.save`; ohne offenen Entzug tut er nichts.
  - **P3-2:** Die Texte `removal-unsaved` und `right-unsaved` sagen jetzt, was nach einem Neustart gilt (deutsch und englisch).
  - **P3-3:** Wechselt am Geheimnis der Journalnamen nur der Fehlercode, steht eine neue Zeile im Protokoll.
  - **Grenze:** Sind Bestand und Journal bis nach dem Beenden nicht zu schreiben, gilt nach dem Neustart der alte Stand. Endet Minimap vor der Zeile im Journal, fehlt sie dort: Wer das Gerät danach von Hand oder aus einer Sicherung wieder in die Datei einträgt, macht es wieder gültig.
  - **Nicht geprüft:** E2E, die laufende App, Windows und macOS. Kriterium 8 bleibt offen.
- 2026-12-27 (Behebung nach der dritten Prüfung von Paket 13, 9d87af3fa): Der Befund (P2) stimmte und ist behoben.
  - **„Alle Geräte entfernen“ während eines Abgleichs:** Kam es bei unlesbarem Journal, während Minimap den Bestand las, schrieb der Abgleich ihn mit allen Geräten zurück und meldete Erfolg. Jetzt schreibt er den leeren Bestand. Lässt der sich nicht schreiben, heißt der Entzug ungespeichert.
  - **Dieselbe Schwäche beim Koppeln, mit behoben:** Las eine Kopplung gerade einen kaputten Bestand neu, stand ihr Gerät nach „Alle Geräte entfernen“ in der Datei und im Fenster als fremder Eintrag. Gültig war es nicht. Jetzt endet sie vor jeder Zeile mit `not-saved`.
  - **Anders als vorgeschlagen:** `amend` prüft nicht eigens auf eine leere Liste. Offen ohne einzelnen Entzug ist nur „alle entfernt“, und dann läuft es nicht mehr.
  - **Grenze:** Leert „Alle Geräte entfernen“ den Bestand bei unlesbarem Journal, fehlen die Zeilen dort auch später: Wer die Geräte danach von Hand oder aus einer Sicherung wieder einträgt, macht sie wieder gültig.
  - **Nicht geprüft:** E2E, die laufende App, Windows und macOS. Kriterium 8 bleibt offen.
- 2026-12-27, vor der Lieferung gefunden und behoben: Der neue Schritt `devices.save` hielt jedes Beenden der App kurz an, auch wenn nichts zu speichern war (`compose.test.ts`, `serve-core.test.ts` rot). `save()` antwortet jetzt nur mit einem Versprechen, wenn ein Entzug noch fehlt; sonst endet die App sofort wie vorher.
- 2026-12-27 (drei Punkte aus der Nachprüfung von `405926a9e`):
  - **Entfernen nach einem Rechteentzug:** War das Journal unlesbar und nahm der Nutzer einem Gerät erst ein Recht, fehlte danach der Ordner `agent-api` und entfernte er das Gerät, meldete Minimap Erfolg, obwohl nichts dauerhaft stand. Als schon herausgenommen zählt jetzt nur ein Gerät, das im geschriebenen Bestand nicht mehr steht; sonst heißt es ungespeichert und wird nachgeholt.
  - **Text `removal-unsaved`:** „gilt die Kopplung wieder“, denn er steht auch nach „Alle Geräte entfernen“.
  - **Stromausfall:** `writePrivateFile` sichert die Bytes vor dem Umbenennen mit `fsync` und danach den Ordner. Lassen sich die Bytes nicht sichern, bleibt die alte Datei stehen, und das Schreiben gilt als gescheitert; kennt das Dateisystem kein `fsync`, schreibt Minimap wie bisher.
  - **Grenzen:** War das Journal schon beim Start unlesbar und fehlt danach der ganze Ordner, kennt Minimap das Gerät nicht mehr und meldet `not-found`, nach einem vorherigen Rechteentzug `ok: true`; kommt der Ordner zurück, gilt es wieder. Unter Windows lässt sich ein Ordner nicht mit `fsync` sichern; dort kann ein Stromausfall unmittelbar nach dem Umbenennen noch den alten Stand zeigen. Einen echten Stromausfall stellt kein Test nach, geprüft ist die Reihenfolge der Schritte (`tests/unit/main/adapters/private-file.sync.test.ts`).

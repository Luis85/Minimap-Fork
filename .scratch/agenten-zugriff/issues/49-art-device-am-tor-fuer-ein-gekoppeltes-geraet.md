# 49: Art `device` am Tor für ein gekoppeltes Gerät

**What to build:** Ein Aufruf eines gekoppelten Geräts kommt als Art `device` mit der Kennung des Geräts am Tor an und darf nur die feste Liste von Operationen aus E148, E168 und E200 rufen. Für diese Art ist das Tor eine Sicherheitsgrenze, kein Gurt (E167).

**Type:** task

**Blocked by:** 43, 51, 59, 54

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0); offen sind nur Punkte zu Geräten am Tor

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 80, 91, 95, 107, 148, 167, 168, 169, 199, 200, 203, 208

**Anforderungen:** A3, A11, A23, A26

Die feste Liste steht in Kriterium 2; die [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 13, nennt je Kennung die heutige Adresse der Handyseite und den Beleg am Code, ADR `0054` dieselbe Liste. Die Kennungen der zwei Einträge aus sessions/81 folgen im Katalog dem Fach (E146); die Daten am Tor nennen die Kennung, die jenes Ticket vergibt. `remote.projects` baut 61. Die Schreibreservierung für Geräte (E168, E201) prüfen 60 und 61, weil sie das Register aus sessions/71 brauchen. Belege: Das Angebot vor einem Start liest heute Anmeldung und Fähigkeiten des Anbieters (`provider.connection()` und `provider.capabilities()` in `src/main/remote-control/offer.ts`) und die offenen Projekte (`src/main/remote-control/phone-ids.ts`); Pull Requests liest das Handy über `list` und `read` der Fähigkeit `pull-request-view` und nur für offene Projekte (`src/main/remote-control/pulls.ts`); die Sessions geschlossener Projekte kommen aus dem Verzeichnis des Profils (`src/main/remote-control/visible-sessions.ts`). Der Schritt ist 11, nicht mehr 3: Das Ticket braucht den Bestand aus 59. Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden (ADR `0054`, „Offen“): der Name `remote.projects`; dass Pull Requests nur für offene Projekte gelesen werden (Kriterium 5); welche Aufrufe in Kriterium 7 als Auftrag zählen. Drei Angaben der heutigen Handyseite haben keine Kennung in der Liste und brauchen eine Entscheidung; sie stehen in 53, Kriterium 6. Stand je Befund der ersten und der zweiten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18 und 19. Stand nach Pull Request #351: `no-window` ist ein eigener Grund von `view.show` und `view.capture` (`src/shared/agent-api/operations/see-what-the-human-sees.ts`), kein allgemeiner Grund des Tors. Antwortet das Tor damit, kommt er nach `AGENT_API_REASONS`.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die zweite Fassung des Entwurfs vom 25. Dezember 2026 (E195 bis E208) hat die dritte Prüfung nicht bestanden ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md)): kein P0; „HTTP auf Loopback“ ist ohne offenen P1, fünf P1 betreffen Geräte am Tor. Gebaut wird erst, wenn der Nutzer das Gate für dieses Ticket freigibt.

**Entschieden am 25. Dezember 2026:** Die Umgebung eines Geräts ergibt sich aus der Session oder dem Projekt seines Aufrufs; lesen geht ohne offenen Ordner, schreiben und starten nur in offenen (E199; Kriterien 1 und 5). Die feste Liste nennt Kennungen (E200; Kriterium 2).

**Zweite Fassung (25. Dezember 2026):** Die Kriterien sind nach den Befunden N1 bis N16 der [zweiten Prüfung](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md) und nach E195 bis E208 überarbeitet; welcher Befund wo steht, nennt die Erhebung in Teil 19. Die erneute Prüfung steht aus.

## Abnahmekriterien

- [ ] Ein Gerätetoken ergibt einen Aufrufer der Art `device` mit der Kennung des Geräts und seinen Rechten, gebunden an das Profil. Er trägt keine eigene Umgebung: Das Tor nimmt sie je Aufruf aus der Session oder dem Projekt, das die Eingabe nennt, und der Auflöser aus 54 liefert danach die Dienste (E199). `sessions.list` und `sessions.watch` antworten einem Gerät ohne Umgebung, aus dem Verzeichnis der Sessions des Profils. Ein abgelaufenes oder widerrufenes Token und ein Eintrag, der den Abgleich aus 59 nicht besteht, ergeben keinen Aufrufer. Der Schalter `mcpServerMinimap` ändert daran nichts.
  - Prüfung: critical · Test mit gültigem, abgelaufenem und widerrufenem Token und mit einem Eintrag ohne Zeile im Journal; Test mit zwei Ordnern: Derselbe Aufrufer liest je eine Session aus beiden, und der Handler bekommt je die Dienste des Ordners dieser Session; Test: Mit `mcpServerMinimap` aus wird ein Gerät weiter bedient · manual
- [ ] Die feste Liste steht als Daten am Tor, je Kennung mit dem Recht, das sie verlangt, und mit dem Feld der Eingabe, das Session oder Projekt nennt (E148, E168, E200). Mit Kopplung: `sessions.list`, `sessions.get`, `sessions.read`, `sessions.watch`, `sessions.timeline`, `sessions.send`, `sessions.steer`, `pullRequests.list`, `pullRequests.inspect`, `remote.screen` und `remote.input` mit einem Auftrag. Mit „Zusatzrechte“: `sessions.answer` und `remote.input` mit Taste oder Text; Strg+C ist eine Taste. Mit „Zusatzrechte“ oder „Sessions starten“: `sessions.interrupt`. Mit „Sessions starten“: `sessions.start` für native Sessions, `remote.projects` (Kennung und Name der offenen Projekte, ohne Pfad) und die Operationen der zwei Einträge `native.connection` und `native.capabilities` aus sessions/81.
  - Prüfung: critical · Regeltest: Die Daten am Tor nennen genau die Kennungen dieses Kriteriums, je mit ihrem Recht; Test je Operation und je Recht · manual
- [ ] Jede Operation der Liste, direkt und ohne ihr Recht gerufen, wird abgewiesen: ohne Kopplung, ohne „Zusatzrechte“, ohne „Sessions starten“. Ein Test scheitert, wenn eine Operation der Liste keinen solchen Fall hat.
  - Prüfung: critical · Test je Operation ohne ihr Recht; Regeltest über die Liste · manual
- [ ] Eine Operation außerhalb der Liste weist das Tor für `device` mit einem geschlossenen Grund ab, mit jedem Recht. Dazu gehören `pullRequests.workflows` in jeder Form (Läufe und Protokolle der CI) und die übrigen Einträge aus sessions/81: `native.discover`, `native.runtime`, `native.folderFiles`, `native.folderSkills`, `native.folders`.
  - Prüfung: critical · Test mit beiden Rechten und `settings.set`, `sessions.end`, `sessions.rename`, `catalog.list`, `core.status`, `pullRequests.workflows`, `native.discover`, `native.folderFiles` und `native.folderSkills` · manual
- [ ] Ein Gerät liest die Sessions aller Ordner des Profils, ohne dass der Kern dafür einen Ordner öffnet (E199, E80). Schreiben und starten kann es nur in einer Umgebung, die in einem Fenster offen ist; sonst antwortet das Tor `no-window` und stellt nichts zu. Pull Requests und was die Liste vor einem Start nennt, liest es nur für offene Projekte. Ohne Fenster, auch unter `minimap serve`, bleibt es beim Lesen (E148, E203).
  - Prüfung: critical · Test mit geschlossener Umgebung und ohne Fenster, je für eine lesende und eine schreibende Operation; Test: Nach dem Lesen einer Session aus einem geschlossenen Ordner ist keine Umgebung mehr offen als davor · manual
- [ ] Wird ein Recht entzogen oder das Gerät entfernt, gilt das für den nächsten Aufruf, auch für einen, der schon wartet.
  - Prüfung: critical · Test: Entzug zwischen Annahme und Ausführung eines Aufrufs · manual
- [ ] Je Gerät nimmt das Tor in einer Minute höchstens 30 Aufträge (`sessions.send`, `sessions.steer`, `remote.input` mit einem Auftrag) und 6 Starts (`sessions.start`) an (Startwerte, E208). Darüber weist es mit einem geschlossenen Grund ab und stellt nichts zu. Gezählt wird je Gerät, nicht je Verbindung.
  - Prüfung: critical · Test mit gestellter Uhr knapp unter und über jeder Grenze; Test: Zwei Geräte zählen getrennt · manual

## Comments

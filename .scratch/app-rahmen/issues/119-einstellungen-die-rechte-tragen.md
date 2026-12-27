---
stage: verify
---

# 119: Einstellungen, die Rechte tragen

**What to build:** Eine Einstellung mit dem Merkmal „trägt Rechte“ schreibt nur der Besitzer, und bei einem unlesbaren Wert gilt ihr strengster Wert, bei jeder Geltung. Gilt sie je Ordner, liegt sie im Profil je Ordner, nie im Projekt.

**Type:** task

**Blocked by:** 118, 116, agenten-zugriff/43

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 88, 106, 132, 133, 135

**Anforderungen:** A14, A23, A28

Dieses Ticket baut die Regel der Schicht und prüft sie an Definitionen unter `fixtures/`. Die Liste füllen die Tickets, die Definitionen bringen: 133, 137, 138, 139, 140 und erweiterungen/94. Register von Erteilungen liegen außerhalb der Schicht (143, E136).

## Abnahmekriterien

- [x] Das Merkmal tragen die Schlüssel aus E88 (`agentApiAccess`, die Schalter der MCP-Server, `ollamaMcpServers`, `pluginSwitches`, Entwicklungsmodus, Fernzugriff) und aus E132; die Liste steht als Daten neben dem Test. Eine Definition, deren Schlüssel auf der Liste steht, scheitert ohne Merkmal oder ohne strengsten Wert.
  - Prüfung: critical · Regeltest gegen die Liste, mit gutem und schlechtem Fall unter `fixtures/` · manual
  - Beleg: test · `tests/unit/shared/setting-definitions/rights.test.ts` gegen `rights-list.ts` daneben, gute und schlechte Fälle aus `fixtures/app-settings/rights-definitions.json`, bestanden · e5b78758
  - Beleg: test · `tests/unit/shared/setting-definitions/rights.test.ts`: „erkennt Rechte an einem Feld einer Gruppe, auch ohne Eintrag auf der Liste“, bestanden · 8aa8735e4
- [x] Ein Wert aus dem Projektordner unter `.minimap/` wird für einen Schlüssel mit Merkmal nie gelesen.
  - Prüfung: critical · Test: Datei im Projekt mit einem solchen Schlüssel bleibt ohne Wirkung · manual
  - Beleg: test · `tests/unit/main/settings/rights.test.ts`: „liest einen Wert unter .minimap/ nie“, je Form, auch für eine Definition ohne „lokal“ am Typ vorbei, mit Gegenprobe ohne Rechte, bestanden · e5b78758
- [x] Schreiben nimmt die Schicht nur von einem Aufrufer der Art `owner` an; jeder andere bekommt `not-allowed`.
  - Prüfung: critical · Test je Art von Aufrufer · manual
  - Beleg: test · `tests/unit/main/settings/rights.test.ts`: „nimmt von … keinen Wert an“ für `minimap-agent`, `external`, `plugin` und `core`, je Form, bestanden; `tests/lint/einstellungsschicht.test.ts`: den Port hält nur die Schicht, bestanden · e5b78758
- [x] Ist ein Wert unlesbar oder ungültig, liefert die Schicht seinen strengsten Wert, und es gibt eine Komponente, die den Zustand als Wort nennt (E133). Dass dann nichts ohne Klick startet, niemand Zugang bekommt und das Fenster das Wort zeigt, belegt das Ticket, das den Schlüssel in die Schicht bringt (133, 137 bis 140, erweiterungen/94).
  - Prüfung: critical · Test mit Definitionen unter `fixtures/`: Schalter, Liste und Wert je Ordner, je mit beschädigtem Wert; Komponententest für das Wort · manual
  - Beleg: test · `tests/unit/main/settings/rights.test.ts` (Schalter, Liste, Wert und Gruppe je Ordner, beschädigt und unlesbar) und `tests/unit/renderer/src/components/settings/SettingRightsState.test.ts` (Wort in beiden Sprachen), bestanden · 8aa8735e4

## Comments

- 2026-12-26, Umsetzung: Merkmal, strengster Wert, Ablage im Profil und `not-allowed` standen schon mit 117 und 118. Neu sind die Liste `RIGHTS` mit Regeltest, die Tests an `fixtures/app-settings/rights-definitions.json` durch Schicht und Adapter, die Regel über den Port und die Komponente `SettingRightsState`. Rezept: `docs/howto/gespeicherte-einstellung.md`, „Einstellung, die Rechte trägt“.
- Die Liste hat 26 Einträge aus E88 und E132. Zehn haben schon einen Schlüssel; die übrigen liegen in eigenen Dateien und stehen mit Fundstelle und Ticket da. Erst wenn das Ticket mit der Definition den `name` einträgt, prüft der Regeltest sie. Vergisst es Namen und Merkmal zugleich, fällt das hier nicht auf. Eine Definition mit Merkmal, die nicht auf der Liste steht, fällt auf.
- Heute gibt es keine Definition des Kerns; der Regeltest greift für jede, die in `core.ts` dazukommt. Die Definitionen der Kern-Erweiterungen nimmt erweiterungen/94 in `shipped` auf (`rights.test.ts`).
- Über den Wortlaut hinaus: Hat eine Gruppe mit Rechten ein unbekanntes Feld, ist der ganze Wert ungültig, beim Lesen wie beim Schreiben. Bisher fiel das Feld still weg, auch wenn es etwas verbot. Folge: Wer später ein Feld aus einer solchen Definition nimmt, muss alte Werte umziehen, sonst gilt bei ihnen der strengste Wert.
- Über den Wortlaut hinaus: Setzt der Nutzer einen unlesbaren Wert neu, kommt `setting.changed` auch dann, wenn er genau den Wert wählt, der schon galt. Sonst bliebe „Nicht lesbar“ im Fenster stehen.
- 2026-12-26, nach unabhängiger Prüfung behoben: War ein Wert beim Lesen unlesbar und beim Setzen wieder lesbar, blieb `setting.changed` aus, wenn der Nutzer den gespeicherten Wert wählte. Die Schicht merkt sich jetzt je Einstellung und Ordner, was sie seit der letzten Meldung herausgab, und meldet bei `set` einmal, wenn das vom neuen Stand abweicht. Dieselbe Lücke hatten Werte je Ordner und im Projekt, die inzwischen ein anderer Prozess geschrieben hatte; auch sie ist zu. Scheitert das Schreiben, kommt das Ereignis, wenn die Datei anderes sagt als zuvor gelesen. Tests: `tests/unit/main/settings/layer.test.ts`, „Melden, wenn … hier anders gelesen wurde“, je Geltung.
- Grenze: Eine Änderung der Datei von außen meldet weiter erst das nächste `set` dieses Schlüssels, nicht schon das Lesen.
- Grenze zu Kriterium 4: Geprüft ist, dass die Schicht den strengsten Wert liefert und welches Wort die Komponente zeigt („Nicht lesbar · Server aus“). Im Fenster steht das Wort noch nirgends, weil noch keine Einstellung mit Rechten über die Schicht läuft; die Komponente bauen 133, 137 bis 140 oder 121 in ihre Zeilen ein. Dass bei diesem Wert wirklich nichts startet und niemand Zugang bekommt, prüfen dieselben Tickets je Schlüssel.
- Grenze: Fehlt der Eintrag, gilt die Vorgabe, auch wenn jemand die ganze Datei im Profil gelöscht hat.
- Grenze: Kommt eine Definition als fremde Daten (Manifest) und fehlt ihr `strictest`, gibt die Schicht keinen Wert zurück. Der Typ verbietet das nur im eigenen Code; das Schema des Manifests muss es abweisen, falls Nutzer-Erweiterungen das Merkmal je setzen dürfen.
- Offen aus 118 und vor dem ersten Schlüssel zu klären: ob ein Wert je Ordner auch in dessen Worktrees gilt, und der gemerkte Stand für Werte mit Geltung `app`, falls ein zweiter Prozess schreibt.
- **Frage:** `set` weist auch den Kern ab. Wie schreiben dann der Umzug (133, 137 bis 140), die Ordnerwahl des Entwicklungsordners (E213) und der Handler von `inbox.reviewRoles` (E233)? Empfehlung: Der Umzug schreibt über den Mechanismus aus 120, am `set` vorbei und nur solange der neue Wert fehlt. Für die zwei Werte, die `settings.set` nie schreibt, bekommt die Schicht in 140 eine eigene, benannte Methode, die nur den Handler des Besitzers erreicht. `set` bekommt keine Ausnahme für den Kern.
- Nicht geprüft: Windows und macOS, E2E, Bau, CI, die laufende App. `quality:change` gegen den Stand davor: kein neuer Befund.
- 2026-12-26, nach der Gegenprüfung (6cc5eb9e87): Der Haken am letzten Kriterium ist zurückgenommen, denn belegt ist nur ein Teil.
  - Belegt an e5b78758 und erneut an 8aa8735e4: Die Schicht liefert bei beschädigtem Wert und unlesbarer Datei den strengsten Wert, für Schalter, Liste, Wert und Gruppe je Ordner (`tests/unit/main/settings/rights.test.ts`). Belegt an e5b78758: Die Komponente nennt den Zustand als Wort in beiden Sprachen (`tests/unit/renderer/src/components/settings/SettingRightsState.test.ts`).
  - Offen, dass dann nichts ohne Klick startet und niemand Zugang bekommt. Das belegt je Schlüssel das Ticket, das ihn in die Schicht bringt: 133 (Zugriff der Agenten, MCP-Server, Nutzer-Erweiterungen), 137 (Anbieter und Konten), 138 (Aufrufe der CLIs), 139 (Läufe ohne Klick), 140 (Vertrauen und Freigaben) und erweiterungen/94 (`interactionsDefault`).
  - Offen, dass das Fenster das Wort zeigt: Noch baut keine Zeile die Komponente ein. Für „Server aus“ belegt es 133; die Kriterien von 137 bis 140 und erweiterungen/94 nennen das Wort nicht.
- **Frage:** Bleibt das Kriterium hier offen, bis diese Tickets gebaut sind, oder wird es auf den Teil der Schicht eingegrenzt? Empfehlung: eingrenzen, weil 119 laut seiner Einleitung nur die Regel der Schicht baut, und das Wort im Fenster als Kriterium in 137 bis 140 und erweiterungen/94 aufnehmen.
- 2026-12-26, P2-5 behoben: Der Regeltest lehnt Rechte an einem Feld einer Gruppe und andere fremde Merkmale ab, auch wenn der Schlüssel nicht auf der Liste steht. P2-3, soweit es Rechte trifft: Die Schicht liest solche Werte immer frisch (118).
- 2026-12-26: Das letzte Kriterium ist auf den belegten Teil eingegrenzt, wie die Leitung es zur Wahl stellte. Das Wort im Fenster steht jetzt als Kriterium in 137 bis 140 und erweiterungen/94; für 133 stand es schon da.
- 2026-12-26, **Entscheidung des Nutzers** (E325, über die Leitung): `set` weist auch den Kern ab. Nur zwei benannte Wege: der Umzug, wenn der neue Wert fehlt, und in 140 die Methode für E213 und E233.

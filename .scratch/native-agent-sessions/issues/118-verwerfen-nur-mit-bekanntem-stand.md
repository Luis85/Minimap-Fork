---
stage: verify
---

# 118: Verwerfen löscht nur die Fassung, die der Nutzer gesehen hat

**What to build:** Verwirft ein Fenster einen Entwurf eines Arbeitsstands, löscht Minimap nur die Fassung, die dieses Fenster kennt. Hat ein anderes Fenster desselben Projekts inzwischen weitergeschrieben, bleibt dessen neuere Fassung erhalten.

**Type:** bug

**Status:** ready-for-agent

**Blocked by:** 105

**Entscheidung:** E362

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9

## Was passiert

Zwei Fenster desselben Projekts, etwa über Worktrees, haben denselben Entwurf offen. Fenster 1 schreibt weiter, der Text wird gesichert. Fenster 2 kennt nur die ältere Fassung und verwirft. `discardDraft` in `src/main/adapters/sqlite/work-context-writes.ts` löscht die Zeile ohne Vergleich, und mit ihr den neueren Text. Verworfen hat ihn niemand.

Das ist die gemeinsame Ursache hinter mehreren Grenzen aus 105: Schließen, das Ende der Seite ohne Rückfrage und das Übernehmen eines anderen Entwurfs (`adopt`) sichern nur dagegen ab, soweit noch Zeit für eine Antwort bleibt.

## Abnahmekriterien

- [x] Verwerfen nennt die Fassung, die das Fenster kennt. Steht im Bestand eine neuere, bleibt sie stehen, und das Fenster erfährt es als eigenen Grund.
  - Prüfung: critical · Test mit zwei Fenstern und dem echten Bestand, vor der Behebung rot · manual
  - Beleg: test · work-context-drafts.discard.node.test.ts (zwei Fenster, echter Bestand; 9 Fälle vor der Behebung rot) und tests/unit/main/adapters/sqlite/work-context-drafts.test.ts bestanden · 6860d97a1
- [x] Der Nutzer sieht danach, dass es eine neuere Fassung aus einem anderen Fenster gibt, und entscheidet selbst darüber.
  - Prüfung: review · Komponententest, Texte de und en · manual
  - Beleg: test · WorkContextEditor.test.ts bestanden, beide Entscheidungen, Texte de und en · 6860d97a1
- [x] Eine späte Antwort auf ein früheres Sichern überträgt ihren Stand nicht auf einen inzwischen neu geöffneten Entwurf.
  - Prüfung: critical · Test: „Alt“ mit Stand 0 öffnen, „Zwischenstand“ sichern, vor der Antwort weitertippen, verwerfen, aus der noch sichtbaren Liste „Alt“ übernehmen, dann die späte Antwort und noch einmal verwerfen; „Zwischenstand“ bleibt · manual
  - Beleg: test · „eine späte Antwort überträgt ihren Stand nicht …“ in work-context-drafts.discard.node.test.ts bestanden, ohne die Prüfung rot · 6860d97a1
- [x] Schließen, Ende der Seite ohne Rückfrage und Übernehmen verlieren keinen Text mehr, den ein anderes Fenster nur in älterer Fassung verworfen hat.
  - Prüfung: critical · Zufallsprobe `work-context-drafts.random.testutil.ts`: Die Ausnahmen `LOST_BY_DISCARD` sind leer, ein größerer Lauf mit neuen Startwerten bleibt ohne Verlust · manual
  - Beleg: test · work-context-drafts.random.node.test.ts bestanden, die drei Listen sind weg, ihre Startwerte laufen mit · 6860d97a1
  - Beleg: befehl · Probe mit neuen Startwerten ohne Verlust: 900001 bis 905000 offen, 910001 bis 915000 mit Schließen, 920001 bis 922000 `abrupt` · 30042e407
  - Beleg: test · „endet die Seite nach weiterem Tippen neben einem laufenden Sichern …“ und „endet sie, während die Bestätigung noch läuft …“ in work-context-drafts.discard.node.test.ts bestanden, ohne die Behebung rot · 962d113a7
- [x] Ein vom Nutzer verworfener Entwurf, den kein anderes Fenster geändert hat, verschwindet wie heute.
  - Prüfung: standard · Test · manual
  - Beleg: test · „ein Entwurf, den kein anderes Fenster änderte, verschwindet …“ in work-context-drafts.discard.node.test.ts bestanden · 6860d97a1
  - Beleg: test · „sichert ein anderes Fenster denselben Text noch einmal, verschwindet er beim Verwerfen trotzdem“ in work-context-drafts.discard.node.test.ts bestanden, ohne die Behebung rot · 962d113a7
- [x] Vorhandene Entwürfe bleiben nach dem Update lesbar. Braucht der Bestand dafür einen neuen Schritt, nennt `docs/breaking-changes.md`, was eine ältere App damit tut.
  - Prüfung: critical · Test vom heutigen Bestand · manual
  - Beleg: test · „liest, sichert und verwirft Entwürfe eines vorhandenen Bestands …“ in work-context-drafts.test.ts bestanden; kein neuer Schritt am Schema · 6860d97a1

## Comments

- 2026-12-27: Neu geschrieben. Das Verwerfen gehörte zu oberflaechen-architektur/85, das nur lokal bestand und verloren ist. Gefunden bei den Prüfungen zu 105; die Startwerte stehen dort und in der Probe.
- 2026-12-27, gebaut:
  - **Bestand:** `discardDraft` nimmt `draftSaved`, den Sicherungsstand, den das Fenster kennt. Steht eine andere Fassung da oder fehlt die Angabe, bleibt sie, und die Antwort ist der neue Grund `newer-draft`. Ein schon fehlender Entwurf gilt weiter als verworfen. Kein neuer Schritt am Schema, deshalb kein Eintrag in `docs/breaking-changes.md`.
  - **Rufer:** Es gibt nur die Route des Fensters. Eine Operation des Tors für Entwürfe gibt es noch nicht (105 ist noch nicht gebaut), Handy und Erweiterungen erreichen den Eintrag nicht. Das endgültige Löschen eines Stands ruft ihn nicht: Es löscht nach eigener Bestätigung alles, auch die Entwürfe, und ist unverändert.
  - **Fenster:** Nach dem Verwerfen steht im Kopf „Neuere Fassung aus anderem Fenster“, und unter „Weitere Entwürfe“ trägt die Zeile dasselbe Wort mit „Übernehmen“ und „Verwerfen“. Sie öffnet sich beim Zurückkommen nicht von selbst. „Verwerfen“ löscht dort nur die gelistete Fassung.
  - **Eigenes, noch laufendes Sichern:** Meldet der Bestand `newer-draft`, weil das eigene Sichern gerade erst ankam, verwirft das Fenster mit dessen Stand noch einmal. Hat der Nutzer die Zeile inzwischen neu geöffnet, tut es das nicht.
  - **Späte Antwort:** Ihr Stand gilt nur, wenn der offene Entwurf aus dem gesicherten hervorging.
  - **Ende der Seite ohne Rückfrage:** Hier genügte der Vergleich beim Verwerfen nicht. Lief noch ein Sichern, ging Späteres gar nicht mehr hinaus, und eine Ablehnung mit `stale` hörte niemand. Ungesichertes geht jetzt sofort hinaus und nennt mit `fallbackId` eine Ersatz-ID: Statt abzulehnen, legt der Bestand den Entwurf dort an, außer er steht schon genau so in der Zeile oder ist bestätigt.
  - **Probe:** `LOST_BY_DISCARD`, `LOST_BY_DISCARD_CLOSING` und `LOST_WHILE_CLOSING` sind weg, ihre Startwerte laufen als behobene Fälle mit. Als verworfen zählt nur, was das verwerfende Fenster zeigte. Neu ist die Art `abrupt`: Die Seite endet ohne Rückfrage, und keine Antwort erreicht sie mehr.
  - **Grenzen:** Verwirft der Nutzer erst in der Rückfrage beim Schließen und hatte das letzte Sichern bis zum Ende der Seite keine Antwort, bleibt der eigene Entwurf stehen und erscheint beim nächsten Öffnen wieder. Ebenso erscheint nach einer verlorenen Antwort auf das eigene Sichern der eigene Text als „Neuere Fassung aus anderem Fenster“. Welche Fassung neuer ist, merkt sich das Fenster nur, solange es offen ist; danach öffnet der Editor wie bisher den zuletzt gesicherten Entwurf. Wird eine Zeile gesichert, bestätigt und in derselben Millisekunde neu gesichert, hat sie denselben Stand wie zuvor; mit der Pause vor jedem Sichern kommt das nicht vor.
  - **Nebenbei:** `vue-tsc` meldete in `isIn` (`src/renderer/src/work-contexts/draft.ts`) einen Typfehler, der schon aus 105 stammt; behoben, ohne Änderung am Verhalten.
  - **Nicht geprüft:** die laufende App (kein Build, kein E2E), also auch das Aussehen der neuen Zeile und das wirkliche Ende der Seite in Electron. Typprüfung, `quality:change` gegen `e7a62d8a0` und die betroffenen Tests (1184) sind grün.
- 2026-12-27, Befunde einer unabhängigen Prüfung behoben, alle drei am Code bestätigt:
  - **Unverändertes erneutes Sichern:** Derselbe Text behält im Bestand seinen Sicherungsstand. Übernimmt Fenster 1 einen anderen Entwurf, lehnt der Bestand seine Bestätigung ab oder endet seine Seite, verschwindet der Entwurf beim Verwerfen in Fenster 2 trotzdem, ohne „Neuere Fassung aus anderem Fenster“.
  - **Tippen neben einem laufenden Sichern:** Jedes Sichern nennt mit `pending` das eigene vorige, dessen Antwort noch fehlt. Steht genau dieser Text in der Zeile, überschreibt der Bestand ihn, und es bleibt bei einem Entwurf. Dieselbe Schwäche hatte das Sichern ohne Ende der Seite, wenn die Antwort länger als `LEAVE_SAVE_MS` ausblieb: Das Fenster hielt den eigenen Text für fremd. Auch das ist behoben. Eine überholte Antwort setzt den bekannten Stand nicht mehr zurück.
  - **Nie gesichert und gleich bestätigt:** Beim Ende der Seite prüft der Bestand auch ohne Zeile, ob der Text schon bestätigt ist. Der bisherige Test hielt die Antwort auf die Bestätigung nicht zurück und traf den Fall deshalb nicht; jetzt tut er es, mit und ohne vorheriges Sichern.
  - **Belege:** Die neuen Tests waren ohne die Behebungen rot. Die Probe lief ohne Verlust mit den Startwerten 950001 bis 952000 (offen), 940001 bis 942000 (mit Schließen) und 930001 bis 932000 (`abrupt`).
  - **Grenzen:** Tippt ein Fenster Text dazu, sichert ihn und nimmt ihn wieder zurück, steigt der Stand weiterhin: Es hat den Entwurf geändert, auch wenn am Ende derselbe Text dasteht. Scheitert ein Sichern mit `storage`, obwohl der Bestand schrieb, geht weiteres Tippen wie bisher unter neuer ID weiter.
- 2026-12-28, vier Befunde (P3) der zweiten Prüfung behoben, alle am Code bestätigt; die neuen Tests waren ohne die Behebungen rot:
  - **Späte Antwort und Hin und Zurück:** Ist ein Entwurf ganz bestätigt, löscht das Fenster danach auch, was es davon noch gesichert hat, in genau dieser Fassung: nach einem Sichern, dessen Antwort erst später kommt, und nach einem Abgleich, wenn der Text inzwischen hin und zurück ging, auch wenn in der Zeile noch der Zwischenstand steht. Eine Fassung eines anderen Fensters und eine neu geöffnete Zeile bleiben.
  - **Ende der Seite neben einer Bestätigung:** Der Bestand lässt weg, was schon bestätigt ist, auch wenn der Entwurf nie gesichert war oder in seiner eigenen Zeile landet. Ein bestätigter und weiter geänderter neuer Eintrag wird eine Bearbeitung, und zwar auf seiner ersten Fassung statt auf der aktuellen: So wird eine fremde Änderung dazwischen ein Konflikt und nicht still überschrieben.
  - **„Verwerfen“ nach abgebrochenem Schließen:** Bleibt das Fenster, gilt es nicht weiter (`onStay` in `editing.ts`), auch nach einem Widerruf durch Tippen an anderer Stelle. Der Entwurf einer nativen Session hatte dieselbe Schwäche und nutzt denselben Weg.
  - **Nebenbei:** Folge und Herkunft der Entwürfe stehen jetzt in `src/renderer/src/work-contexts/ancestry.ts`; der Store stieß an die Zeilengrenze.
  - **Grenzen:** Endet die Seite nach der Bestätigung, aber vor der späten Antwort auf das Sichern, bleibt die Zeile wie bisher stehen. Entfernt der Nutzer neben der laufenden Bestätigung einen gerade bestätigten Eintrag und endet dann die Seite, bleibt er bestätigt.
  - **Belege:** Probe ohne Verlust mit den Startwerten 963001 bis 964000 (offen), 964001 bis 965000 (mit Schließen) und 965001 bis 966000 (`abrupt`); Typprüfung und die Tests der berührten Bereiche (3485) grün. Ein Test scheiterte am Rechner: `git-panel-native.test.ts` braucht `ssh-keygen`, das hier fehlt. Die laufende App ist nicht geprüft.
- 2026-12-28, Fragen, von der Leitung beantwortet: ja zu beiden. Die erste ist [119](119-fenster-erfahren-wenn-das-beenden-anderswo-scheitert.md), die zweite gehört zu [117](117-uebernommener-entwurf-mit-schon-angelegtem-eintrag.md).
  - **Erfährt ein Fenster, dass das Beenden anderswo scheiterte?** Stimmt es zu und bricht dann ein anderes Fenster oder die Frage nach Shells ab, weiß es davon nichts, und sein „Verwerfen“ bleibt bis zum nächsten Tippen oder Schließen vorgemerkt. Dafür braucht es ein neues Ereignis vom Hauptprozess. Empfehlung: ja, als eigenes Ticket; das Ereignis ruft dann nur `onStay`.
  - **Was tut ein Anlegen, dessen Eintrag es mit anderem Text schon gibt?** `add()` in `src/shared/work-contexts/merge.ts` lehnt den ganzen Vorgang ab. Das trifft noch Entwürfe außerhalb des Endes der Seite: Fenster 1 bestätigt „eins“, Fenster 2 zeigt denselben Entwurf und ändert es zu „eins!“. Der Text bleibt, lässt sich aber nicht bestätigen. Empfehlung: für den Nutzer als Bearbeitung auf der ersten Fassung behandeln, für Agenten weiter ablehnen; eigenes Ticket, weil es die Regel des Zusammenführens ändert.
- 2026-12-28, **Grenze zur älteren App** (Prüfung der Leitung): Öffnet eine ältere Minimap-Fassung dasselbe Profil, verwirft und bestätigt sie weiter ohne den Vergleich des Sicherungsstands. Sie löscht dabei auch einen neueren Text, den ein Fenster dieser Fassung gesichert hat.

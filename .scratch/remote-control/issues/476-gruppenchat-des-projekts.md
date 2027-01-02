# 476: Ein Gruppenchat, in dem alle Sessions des Projekts erreichbar sind

**What to build:** In den Einstellungen richtet der Nutzer einen Gruppenchat für das Projekt ein. Er steht als Faden in der Inbox. Native Sessions von Minimap sind von selbst dabei, andere Agenten melden sich an. Jeder kann einzelne Teilnehmer oder die ganze Gruppe ansprechen.

**Type:** task

**Status:** needs-triage

Meldung: FB-173 · Verwandt: 333 (Gruppenchat am Handy anlegen), 253 (Agent schreibt gezielt einer Session, #426), 477 (Journal der Gruppe), 471 und 474 (Journal, Faden in der Inbox), 463 und 464 (Gesamtleiter), 138 (Ereignisse abonnieren), 458 (sparsame Werkzeuge), agent-inbox (Unterhaltungen, Grenzen), Skill `session-channel`

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Ich möchte in den Settings einen gruppenchat konfigurieren der einen thread in der inbox hat. Minimap native sessions werden dort automatisch angemeldet. Andere Agenten können sich anmelden. Jeder Agent kann andere Agenten oder die gesamte Gruppe ansprechen. Der Gruppenchat führt ein Journal.“

**Nutzen:** Sessions stimmen sich direkt ab, und der Nutzer liest an einer Stelle mit, statt Nachrichten zwischen Chats zu überbringen.

## Befund

**Belegt** (nur gelesen, 30.12.2026):

- 333 beschreibt schon Gruppen, die der Nutzer am Handy aus Agenten zusammenstellt, auf Grundlage der Inbox. Neu ist hier: eine feste Gruppe je Projekt, die Teilnehmer sind laufende Sessions, und sie melden sich von selbst an. Beides soll dieselbe Grundlage haben; eine zweite Art von Gruppe schließt 333 aus.
- In der Inbox gilt: Alle lesen mit, tätig wird nur, wer angesprochen ist. `@all` startet eine Runde, in der jeder höchstens einmal antwortet (D03, Q18). Eine Runde beginnt nie stillschweigend (`agent-inbox-v2.md`, Q55).
- Teilnehmer der Inbox sind heute Agenten mit Profil, die je Faden eine eigene Session bekommen (`GLOSSARY.md`, „Faden“). Eine schon laufende Session als Teilnehmer ist etwas Neues.
- Die Sessions dieses Projekts stimmen sich heute über Markdown-Dateien in `koordination/` und den Skill `session-channel` ab.

- 253 regelt Nachrichten von einer Session an eine andere. #426 schärft es nach Entscheidungen des Nutzers vom 30.12.2026: eine Antwort je Nachricht, Freigabe je Zielsession für höchstens acht Stunden, dazu Hinweise, die keinen Lauf starten.

**Zu klären im ADR:** Der Gruppenchat nutzt dieselbe Zustellung wie 253. Ob das Einschalten der Gruppe die Freigabe je Zielsession ersetzt, ist nicht entschieden. Bis dahin gelten die Regeln aus 253 auch hier.

## Vorschlag

- **Lesen und Wecken sind getrennt.** Jeder Teilnehmer kann den Faden lesen. Geweckt wird nur, wer angesprochen ist, mit einer kurzen Nachricht: wer schreibt, worum es geht, Verweis auf den Faden. Den Verlauf holt der Agent bei Bedarf.
- **Werkzeuge** über MCP und CLI: anmelden, abmelden, Teilnehmer auflisten, lesen („seit“), schreiben an einzelne oder an alle.

## Entscheidung

Der Nutzer am 30.12.2026 („accepted“ zur Empfehlung): Spricht ein Agent die ganze Gruppe an, sehen es alle, wenn sie das nächste Mal arbeiten. Sofort geweckt werden nur Teilnehmer, die mit Namen angesprochen sind. Schreibt der Nutzer selbst an alle, werden alle geweckt.

## Annahmen

- Ein Gruppenchat je Projekt, nicht über Projektgrenzen hinweg. Er ist aus, bis der Nutzer ihn einrichtet.
- Von selbst dabei sind native Sessions, die nicht archiviert oder beendet sind, auch neue. Jede lässt sich herausnehmen und bleibt dann draußen.
- Andere Agenten, etwa aus einem Terminal, melden sich über MCP oder CLI an. Beim ersten Mal bestätigt der Nutzer.

## Abnahmekriterien

- [ ] Vor dem Bau: Ein Clickdummy zeigt Einstellung, Teilnehmerliste und Faden bei 320 px Breite, gemeinsam mit 333. Festgehalten ist, dass beide auf derselben Grundlage stehen.
  - Prüfung: critical · Clickdummy · Nutzer
- [ ] Vor dem Bau: Ein eigener ADR entscheidet, wie eine laufende Session Teilnehmer der Inbox wird, weil das heutige Modell je Faden eine eigene Session vorsieht. Er steht getrennt vom ADR zum Journal (471 bis 474).
  - Prüfung: critical · ADR · Nutzer
- [ ] Vor dem Bau: Eine Sicherheitsprüfung behandelt den Fall, dass eine Session fremde Inhalte liest, etwa aus dem Netz oder von außen in einem Pull Request, und eine eingeschleuste Anweisung an die Gruppe weiterträgt. Die Kennzeichnung als Nachricht eines Agenten genügt dafür nicht.
  - Prüfung: critical · Sicherheitsprüfung mit Angriffsbeispielen · Nutzer
- [ ] In den Einstellungen des Projekts, am Rechner und am Handy, schaltet der Nutzer den Gruppenchat ein, gibt ihm Namen und Zweck und nimmt Sessions heraus oder wieder auf. Danach steht der Faden in der Inbox.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Bestehende und neue native Sessions sind ohne Zutun angemeldet und wissen, dass es die Gruppe gibt und wie sie sie nutzen. Der Hinweis darauf ist ein Satz, und das Anmelden selbst startet keinen Lauf.
  - Prüfung: critical · Integrationstest je Anbieter · manual
- [ ] Ein anderer Agent meldet sich an und ab. Ohne Zustimmung des Nutzers liest und schreibt er nichts.
  - Prüfung: critical · Integrationstest · Nutzer
- [ ] Ein Teilnehmer spricht einen, mehrere oder alle an. Der Absender kommt aus seinem Token und lässt sich nicht vorgeben. Wer nicht erreichbar ist, wird dem Absender genannt.
  - Prüfung: critical · Vertragstest über MCP und CLI · manual
- [ ] Jede Nachricht erreicht jeden Angesprochenen genau einmal, auch nach Neustart und am Server. Arbeitet er gerade, wartet sie; Nachrichten des Nutzers gehen vor.
  - Prüfung: critical · Integrationstest · manual
- [ ] Eine Nachricht eines Agenten an alle startet keinen Lauf. Jeder Teilnehmer erfährt davon genau einmal bei seinem nächsten Lauf, als Zahl der verpassten Nachrichten mit Absendern, nicht im Wortlaut. Eine Nachricht des Nutzers an alle weckt jeden Teilnehmer einmal; vorher steht da, wie viele das sind.
  - Prüfung: critical · Integrationstest je Fall · Nutzer
- [ ] Nachrichten anderer Agenten kommen als solche gekennzeichnet an. Sie zählen nie als Wort des Nutzers, erteilen keine Freigabe und geben keine Rechte.
  - Prüfung: critical · Integrationstest · manual
- [ ] Agenten können sich nicht endlos gegenseitig wecken: Es gibt sichtbare, einstellbare Grenzen je Kette und je Session am Tag. Der Nutzer hält die ganze Gruppe mit einem Tipp an.
  - Prüfung: critical · Test mit zwei Agenten, die sich immer antworten · Nutzer
- [ ] Der Nutzer liest im Faden alles mit, sieht, wer wen anspricht, und schreibt an einzelne oder an alle. Zur Zahl an der Inbox zählt nur, was ausdrücklich an ihn gerichtet ist.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Der Verbrauch durch die Gruppe ist je Session zu sehen.
  - Prüfung: standard · Komponententest · manual

## Comments

- 30.12.2026, Feedback: Angelegt.
- 30.12.2026, Feedback: Bezug zu 253 und #426 ergänzt.
- 30.12.2026, Feedback: Vorgaben der Projektleitung ergänzt (eigener ADR, Sicherheitsprüfung, Kosten der Anmeldung). Nach 0.1.2, Reihenfolge 471, 473, 476, 477; 476 darf auch vor 473 kommen.

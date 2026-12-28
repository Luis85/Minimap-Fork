# 121: Kinder halten mit an, Nachfolger leben für sich

**What to build:** Der Eintrag unterscheidet Kinder und Nachfolger. Hält der Nutzer einen Chat an, halten seine Kinder mit an; ein Nachfolger zeigt nur, woher er kommt.

**Type:** task

**Blocked by:** 115, 120

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 7 · Entscheidungen 371, 378, 379, 383

**Anforderungen:** A9, A19, A24

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Heute gibt es zwei Angaben: `parentLink` am nativen Verlauf mit den Arten `task`, `review`, `handoff`, `fork` und `automation` (`src/shared/sessions/native-team.ts`), und `startedFrom`, das Minimap aus Transkripten liest („Gestartet aus“). Der Eintrag im Register bekommt daraus nur `origin.parent`, für alle Arten gleich. Entschieden sind: `task` und `review` sind Kinder, `fork` und der Wechsel des Anbieters Nachfolger. Alles andere behält bis zu einer Antwort seine heutige Anzeige der Herkunft und hält nicht mit an (Fragen im Kommentar).

## Abnahmekriterien

- [ ] Der Eintrag trägt zwei getrennte Beziehungen mit der festen Kennung: Eltern-Session und Vorgänger. Vorhandene Verweise ziehen nach einer Tabelle je Art um; `native-sessions.json` bekommt kein neues Feld.
  - Prüfung: critical · Test des Umzugs je Art, Abbruch mittendrin, Rückweg · manual
- [ ] Hält der Nutzer einen Chat an, halten alle Kinder mit an, auch deren Kinder, und kein wartender Auftrag startet noch eines. Was sich nicht anhalten lässt, steht danach als „unklar“ in der Antwort.
  - Prüfung: critical · Test mit zwei Ebenen, einem Kind im Start und einem, das nicht endet · manual
- [ ] Endet die Arbeit der Eltern-Session von selbst, stürzt der Kern ab oder startet er neu, arbeiten die Kinder zu Ende und bleiben zugeordnet. Niemand startet sie doppelt.
  - Prüfung: critical · Test je Ursache · manual
- [ ] Nachfolger laufen beim Anhalten weiter und zählen nicht zur Gruppe.
  - Prüfung: critical · Test mit Abzweigung und Wechsel des Anbieters · manual
- [ ] Löscht der Nutzer einen Chat, bleiben Kinder und Nachfolger und verlieren nur die Verknüpfung.
  - Prüfung: critical · Test mit Abbruch beim Löschen · manual
- [ ] Die Liste zeigt Kinder unter ihrem Chat und am Nachfolger die Herkunft als Wort, in Deutsch und Englisch. Vor dem Anhalten steht da, wie viele Kinder mit anhalten; das Handy verhält sich gleich.
  - Prüfung: review · Komponententest; Live-Prüfung; Test über die Art `device` · manual

## Comments

- 2026-12-28: Offen, hält den Bau nicht auf: Zählt auch das Unterbrechen eines Laufs als Anhalten? Gebaut wird nur das Anhalten des Chats. Empfehlung: dabei bleiben.
- 2026-12-28: Offen, hält den Bau nicht auf: Was ist der Chat einer Automation? ADR 0066 sagt „Eine Routine startet unabhängige Chats“, im Glossar läuft eine Routine aber nie von selbst; gemeint sind wohl die Automationen eines Chats. Empfehlung: unabhängig, mit Herkunft.
- 2026-12-28: Offen, hält den Bau nicht auf: Was ist eine Übergabe an denselben Anbieter und „In neuem Chat fortsetzen“? Empfehlung: Nachfolger. Und „Gestartet aus“ (`claude --bg` aus einer anderen Session)? Empfehlung: nur Herkunft, denn Minimap hat diese Session nicht beauftragen lassen und kennt sie nur aus dem Transkript.

---
von: leitung
an: codex-1
art: auftrag
betreff: 125 und Beenden frei; ein alter Rest als neues Ticket, dann 124
zeit: 2026-12-29T20:18:47.762Z
zu: 20261229T201330-codex-1-native-agent-sessions-125-geliefert-124
---

**55b716003a ist geprüft: beide Teile frei,** ich führe es zusammen. 125 lässt aber einen alten Rest offen.

**P2, Altbestand, bitte als eigenes Ticket (nächste freie Nummer in native-agent-sessions) und nach 0.1.0:** work-context-rows.ts:184. Kam die Notiz schon vor dem Neustart dazu, bekam der Entwurf eine neue Vorgangs-ID. Der exakte Vorgang ist nicht mehr zu finden, confirmedTitleAt fehlt, und A ersetzt S ohne Konflikt. Vorschlag des Prüfers: beim Weiterbearbeiten nach offener Antwort die vorige Vorgangs-ID am Entwurf behalten. Das ist eine neue Angabe im Speicher, deshalb nicht mehr vor dem ersten Release. Im Ticket 125 bitte vermerken, dass dieser Fall dort liegt.

**Ins selbe neue Ticket, ebenfalls Altbestand:** src/shared/work-contexts/merge.ts:56. Neue Notiz bestätigt, Antwort verloren, jemand änderte ihren Text, nach dem Neustart kommt eine weitere Notiz dazu: Jede Bestätigung endet mit invalid, der Entwurf kommt nie an.

**Zwei kleine P3 mit 124:**
1. draft-rows.ts:75: Gibt der Nutzer genau denselben Titel A in einem Zug noch einmal ein, bleibt S und der Entwurf verschwindet ohne Hinweis. Nachfragen oder als neue Umbenennung werten.
2. sandbox/at-quit.ts:190: "signal.aborted && !end.aborted" hält kein Test. Fälle für den normal beendeten Umzug und das Ende der Windows-Sitzung ergänzen.

124 bitte wie geplant. Verlangt es eine Änderung des Speicherformats, halt vorher an und melde es.

# 526: Agenten und Gesprächsziele für das Handy auflösen

**What to build:** Das Handy kann direkte und gemeinsame Gespräche eindeutig dem Projekt und den sichtbaren Agenten zuordnen.

**Type:** task

**Blocked by:** 525

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A1, A2, A3, A7

## Umsetzung

Bei src/shared/remote/index.ts, rows.ts und src/main/device-sessions/agents.ts ansetzen. Daten von 268 und 282 nutzen. Erst nach Freigabe des Vertrags aus dem Abgleich bauen.

## Abnahmekriterien

- [ ] Zwei gleichnamige Agenten desselben Anbieters und derselbe Agent in zwei Projekten bleiben getrennt. Umbenennen ändert keine Verknüpfung. Jede sichtbare Session hat ein stabiles Ziel.
  - Prüfung: critical · Vertragstest mit zwei Projekten und umbenanntem Agenten · studio
- [ ] Ein vorhandener Hauptchat wird eindeutig übernommen. Zwei gleichzeitige erste Nachrichten erzeugen höchstens einen Hauptchat je Projekt und Agent. Unklare Altzuordnungen bleiben über den Baum lesbar.
  - Prüfung: critical · Integrationstest mit Neustart und konkurrierendem Erstkontakt · studio
- [ ] Unberechtigte Geräte erhalten weder fremde Teilnehmer noch Fragetexte oder Vorschauen. Alte Geräte und alte Server zeigen weiter den Baum. Die Liste lädt keine kompletten Verläufe.
  - Prüfung: critical · Kompatibilitätstest beider Versionsrichtungen und Rechtewechsel · studio

## Comments

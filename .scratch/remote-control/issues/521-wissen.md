# 521: Projektwissen für frische Chats gezielt nachladen

**What to build:** Ein neuer Chat kann berechtigte Projektentscheidungen wiederfinden, ohne den Verlauf anderer Chats vorab zu laden.

**Type:** task

**Blocked by:** 520

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A5, A7

## Umsetzung

An der bestehenden Anbieterintegration und den Wissenswerkzeugen ansetzen. Vorhandene automatische AGENTS.md-Unterstützung je Anbieter nachweisen. Den mobilen Client frei von Anbietersonderfällen halten.

## Abnahmekriterien

- [ ] Bei einem Anbieter mit automatischen Projektregeln werden diese nicht doppelt eingespeist. Ohne diese Fähigkeit gibt es einen dokumentierten Einstieg mit den geltenden Regeln.
  - Prüfung: critical · Anbietertest mit und ohne automatische Regeln · studio
- [ ] Eine Frage zur Lesbarkeit findet den passenden archivierten Beschluss samt Quelle. Unbeteiligte Verläufe, fremde Projekte und gesperrte Dokumente gelangen nicht in die Modellanfrage.
  - Prüfung: critical · Test mit markierten Beispieldaten und geprüftem Anfrageinhalt · studio
- [ ] Der Abruf hat ein messbares Budget im verfügbaren Kontextfenster. Bei erschöpftem Budget oder fehlender Quelle bleibt der Chat nutzbar. Die Antwort markiert fehlendes Wissen.
  - Prüfung: critical · Grenztest mit kleinem Kontextfenster und fehlendem Treffer · studio

## Comments

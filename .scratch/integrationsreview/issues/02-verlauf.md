# 02: Fehlende Sicherung einer Chatantwort sichtbar machen

**What to build:** Eine als fertig dargestellte Antwort fehlt nach Neustart im lokalen Verlauf.

**Type:** bug

**Status:** needs-triage

[IR-02](../specs/befunde.md) · P0 · Native Sessions · Fehler · 2–4 PT · Sicherheit hoch · Vor Merge ja

## Was passiert

Eine als fertig dargestellte Antwort fehlt nach Neustart im lokalen Verlauf.

## Was passieren sollte

Ungesicherten Stand im Chat kennzeichnen, erneutes Sichern und sichere Textrettung anbieten.

## Schritte zum Nachstellen

Nach erfolgreichem Auftrag das Schreiben verweigern. Text und Abschluss melden, vor dem nächsten erfolgreichen Speichern neu öffnen. Probe B ergab completed → unknown ohne Text.

src/main/sessions/native-conversation.ts:67–82, native-sessions.ts:74–85,382–385, native-store.ts:91–101. save(transient) liefert einen Fehler, advance publiziert trotzdem. Ein späterer erfolgreicher Schreibvorgang kann den Stand retten.

## Abnahmekriterien

- [ ] Ein Regressionstest reproduziert den Fehler vor der Korrektur. Danach bestehen Test und Nachstellfolge.
- [ ] Letztes Schreiben und zeitversetztes Schreiben separat ablehnen. Der offene Chat meldet ungesichert und bietet eine lokale Rettung.
- [ ] Nach Wegfall des Fehlers bleiben Text und Abschluss über Neustart erhalten. Der Anbieter erhält genau einen Auftrag.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).

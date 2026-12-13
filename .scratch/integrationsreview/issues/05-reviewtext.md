# 05: Eigene Ergänzungen im Markdown-Auftrag wiederherstellen

**What to build:** Text als gesperrte lokale Kopie retten. Die flüchtige Versandberechtigung darf nie mitgesichert werden.

**Type:** task

**Blocked by:** 02

**Status:** needs-triage

[IR-05](../specs/befunde.md) · P1 · Markdown und Chat · Integrationslücke · 2–3 PT · Sicherheit hoch · Vor Merge ja

## Auswirkung

Nachträglich getippte Anweisungen im noch ungesendeten Review sind nach Neustart weg.

## Ziel

Text als gesperrte lokale Kopie retten. Die flüchtige Versandberechtigung darf nie mitgesichert werden.

## Schritte zum Nachstellen

Auswahl an einen leeren nativen Codex-Entwurf übergeben, einen eigenen Absatz ergänzen und neu öffnen. Die Notizen im Dokument bleiben separat erhalten.

src/renderer/src/stores/markdown-handoff.ts:79–89,126–138 und composables/use-native-draft.ts:25,33,75–81. draft.review unterbindet bewusst auch beim Verlassen jede Sicherung. Native 18 fordert lokale Wiederherstellung.

## Abnahmekriterien

- [ ] Ergänzung nach Neustart lesbar, bestehender anderer Entwurf unverändert, null automatische Sendungen.
- [ ] Geänderte Quelle, Notiz, Sessionfolge oder Kontowechsel erfordern erneute Prüfung. Nur explizites Senden startet einmal.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Abhängigkeit gemäß Tracker. [Prüfstand und Belege](../specs/pruefprotokoll.md).

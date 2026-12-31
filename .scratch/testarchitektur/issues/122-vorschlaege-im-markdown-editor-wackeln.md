# 122: Der Test „lokale Überschriften“ des Markdown-Editors wackelt in der CI

**What to build:** `tests/unit/renderer/src/components/preview/MarkdownEditor.suggestions.test.ts` läuft unter Last verlässlich.

**Type:** bug

**Status:** needs-triage

## Was passiert

Der Fall „verwendet für lokale Überschriften den Entwurf und übergeht eingezäunten Code“ fiel am 31.12.2026 in der CI von #456 einmal durch: Die Vorschläge enthielten nur `neu-hier`, es fehlte `neu-hier-1`. Im neu gestarteten und im nächsten vollen Lauf war er grün.

**Vermutet:** Der Test liest die Vorschläge, bevor der Editor den ganzen Entwurf zerlegt hat. Prüfweg: den Fall unter Last wiederholen und nachsehen, ob die Liste später vollständig wird. Wird sie es nicht, ist es ein Fehler im Editor.

## Abnahmekriterien

- [ ] Die Ursache ist nachgestellt und benannt: Test oder Editor.
  - Prüfung: standard · Test unter Last
- [ ] 50 Wiederholungen unter Last sind grün, ohne längere feste Wartezeit.
  - Prüfung: standard · Unit-Test

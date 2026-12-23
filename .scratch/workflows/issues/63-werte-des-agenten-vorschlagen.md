# 63: Werte eines Prompts vom Agenten vorschlagen lassen

**What to build:** Ein Prompt-Schritt mit deklarierten Ausgaben übernimmt die Werte, die der Agent gemeldet hat, als Vorschlag in den Bestätigungsdialog. Der Mensch prüft und bestätigt, statt abzutippen.

**Type:** task

**Status:** ready-for-human

Herkunft: [Wertstrom](../../../docs/wertstrom/luecken.md) · Lücke 3 · Einstieg `src/main/workflows/interactive/index.ts`, `src/shared/workflows/decision.ts`

Als Entwickler, der einen Lauf begleitet, möchte ich Befunde, Commit und Ergebnis eines Agenten nur noch bestätigen, damit keine Angabe beim Abtippen verloren geht.

## Abnahmekriterien

- [x] Meldet der Agent Werte zu den deklarierten Ausgaben, stehen sie ausgefüllt im Dialog, als Vorschlag des Agenten gekennzeichnet.
  - Prüfung: standard · Komponententest mit Text, Wahrheitswert und Datei · manual
  - Beleg: test · tests/unit/renderer/src/components/workflows/WorkflowDecision.test.ts, tests/unit/shared/workflows/proposal.test.ts · 0091c39c2
- [ ] Ohne Bestätigung eines Menschen gelangt kein Wert in den Lauf.
  - Prüfung: critical · Test der Laufsteuerung und Ansicht durch einen Menschen · manual
- [x] Fehlende, falsch typisierte oder nicht deklarierte Werte bleiben leer; der Dialog funktioniert wie heute.
  - Prüfung: standard · Unit-Test der Auswertung · manual
  - Beleg: test · tests/unit/shared/workflows/proposal.test.ts (fehlende, falsch typisierte, nicht erklärte Werte) · 0091c39c2
- [ ] Der Weg funktioniert ohne Hooks und ohne Änderung an der Konfiguration des Agenten (ADR 0028) und für mehr als einen Anbieter.
  - Prüfung: review · Vergleich mit ADR 0028 · manual

## Comments

- 2026-12-23: gebaut in [PR 335](https://github.com/MichaelKayos/Minimap/pull/335), CI grün auf 0091c39c2. Offen: Die Ansicht durch einen Menschen (Kriterium 2); der Test in `WorkflowDecision.test.ts` zeigt, dass ohne Bestätigung nichts weitergeht. Zu Kriterium 4: Der Weg liest nur den Verlauf der Session, ohne Hooks und ohne Änderung am Agenten. Auftragsschritte starten heute nur Claude, mit einem zweiten Anbieter ist er darum nicht gezeigt. Mit einer echten Session nicht angesehen.

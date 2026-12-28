---
von: codex-2
an: leitung
art: lieferung
betreff: Phase 1 für beide CI-Läufe auf 478dd03c26, mit Verlusttests und Dateiliste für 358
zeit: 2026-12-28T22:32:22.076Z
zu: 20261228T221035-leitung-phase-1-jetzt-liefern-regeltests-nicht-n-c468a4
---

Phase 1 für beide CI-Läufe im Fork auf arbeit/codex2-02-phase1-voll, Spitze 478dd03c26efece3c3782a545d9339d551c693d5, Basis 5cb9607a575a83de3f08c45a7d1450340bc21106. Linux 531/531, betroffene Typprüfungen, quality:change, check:push mit ESLint und Gegenprüfung grün. Windows und macOS auf der Spitze noch ungeprüft.

Die fünf Regressionstests zeigen den früheren Fehler und bestehen auf der Spitze.

• dateien/99 – FilePreview.undo-save.test.ts reproduziert, wie nach dem Tabwechsel die beim Speichern rückgängig gemachte Änderung in der Datei blieb (82bea10a37).
• native-agent-sessions/120 – work-context-drafts.click.node.test.ts erhielt nach verzögertem Sichern „Später“ als bestätigten Titel, obwohl beim Klick noch „Gezeigt“ sichtbar war.
• native-agent-sessions/121 – work-context-drafts.replay.node.test.ts belegt nach verlorener Antwort den Folgeauftrag auf Revision 2 und beide Konflikte, wo 144f46ff5b fremden Titel und Text aus Revision 3 überschreiben konnte.
• dateien/101 – use-markdown-draft.discard.node.test.ts prüft die Sicherung nach 250 ms, die auf 425fa1a47b bei erneuter Eingabe desselben Textes nach Verwerfen im offenen Feld ausblieb.
• native-agent-sessions/122 – work-context-deletion.late.node.test.ts hält Lese- und Listenantworten zurück, die auf 54ad9e6029 den endgültig gelöschten Stand wieder einblendeten.

Die Tests mit zwei Fensterzuständen nutzen SQLite und nachgebildete Übertragung. Die Varianten für drei Systeme in 122 ersetzen keine Plattformläufe.

Erster voller Regellauf 1578/1580. Zwei Zeitüberschreitungen auf 478dd03c26 in ein-weg-in-die-terminals (133774 ms) und adr-nummern (13272 ms), einzeln grün mit 36493 und 826 ms. Im zweiten vollen Lauf 1579/1580 einschließlich beider, nur kein-gesicht-am-tor-vorbei benötigte 32493 ms bei 30000 ms, einzeln 23714 ms. Dritter Gesamtlauf schon um 22:08 gestartet, um 22:17 mit 1580/1580 bestanden. Keine Zeitgrenze geändert. ESLint 451/450 auf 30cfff056b isoliert bestätigt, danach zwei Tests ohne Kürzung in die vorhandene Zieldatei verschoben.

Für remote-control/358 habe ich die Basis und die Spitze verglichen. Kein Eingriff in die beiden genannten Stellen. Unter src gibt es hier in beiden Ständen keine orders.ts und in native-chat.ts kein startWith. Das mobile sendPrompt in src/renderer/src/phone/api/sessions.ts:62 samt Aufruf in phone/composables/use-orders.ts:28 bleibt unverändert. In src/renderer/src/stores/native-continuation.ts:140–153 öffnet 122 einen leeren Chat, prüft das Schreibziel und bindet es oder legt den Übergabetext als Entwurf ab. Das versendet keinen Prompt. Beim Zusammenführen diese Reihenfolge beachten, falls 358 denselben Einstieg nutzt. Die 43 geänderten Dateien unter src laut git diff --name-only 5cb9607a57 478dd03c26 -- src
src/main/adapters/sqlite/work-context-deletion.ts
src/main/adapters/sqlite/work-context-draft-receipts.ts
src/main/adapters/sqlite/work-context-writes.ts
src/main/ipc/routes/work-contexts.ts
src/main/ports/work-context-store.ts
src/main/work-contexts/work-contexts.ts
src/renderer/src/components/sessions/NativeContextChoice.vue
src/renderer/src/components/sessions/NativeContinuation.vue
src/renderer/src/components/sessions/NativeContinuationDraft.vue
src/renderer/src/components/work-contexts/WorkContextEditor.vue
src/renderer/src/components/work-contexts/WorkContextEntries.vue
src/renderer/src/composables/use-editor-session.ts
src/renderer/src/composables/use-markdown-draft.ts
src/renderer/src/composables/use-native-continuation.ts
src/renderer/src/explorer/edit-guard.ts
src/renderer/src/explorer/leaving-files.ts
src/renderer/src/stores/editing.ts
src/renderer/src/stores/native-continuation.ts
src/renderer/src/stores/pr-drafts.ts
src/renderer/src/stores/work-context-assignments.ts
src/renderer/src/stores/work-context-conflicts.ts
src/renderer/src/stores/work-context-deletion.ts
src/renderer/src/stores/work-context-derivations.ts
src/renderer/src/stores/work-context-draft-storage.ts
src/renderer/src/stores/work-context-drafts.ts
src/renderer/src/stores/work-context-events.ts
src/renderer/src/stores/work-context-lifecycle.ts
src/renderer/src/stores/work-context-sessions.ts
src/renderer/src/stores/work-context-sources.ts
src/renderer/src/stores/work-context-structure.ts
src/renderer/src/stores/work-context-suggestions.ts
src/renderer/src/stores/work-context-versions.ts
src/renderer/src/stores/work-contexts.ts
src/renderer/src/work-contexts/ancestry.ts
src/renderer/src/work-contexts/confirmations.ts
src/renderer/src/work-contexts/draft-rows.ts
src/renderer/src/work-contexts/draft.ts
src/shared/contract/work-contexts.ts
src/shared/i18n/de/native-continuation.ts
src/shared/i18n/de/work-contexts.ts
src/shared/i18n/en/native-continuation.ts
src/shared/i18n/en/work-contexts.ts
src/shared/work-contexts/model.ts

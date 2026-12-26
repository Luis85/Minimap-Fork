# 93: Die Prüfung zeigt, wer den Auftrag festgehalten hat

**What to build:** Hielt ein Agent oder ein Client den Auftrag eines Tickets fest, steht das in der Prüfung als Wort beim Auftrag, damit der Mensch bei der Abnahme genauer hinsieht.

**Type:** task

**Blocked by:** 82

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 318, 321

Der festgehaltene Auftrag sagt, was zum Ticket gehört; was darüber hinausgeht, nimmt nur der Mensch an (E318). Ein Aufrufer mit „Steuern“ kann den Pfad einer Datei ins Ticket schreiben und den Auftrag festhalten, bevor er sie ändert. Dann gehört sie zum Auftrag. Heute ist das in der Prüfung nicht zu sehen.

Gehört nicht zum Vorrang für Remote Control.

## Abnahmekriterien

- [ ] Der gespeicherte Auftrag nennt, wer ihn festhielt. Das setzt die Operation aus dem Aufrufer, nie aus einem Argument.
  - Prüfung: critical · Test je Art von Aufrufer; Test: Ein Feld dafür in der Eingabe wird abgewiesen · manual
- [ ] Hielt ihn ein Agent oder ein Client fest, steht in der Prüfung beim Auftrag ein Hinweis als Wort, etwa „festgehalten von einem Agenten“, auf Deutsch und Englisch. Hielt ihn der Mensch oder das Fenster fest, steht dort nichts zusätzlich.
  - Prüfung: standard · Komponententest je Fall; Sichtprüfung in der laufenden App · manual
- [ ] Ein Auftrag aus einer früheren Fassung ohne diese Angabe bleibt gültig und trägt keinen Hinweis.
  - Prüfung: standard · Test mit einem alten Stand · manual

## Comments

- 2026-12-26: Aus der Nachprüfung von Paket 03 (`a1029d4caf`). Der Nutzer hat im Chat der Leitung zugestimmt (E321). Wortlaut und Platz des Hinweises vor dem Bau am Clickdummy oder in der laufenden App bestätigen lassen.

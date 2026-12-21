# 18: Inbox über das Prompt-Modul

**What to build:** Der Rahmen der Inbox (Rolle, „Allowed recipients:“, Werkzeugsatz; `agent-inbox/delivery-policy.ts:138`, `managed-context.ts`) kommt aus dem Katalog; das Kürzen je Abschnitt nimmt den Schutzsatz.

**Type:** task

**Blocked by:** 17

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `inbox.frame` und die Abschnittsnamen in de und en im Katalog; `profile.body` und Vorlage bleiben Inhalte des Nutzers, eingesetzt über Platzhalter.
  - Prüfung: standard · wörtliche Tests je Abschnitt, en ohne Unterschied zur Aufzeichnung · manual
- [ ] Verweise und Verlauf gehen als `PromptInput`; das Kürzen je Abschnitt (Kopf, `[…]`, Ende) kommt aus `clip.ts`, der alte Weg „Ende behalten“ ist weg.
  - Prüfung: standard · `managed-context.test.ts`, `delivery-policy.test.ts` grün · manual
- [ ] `delivery-policy.ts` und `managed-context.ts` enthalten keinen festen Wortlaut mehr.
  - Prüfung: review · Suche im Code · manual

## Comments
- 2026-12-21 (Umsetzung, Writer): Rahmen `inbox.frame`, `inbox.delegation` und `inbox.section.*` in de/en im Katalog, Zusammensetzung in `src/shared/prompts/inbox.ts` (Auftrag als `PromptInput`, Kürzen je Abschnitt mit `clip`, „History truncated:“ entfällt); Sprache über `InboxParts.prompts` → `DeliveryRuntime.promptText`; en gleich den Aufzeichnungen, de neu unter `fixtures/prompts/inbox-*/*.de.txt`.

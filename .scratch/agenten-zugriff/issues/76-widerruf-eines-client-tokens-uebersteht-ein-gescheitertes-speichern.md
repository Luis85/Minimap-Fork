---
stage: refine
---

# 76: Der Widerruf eines Client-Tokens übersteht ein gescheitertes Speichern

**What to build:** Lässt sich der Widerruf eines Client-Tokens nicht speichern, sagt das Fenster das, und Minimap holt ihn nach. Heute gilt das Token nach einem Neustart wieder.

**Type:** bug

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 133, 136

Gefunden bei der Prüfung von app-rahmen/143. `revoke` in `src/main/agent-api/callers-client-tokens.ts` nimmt das Token sofort aus dem Speicher; scheitert das Schreiben, bleibt der Widerruf nur bis zum Ende des Laufs. Nach dem Neustart steht das Token wieder in der Liste und gilt. Dieselbe Lücke ist für gekoppelte Geräte mit agenten-zugriff/59 behoben: `save()` beim Beenden, das Wort „nicht gespeichert“ und der Abgleich mit dem Journal.

## Abnahmekriterien

- [ ] Ein Widerruf, der sich nicht speichern ließ, wird beim nächsten Schreiben und beim Beenden nachgeholt; danach gilt das Token auch nach einem Neustart nicht.
  - Prüfung: critical · Test mit echten Dateien, gescheitertem Schreiben und Neustart · manual
- [ ] Bis dahin steht am Token „nicht gespeichert“ mit „Erneut versuchen“, deutsch und englisch.
  - Prüfung: standard · Komponententest · manual
- [ ] Das Beenden wartet nur, wenn wirklich ein Widerruf fehlt.
  - Prüfung: standard · Test · manual

## Comments

- 2026-12-27: Angelegt nach dem Bericht der Leitung zu Paket 05. Offen für die Triage: ob das Journal der Erteilungen einen fehlenden Widerruf beim Start ergänzen soll, wie bei den Geräten. Empfehlung: ja, es kennt die Zeile `token-revoked` schon.

---
stage: build
---
# 112: Verbindung statt Seite

**Früher:** `architecture/112`

**What to build:** Führt den Port `Connection` (`id: ConnectionId`, `kind`, `send`, `isClosed`) als Absender jeder Route ein und macht `Page` zu `WindowConnection`; der Bereich je Fenster wird zum Bereich je Verbindung, ohne dass sich etwas am Verhalten ändert.

**Type:** task

**Blocked by:** terminal/77

**Status:** ready-for-agent

Plan: [Kern und Client](../specs/kern-und-client.md), [ADR 0024](../../../docs/adr/0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md).

## Abnahmekriterien

- [ ] `src/main/ports/connection.ts` mit `Connection`, `WindowConnection` und der Marke `ConnectionId` (Text, vom Kern vergeben); `Page` ist ein Alias oder geht in `WindowConnection` auf.
- [ ] `Router` und `AreaHandlers` geben `Connection` weiter; Routen, die ein Fenster brauchen (Fokus, Kontextmenü, Dialog, Zwischenablage, Browser des Studios), nehmen `WindowConnection` und scheitern beim Übersetzen sonst.
- [ ] `WindowScope` heißt `ConnectionScope`, `reloading` nur bei Fenstern; Ereignisse von `WebContents` beenden ihn weiter über `track` im Zusammenbau. Besitz nach `ConnectionId` statt nach der Nummer der Seite.
- [ ] Bestehende Unit- und E2E-Kern-Tests grün ohne geänderte Erwartung; `npm run check` und `npm run quality:change` ohne neuen Befund.
- [ ] `docs/architecture.md` und `GLOSSARY.md` (*Verbindung*, *Bereich einer Verbindung*) nachgeführt.

## Comments

Risiko: breiter, mechanischer Diff in `src/main/ipc/routes/` (633 Stellen mit `sender`, 49 Dateien), Konflikte mit parallelen Branches, besonders mit erweiterungen/04–05 (Routen je Erweiterung). In kleinen Commits je Bereich bauen und zeitlich mit dem Spike erweiterungen/02 abstimmen. `eslint-suppressions.json` zählt je Datei: keine Datei mit Ausnahme verschieben.

2026-12-17 (Orchestrator): Triage durch den Nutzer: im Lauf von implement-feature für PR #49 (Bereich erweiterungen mit architecture/112–115).

2026-12-17 (Orchestrator): gebaut in Welle 1 (Lauf PR #49), Prüfung am Ende. Commits ababb9b5b, ca0a569cf, ddbffd2db, c583b43b5, 66e95cc78, 6277e8dba, 64cb68d69, c8167cf0c (Merge d21e32cdc). check:fast: Vitest 11098 grün; typecheck, oxlint, ESLint auf den geänderten Dateien, quality:change ohne Befund. Abweichungen: Besitzer von Terminals und Shells bleibt `pageId` (nur Fenster, ADR 0024 F5); etwa ein Dutzend Tests schreiben die Erwartung anders (`x.pageId` statt `x.id`, `asContents(window.webContents)`), bei gleichem geprüftem Verhalten. E2E und npm run check stehen aus.

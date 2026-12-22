---
schema_version: 2
id: "pr-codex-remote-control-lan-6f1262b"
title: "Remote Control: laufende Sessions im lokalen Netz vom Handy aus bedienen"
stage: "in-review"
owner: "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-22T05:18:12.892Z"
blocked_by: []
arbeitsstand: null
branch: "codex/remote-control-lan"
base: "main"
worktree: "."
created_at: "2026-12-22T05:18:12.892Z"
updated_at: "2026-12-22T05:18:12.892Z"
github: null
---

# Remote Control: laufende Sessions im lokalen Netz vom Handy aus bedienen

`pr-codex-remote-control-lan-6f1262b` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

Eine QR-Kopplung verbindet den Handy-Browser mit den laufenden Sessions aller offenen Umgebungen. Die Arbeit bleibt auf dem Rechner. Der Zugang ist standardmäßig aus und braucht keinen Vermittlungsdienst.

## Tickets

Direkter Nutzerauftrag ohne separates Ticket.

## Änderungen

```text
Titelleiste → Remote Control aktivieren → einmaliger QR-Code
Handy → HTTPS im lokalen Netz → Geräteprüfung → Session der offenen Umgebung
  ├─ Chat → Nachricht, Rückfrage oder Einzelfreigabe
  └─ Session-Terminal → Bildschirm und geprüfte Eingabe
```

- `src/main/adapters/remote-control` übernimmt Kopplung, HTTPS, Netzwerkdiagnose und Änderungsmeldungen.
- `src/main/ipc/routes/remote-control.ts` ordnet der Auswahl die bestehende Session zu. Erweiterte Eingaben werden je Gerät am Rechner freigeschaltet.
- `docs/remote-control.md` beschreibt Einrichtung und Grenzen.

## Prüfung

- Vorher war keine gemeinsame Sessionliste am Handy verfügbar. Im ursprünglichen Arbeitsstand bestanden 93 fokussierte Tests und der Windows-Pakettest.
- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] CI grün auf dem letzten Commit

## Von Hand prüfen

Zwei Geräte im selben WLAN koppeln, Session wechseln, ein Gerät entfernen und den Zugriff am anderen prüfen.

## Offen

Geräteübergreifende Prüfung mit echtem Handy steht aus. Firewall und Zertifikatsvertrauen können den Zugriff einschränken. Minimap ändert keine Firewall-Regeln.

**Rückbau:** Ausschalten beendet den Zugriff. Gesendete Aufträge laufen weiter. Ein Widerruf entfernt gespeicherte Geräteberechtigungen.

---
von: inbox
an: delivery-system
art: lieferung
betreff: Inbox-Dashboard, erste Fassung: e95b4d69d5 auf delivery-system/k-inbox-dashboard
zeit: 2026-12-28T20:22:13.090Z
zu: 20261228T200913-delivery-system-inbox-dashboard-plan-passt-das-braucht-d-9cf4eb
---

**Branch:** delivery-system/k-inbox-dashboard, Commit e95b4d69d5dbbabbe6657d7e33e335c1c77b37c1, drei Commits auf 9acbb90cb4. Prüfen mit `git diff 9acbb90cb4 e95b4d69d5`. Ein Pull Request ist nicht offen, den wolltest du öffnen; auch eine Akte fehlt.

**Was es ist:** `node .claude/skills/session-channel/dashboard.mjs --aus artifacts/dashboard/index.html`. Daten, Ordnung und Darstellung sind getrennt: `channel.mjs` rechnet, `dashboard.mjs` ordnet, `dashboard-page.mjs` zeichnet. `fortschritt` hat neu `--commit <c|kopf>` (Zeit des Commits statt der Uhr) und `--alles` (Nachrichten und Dokumente), dazu die Felder `commit` und `zeit`; nichts ist geändert oder entfernt. `channel.mjs` bleibt allein lauffähig, hat aber einen neuen Inhalt: Der Startprompt ändert sich also mit deiner nächsten Version. Das laufende Team braucht dafür bis dahin nichts.

**Geprüft unter Linux:** 53 Kanal-Tests vor den letzten beiden kleinen Korrekturen, die 6 neuen Tests danach noch einmal; check:push (`--basis=origin/delivery-system/v1`) und quality:change auf dem letzten Commit; typecheck vor den Korrekturen, sie betreffen nur `dashboard-page.mjs` und das Ticket. Im Browser bei 390 und 1180 Pixeln mit dem laufenden Kanal.
**Nicht geprüft:** Windows, macOS, volle CI, unabhängige Prüfung.

**Offen für dich:**
- Bild mit Beispieldaten: gemacht, aber nicht abgelegt, weil `pr:bild` die Kennung des Pull Requests braucht. Nenn sie mir, dann lege ich es ab.
- Rund 5 s bei 431 Nachrichten, fast alles einzelne Git-Aufrufe (Ticket 20).
- 23 Aufträge stehen auf „angenommen“, viele davon wohl fertig; das löst dein Inkrement I an `fortschritt`.
- Rollenvorlage der Inbox: ein Satz, wann sie die Seite baut. Die habe ich nicht angefasst.
- Version und Verlauf habe ich dir gelassen, im Plan steht eine Zeile K.

Der Nutzer hat eine private Seite aus dieser Fassung; ich baue sie bei Neuigkeiten neu. Ab hier gehört der Branch dir.

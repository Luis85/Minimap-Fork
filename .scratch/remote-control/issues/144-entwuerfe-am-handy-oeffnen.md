---
stage: verify
---

# 144: Clickdummys öffnen sich in Remote Control

**What to build:** Eine HTML-Seite aus dem Projekt, etwa ein Clickdummy, lässt sich am Handy wie ein Bericht öffnen und bedienen.

**Type:** task

**Blocked by:** 143

**Status:** ready-for-agent

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A7

## Anlass

Die Entwürfe zu 231 und 232 lagen als Artefakt bei claude.ai. Dort hat der Nutzer am Handy keinen Zugriff, er konnte also nichts ansehen. Entwürfe zu 235 brauchen denselben Weg.

## Vorgaben

- Die Seite ist fremder Code. Sie läuft abgeschottet in einem eigenen Rahmen ohne den Ursprung der Handyseite und kommt nie an Zugang, Chats oder Speicher. Regeln aus `agent-driven-interactions/specs/sicherheit.md` übernehmen.
- Karte, Liste und Freigabe wie in 143. Den Schutz der Handyseite dafür nicht allgemein lockern, sondern nur für diesen Rahmen; ADR prüfen.

## Abnahmekriterien

- [x] Ein Clickdummy unter `.scratch/*/prototype/` öffnet sich aus dem Chat und lässt sich mit Tippen und Tastatur bedienen.
  - Prüfung: standard · E2E
- [x] Die Seite kann weder Zugang noch Speicher der Handyseite lesen, keine Anfrage an den Rechner oder ins Internet stellen und die Ansicht nicht wechseln.
  - Prüfung: critical · Test im Browser mit einer Seite, die alles davon versucht
- [x] Der Rechner liefert nur die Datei aus, die der Agent veröffentlicht hat, in der Fassung von diesem Zeitpunkt. Ein Pfad vom Handy öffnet nichts.
  - Prüfung: critical · Unit-Test
- [x] Der Rahmen von Minimap mit Titel und „Zurück“ bleibt immer sichtbar, sodass die Seite sich nicht als Minimap ausgeben kann.
  - Prüfung: critical · Komponententest
- [x] Der Nutzer öffnet den Clickdummy zu 231 und 232 am iPhone und bestätigt oder ändert seine Wahl.
  - Prüfung: review · am Gerät · Nutzer

## Comments

- 27.12.2026, Projektleitung: Folgt auf 143, vor dem Bau von 231, 232 und 235.
- 27.12.2026, Umsetzung: Gebaut. Eine eigene Seite ohne Frage gilt jetzt als Seite zum Ansehen; der Agent veröffentlicht sie als `custom` mit dem Ordner `.scratch/<Bereich>/prototype/<Thema>`. Das Handy zeigt sie in einem Rahmen ohne eigenen Ursprung unter dem Kopf mit Titel und „Zurück“. Der Rechner liefert nur den eingefrorenen Stand, unter einer zufälligen Adresse für dieses Gerät, diese Seite und diese Fassung, bis zehn Minuten nach dem letzten Lesen.
  - Im echten Browser (Chromium) gegen den echten Server geprüft: Tippen, Skript und Stil aus dem Paket gehen. Speicher, Kekse, Handyseite, Rechner, Internet, neues Fenster und Wechsel der Ansicht sind gesperrt, auch das Umlenken des Rahmens. Der Clickdummy zu 231 und 232 öffnet sich.
  - Grenze: WebRTC lässt sich nicht in jedem Browser sperren (ADR 0053). Darüber käme nur hinaus, was die Seite selbst weiß, nie Zugang oder Chats.
  - Seiten mit einer Frage beantwortet man weiter am Rechner. Auf Safari am iPhone ist nichts geprüft.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `68ac81ae83` (https://github.com/MichaelKayos/Minimap/actions/runs/52042028459). Offen: Der Nutzer öffnet den Clickdummy zu 231 und 232 am iPhone.
- 27.12.2026, Projektleitung: Der Nutzer hat am iPhone beide Clickdummys (`luftig`, `freigaben`) aus dem Chat geöffnet und danach gewählt. Einzelne Kriterien, etwa „Zurück“ und die Sperren in Safari, hat er nicht genannt. Beim Veröffentlichen fiel auf: `package` nimmt nur Ordner im eigenen Projektordner, keinen Entwurf aus einem anderen Worktree; ich musste ihn dafür vorübergehend kopieren.

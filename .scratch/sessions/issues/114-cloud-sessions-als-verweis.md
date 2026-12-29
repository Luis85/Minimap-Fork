# 114: Cloud-Sessions als Verweis

**What to build:** Der Nutzer legt eine Session aus der Cloud von Hand als Verweis an und sieht sie in derselben Liste wie seine Chats: Titel, Adresse, Notiz, Datum, Ticket oder Pull Request, offen oder erledigt.

**Type:** task

**Blocked by:** 100, 102, 126

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 4 (danach) · Entscheidungen 389

**Anforderungen:** A2, A5, A9, A23, A28

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Die vierte Art neben nativ, Terminal und fremd. Der Eintrag im Register (`src/shared/sessions/session-record.ts`) verlangt heute für jede Art Anbieter, Kennungen, Halter und Lebenszyklus; eine Cloud-Session hat nichts davon. Was eine Art kann, steht einmal je Art, nicht als Abfrage an jeder Stelle. Eine Fassung vor 102 würde den Eintrag verwerfen.

## Abnahmekriterien

- [ ] Der Nutzer legt eine Cloud-Session an, ändert, öffnet, erledigt und löscht sie. „Erledigt“ ist dasselbe wie archiviert; Wiederherstellen macht sie wieder offen.
  - Prüfung: standard · E2E: anlegen, ändern, erledigen, wieder öffnen, löschen, Neustart · manual
- [ ] Anlegen, Ändern, Erledigen und Löschen sind Operationen mit dem Merkmal „nur der Mensch“. Jeder andere Aufrufer wird abgewiesen, auch mit `control`.
  - Prüfung: critical · Test je Operation und Art von Aufrufer · manual
- [ ] Agenten sehen in `sessions.list`, `get` und `watch` Titel und Art. Adresse, Notiz und Verknüpfung stehen in keiner Antwort, keinem Ereignis und keinem Protokoll für sie.
  - Prüfung: critical · Test sucht Adresse und Notiz in allen Antworten je Art von Aufrufer · manual
- [ ] Nur `https`-Adressen ohne Zugangsdaten darin werden angenommen. Sie öffnen im Browser des Systems, nur auf Klick. Minimap ruft die Adresse nie ab, auch nicht für Titel oder Symbol.
  - Prüfung: critical · Test mit `http`, `file`, `javascript` und Adresse mit Benutzername; Test: kein Netzaufruf · manual
- [ ] Der Eintrag liegt nur im Profil. Weder Ticket noch Akte des Pull Requests noch eine andere Datei im Projekt ändert sich beim Verknüpfen.
  - Prüfung: critical · Test: Git-Status vorher und nachher gleich · manual
- [ ] Senden, Fortsetzen, Anhalten, Umbenennen durch Agenten, Kinder, Kosten und Schreibrecht antworten für diese Art mit einem geschlossenen Grund aus einer Tabelle je Art.
  - Prüfung: critical · Test über alle Operationen `sessions.*` · manual
- [ ] Eine ältere App mit 102 bewahrt den Eintrag; er erscheint dort nicht. Die Aufbewahrung (104) entfernt ihn nie.
  - Prüfung: critical · Test des Rückwegs und mit mehr als 500 Einträgen · manual
- [ ] Zustand und Art stehen als Wort in Deutsch und Englisch, ohne erklärenden Satz.
  - Prüfung: review · Komponententest; Live-Prüfung · manual

## Comments

- 2026-12-28: Offen, hält den Bau nicht auf: ADR 0066 sagt nicht, ob das Handy Cloud-Sessions zeigt. Empfehlung: zuerst nur das Fenster.

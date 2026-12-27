# 64: Hinweis, wenn der Kern das Abmelden am Mac aufhält

**What to build:** Meldet sich der Nutzer unter macOS ab oder fährt er den Mac herunter, während der Kern ohne Fenster läuft und etwas arbeitet, hält Minimap das auf und sagt, warum. Heute bricht es ohne ein Wort ab.

**Type:** task

**Blocked by:** 33, sessions/68, sessions/69

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 263, 274, 284, 309

**Anforderungen:** A25

Der Hinweis ersetzt ohne Fenster die Rückfrage, die die App mit Fenster an dieser Stelle zeigt. Er ist kein zusätzlicher Schutz: Beim Abmelden endet Minimap wie mit Fenster, auch bei laufender oder ungespeicherter Arbeit (E284). Windows und Linux baut [67](67-der-kern-ohne-fenster-endet-mit-der-sitzung-des-systems.md); dort erscheint kein Hinweis.

Erst nach dem zweiten Meilenstein (E274). Die App mit Fenster fragt an dieser Stelle schon; der Kern ohne Fenster hat keines. Das Verhalten ist bisher nur aus dem Code gelesen, nicht auf einem Mac erprobt.

## Abnahmekriterien

- [ ] Läuft der Kern ohne Fenster und hält laufende oder ungespeicherte Arbeit ihn, nennt ein Hinweis beim Abmelden, beim Herunterfahren und beim Neustart in beiden Sprachen, was ihn hält und was der Nutzer tun kann. Er erscheint, ohne dass vorher ein Fenster offen war.
  - Prüfung: critical · Von Hand auf einem Mac: abmelden, herunterfahren und neu starten, je mit laufender Session · manual
- [ ] Hält nichts den Kern, erscheint kein Hinweis, und Abmelden, Herunterfahren und Neustart gehen durch.
  - Prüfung: critical · Test der Entscheidung ohne Electron; von Hand auf einem Mac: abmelden und herunterfahren · manual
- [x] Der Hinweis beendet nichts von selbst: Laufende Arbeit endet nur, wenn der Nutzer es wählt. Wählt er das Beenden, endet der Kern auch mit laufender oder ungespeicherter Arbeit, und Abmelden, Herunterfahren oder Neustart hält er nicht noch einmal auf (E284).
  - Prüfung: critical · Test je Wahl, mit laufender Session und mit ungespeicherter Änderung · manual
  - Beleg: test · serve-core.busy.test.ts und serve-core.test.ts prüfen beide Entscheidungen bei laufender Session und ungespeicherten Änderungen · 7e698d6d4b
- [x] ADR `0059-kern-ohne-fenster-mit-lokaler-tuer` nennt das Verhalten beim Abmelden und Herunterfahren unter macOS (E274, E284).
  - Prüfung: review · Nachtrag im Diff · manual
  - Beleg: commit · ADR 0059, Nachtrag zum Sitzungsende am Mac · 7e698d6d4b
- [x] Mit offenem Fenster verhält sich die App wie bisher.
  - Prüfung: standard · Die bestehenden Tests zum Beenden laufen durch · manual
  - Beleg: test · quit-flow.test.ts und serve-core.test.ts einschließlich sichtbarer und minimierter Fenster grün · 7e698d6d4b

## Comments

- 2026-12-25 (Entscheidung des Nutzers, `abmelden-beendet-kern`): E284 legt fest, dass „immer schützen“ (E263) nur für das gilt, was Minimap selbst beendet. Mit E274 verträglich gelesen: Der Hinweis bleibt, weil auch die App mit Fenster hier anhält und fragt; danach endet der Kern auf Wunsch des Nutzers mit laufender Arbeit. Das dritte Kriterium ist dafür erweitert; neu ist das zum ADR. Die übrigen bleiben.
- 2026-12-25 (Prüfung von E284): Das Kriterium zum Ende der Sitzung durch das System („auf jedem System“) ist hier heraus und steht je System in 67, denn dieses Ticket gilt nur für macOS und wartet auf seine Triage. Unter macOS entfällt es: Dort bricht der Kern das Abmelden heute ab, das System beendet ihn dabei nicht; ob die Sitzung endet, entscheidet der Nutzer am Hinweis (drittes Kriterium). Das Kriterium zum ADR nennt darum nur noch macOS.
- 2026-12-25 (Prüfung, EIN336-4): Die ersten drei Kriterien nannten nur das Abmelden. E284 und das Kriterium zum ADR meinen auch das Herunterfahren; jetzt stehen Herunterfahren und Neustart dabei. Nichts ist gelockert.

- 2026-12-26 · Paket 01. Der Dialog ohne Elternfenster nennt den Grund auf Deutsch und Englisch. `unseen-dialog.test.ts` prüft beide Sprachen und den Fehlerfall (4c259f52d1). Am Mac fehlen Abmelden, Ausschalten und Neustart. Bleibt die Abmeldung bei leerem `--folder` nach der asynchronen Prüfung abgebrochen? Empfehlung: vor der Freigabe am Mac mit und ohne Ordner prüfen. Die Zustimmung darf nie voreingestellt sein.

- 2026-12-26 · Offene Entscheidung zu Kriterium 2. Bei `serve --folder` hält der Kern `before-quit` auch bei einem ruhenden Projekt an. Dadurch kann macOS die Abmeldung abbrechen, obwohl der Kern anschließend ohne Dialog endet. `CoreHeld.now()` kennt nur einen Teil der Arbeit. Für die übrigen Sessions, Shells und ungespeicherten Seiten braucht `CoreHeld.by()` asynchrone Antworten. Aus einem fehlenden synchronen Grund darf keine Zustimmung folgen. Soll Minimap dafür einen laufend aktualisierten, synchron lesbaren Arbeitsstand führen? Empfehlung: ja, mit einem eigenen Nachweis für Aktualität und einer Rückfrage bei unklarem Stand. Bis zur Entscheidung bleibt die vorsichtige Prüfung bestehen.
- 2026-12-26 (Entscheidung des Nutzers): Ja, der Kern führt einen sofort lesbaren Arbeitsstand; bei unklarem Stand fragt er (E309). Gebaut wird Kriterium 2 mit dem Session-Register in Paket 06, darum steht jetzt sessions/68 und 69 unter „Blocked by“. Die Prüfung von Hand am Mac bleibt offen.

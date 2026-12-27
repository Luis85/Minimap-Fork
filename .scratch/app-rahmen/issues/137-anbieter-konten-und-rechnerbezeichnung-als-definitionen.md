# 137: Anbieter, Konten und Rechnerbezeichnung als Definitionen

**What to build:** Die Vorgaben der Anbieter, das Standardkonto, die Richtlinie des Ordners, die Konten eines Projekts und die Bezeichnung des Rechners werden Definitionen der Schicht und ziehen aus `provider-settings.json`, `provider-policy.json` und `machine-label.json` in ihre Ablage.

**Type:** task

**Blocked by:** 120, 119, 133

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 119, 131, 132, 133, 135

**Anforderungen:** A14, A23, A28

Zeilen der Einordnung (5 von 67): `provider-policy.json`, `provider-settings.json · defaults`, `provider-settings.json · account`, `provider-settings.json · accounts:<Ordner>`, `machine-label.json`. Tabelle: [Einordnung der Profildateien](../../architecture/research/einordnung/d-profildateien.md). `account:<Ordner>` und `folder:<Ordner>` aus derselben Datei führt 141. Konten, Preise und Prompts selbst sind Bestand und bleiben außerhalb der Schicht (E131).

## Abnahmekriterien

- [ ] `defaults`, `account` und die Bezeichnung des Rechners haben Definitionen mit Geltung `app`.
  - Prüfung: standard · Test gegen Tabelle B der Einordnung · manual
- [ ] Die Richtlinie des Ordners und die Konten eines Projekts (`accounts:<Ordner>`) haben Geltung `folder` mit „lokal“ und tragen Rechte.
  - Prüfung: critical · Regeltest aus 119; Test: Eine Datei im Projekt bleibt ohne Wirkung · manual
- [ ] Ist die Richtlinie unlesbar, gilt `{ trusted: false }`, und kein Anbieter startet ohne Klick. Sind die Konten unlesbar, gilt kein Konto. Ohne Eintrag bleibt es bei den Vorgaben von heute (E133).
  - Prüfung: critical · Test je Schlüssel: beschädigter Wert und fehlender Eintrag · manual
- [ ] Diese Werte ändert nur der Mensch (E119).
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Der Umzug ist ein Schritt des Mechanismus aus 120, mit Sicherung der alten Datei; kein Wert geht verloren, und ein zweiter Lauf ändert nichts (A28).
  - Prüfung: critical · Test mit einem Profil alter Form unter `fixtures/`: Werte vor und nach dem Umzug gleich, zweiter Lauf ohne Änderung · manual
- [ ] Die Schicht gibt zu einem Schlüssel mit „lokal“ die Einträge aller Ordner, je Eintrag gegen die Definition geprüft; ein unlesbarer gilt mit dem strengsten Wert, eine unlesbare Datei als Grund. Die Kontoauswahl bleibt damit die Schnittmenge der Einträge, die heute für einen Ordner zählen (`choiceAt`): Ein Unterordner ohne eigenen Eintrag lässt kein Konto zu, das der Ordner darüber ausschließt.
  - Prüfung: critical · Test der Schicht mit mehreren Ordnern, davon einer beschädigt; Test: Kontoauswahl für Unterordner und Worktree vor und nach dem Umzug gleich · manual
- [ ] Ist ein Wert dieses Tickets mit Rechten unlesbar oder ungültig, zeigt das Fenster den Zustand als Wort (E133).
  - Prüfung: standard · Komponententest je Zeile mit unlesbarem Wert · manual
- [ ] Die Richtlinie der Anbieter erbt ein Worktree ohne eigenen Eintrag vom Hauptordner, mit der Regel aus 133 (E324); ein eigener Eintrag kann sie nur enger machen, nie `trusted` von `false` auf `true` setzen.
  - Prüfung: critical · Test: Hauptordner nicht vertraut, Worktree mit und ohne eigenen Eintrag; Test mit unlesbarem Hauptordner · manual

## Comments

- 2026-12-26: Das Kriterium zu den Einträgen aller Ordner kommt aus der Gegenprüfung von 117 bis 119 (6cc5eb9e87, P2-4): `get` je Ordner fiele in einem Unterordner auf die Vorgabe, also alle Konten. Die Frage zu Worktrees aus 118 ist entschieden (E324); die Regel baut 133.

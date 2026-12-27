# 73: Dateien mit Zugangsdaten nach einer pflegbaren Liste sperren

**What to build:** Eine Liste mit Mustern und Ausnahmen sagt, welche Dateien Zugangsdaten enthalten. Der Nutzer pflegt sie in den Einstellungen. Jede Operation, die Inhalte von Projektdateien herausgibt, fragt sie an einer Stelle; außer dem Besitzer bekommt niemand eine Datei der Liste.

**Type:** task

**Blocked by:** app-rahmen/120

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 126, 278, 325, 330, 331

Heute gibt `git.inspect` mit `working` mit „Sehen“ jede Textdatei des Projekts heraus, auch eine `.env` (`src/main/git/git-inspect.ts`). Dieselbe Frage stellt sich bei den Vergleichen (`git.diff`, `git.worktree-diff`, `git.review-diff`, `git.worktree-text`), bei Verlauf und Stash, wenn die Datei eingecheckt ist, und später bei dateien/93 bis 97 und beim Lesen vom Handy (agenten-zugriff/53). Eine Sperre aller ignorierten Dateien ist verworfen (E330).

**Grenze:** Die Liste gilt für Minimaps Schnittstelle. Ein Agent, der selbst im Ordner arbeitet, liest nach seinen eigenen Rechten. Ein Geheimnis in einer Datei mit anderem Namen erkennt sie nicht.

## Abnahmekriterien

- [ ] Die Vorgabe sperrt `.env` und `.env.*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`, `id_ed25519` und `id_ecdsa`, `.npmrc`, `.netrc` und `.pgpass`, in jedem Unterordner; `.env.example`, `.env.sample`, `.env.template` und `*.pub` sind Ausnahmen.
  - Prüfung: critical · Test je Muster und Ausnahme, auch in Unterordnern und mit anderer Groß- und Kleinschreibung · manual
- [ ] Der Nutzer ergänzt, ändert und entfernt Muster und Ausnahmen in den Einstellungen, sieht, was die Vorgabe ist, und stellt sie mit einem Klick wieder her. Ein ungültiges Muster nennt seinen Grund und wird nicht gespeichert.
  - Prüfung: standard · Komponententest; Sichtprüfung in der laufenden App · manual
- [ ] Nur der Mensch im Fenster ändert die Liste: `settings.set` lehnt sie für Agenten, externe Clients, Geräte und Erweiterungen ab, denn die Einstellung trägt Rechte (E325).
  - Prüfung: critical · Test je Art des Aufrufers · manual
- [ ] Eine Änderung gilt ab dem nächsten Aufruf, auch in einem zweiten Minimap mit demselben Profil. Ist die Liste nicht lesbar, gilt die Vorgabe, nie eine leere Liste.
  - Prüfung: critical · Test mit zwei Schreibern und mit beschädigter Datei · manual
- [ ] Jede Operation, die Inhalt einer Projektdatei herausgibt, fragt dieselbe Funktion und antwortet für eine Datei der Liste mit einem geschlossenen Grund, der die Liste nennt. Geprüft wird auch der alte Name einer Umbenennung und das Ziel eines Verweises. Dass es die Datei gibt, darf sie nennen.
  - Prüfung: critical · Regeltest: Eine Operation mit Dateiinhalt ohne diese Prüfung scheitert; Test je Operation und Art des Aufrufers · manual
- [ ] Der Besitzer im Fenster sieht und bearbeitet jede Datei wie bisher.
  - Prüfung: critical · Test am Weg des Fensters · manual
- [ ] `docs/breaking-changes.md` und die Beschreibung der Operationen nennen die Regel und ihre Grenze.
  - Prüfung: standard · Dokumente im Diff · manual

## Comments

- 2026-12-27: Aus der Prüfung von Paket 08 (`369016128f`). Der Nutzer hat entschieden (E331): nur Dateien mit Zugangsdaten sperren, und die Liste muss pflegbar sein. Die Liste gilt für die ganze App (Geltung `app`); eine eigene Liste je Projekt ist nicht entschieden und hier nicht enthalten.

# 101: Erweiterungen bekommen statt des ganzen Dateiwächters nur ihre Ordner

**What to build:** Eine Kern-Erweiterung erfährt nur von Änderungen in den Ordnern, die sie wirklich braucht.

**Type:** task

**Status:** needs-triage

Verwandt: erweiterungen/19 (erlaubte Glieder von `core`), performance/18

## Worum es geht

Vier Kern-Erweiterungen bekommen über `core` den Dateiwächter als Ganzes (`watcher`): das Studio, die Inbox, Azure DevOps und mit #448 die Pull Requests. Damit könnte jede jeden Ordner beobachten. Die Liste der erlaubten Glieder nennt den Grund, begrenzt den Zugang aber nicht.

## Vorschlag

Der Kern bietet je Erweiterung einen Zugang nur für ihre Ordner an. Bei den Pull Requests gibt es die Form schon in der Erweiterung (`record-folders.ts`: Stand eines Aktenordners, beobachten, nicht mehr beobachten). Gebaut würde er im Zusammenbau (`src/main/app/host-parts.ts`, `app-parts.ts`).

Nach 0.1.0 (Projektleitung, 31.12.2026).

## Acceptance criteria

- [ ] Keine der vier Erweiterungen hat `watcher` in der Liste der erlaubten Glieder.
  - Prüfung: standard · `tests/lint/core-glieder.test.ts`
- [ ] Was sie heute über Änderungen erfahren, erfahren sie weiter.
  - Prüfung: review · die vorhandenen Tests der vier Erweiterungen

# 32: Doku: Berechtigungsprofile in Architektur, Rezept und Glossar

**What to build:** `docs/architecture.md`, das Rezept `docs/howto/agent-provider.md` und `GLOSSARY.md` nennen das Profilmodell und seine Abbildung im Aufrufkatalog.

**Type:** task

**Blocked by:** 29

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Rezept: ein neuer Anbieter trägt je Profil seine Abbildung in den Katalog und nennt, was das Protokoll davon prüft.
  - Prüfung: review · Rezept an einem Fake-Anbieter durchgegangen · manual
- [ ] `GLOSSARY.md` hat „Berechtigungsprofil“ und „Abbildung“; `research/profile-inventar.md` als Stand vor der Migration markiert; `docs/breaking-changes.md` nennt umbenannte Profile.
  - Prüfung: standard · Inhalt verglichen · manual

## Comments
- 2026-12-22 (Umsetzung, Writer): `docs/howto/agent-provider.md` hat den Abschnitt „Berechtigungsprofile abbilden“ (Teilmenge je Weg, Tabelle `ProfileEntry[]`, Rolle je Zeile, was das Protokoll prüft, Folge beim Lockern, Aufzeichnung, gespeicherte Namen); `docs/architecture.md` den Absatz „Berechtigungsprofile“; `GLOSSARY.md` die Begriffe „Berechtigungsprofil“, „Abbildung“ und (als Bezug) „Aufrufkatalog“; `research/profile-inventar.md` ist als Stand vor der Migration markiert; `docs/breaking-changes.md` nennt die umbenannten Profile (`edit` zu `workspace`, `bypass` zu `full`) mit den Orten, an denen die alten Namen gelesen werden. Abweichungen von der Spec, wie der Code sie hat: Profile sind `ProfileEntry`-Zeilen am Weg (`CallPath.profiles`), kein Feld `profile` am `CallEntry`; ein Eintrag, den ein Profil setzt, hat im Weg die Rolle `call`; die Folge einer Lockerung ist `profileLoosening` mit fünf Texten unter `cliCalls.loosens`, kein `consequence` je Eintrag; `codex.chat` hält `approval` und `full` lesend. Rezept nicht an einem Fake-Anbieter durchgespielt, sondern gegen `profiles.ts`, `profile-overrides.ts` und die Aufzeichnungen geprüft.

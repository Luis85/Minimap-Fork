# 53: Remote Control ruft durch das Tor

**What to build:** Die Wege von Remote Control (`/prompt`, `/action`, Freigaben, Terminaleingabe, Liste der Sessions) rufen Operationen des Katalogs als Art `device`.

**Type:** task

**Blocked by:** 51, 49, agent-harness/11, agent-harness/12, sessions/72

**Status:** needs-info — wartet auf den Entwurf des HTTP-Gesichts

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 91, 92, 95

**Anforderungen:** A3, A11, A24

## Abnahmekriterien

- [ ] `/prompt` ruft `sessions.send`, Freigaben `sessions.answer`, die Liste `sessions.list`; kein Weg ruft mehr `item.steer`, `startNative` oder `item.answer` direkt.
  - Prüfung: standard · Suche im Code; bestehende Tests von Remote Control laufen · manual
- [ ] Die Liste und der Terminalbesitz brauchen kein offenes Fenster mehr, soweit der Entwurf es vorsieht.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual
- [ ] Das dokumentierte Verhalten bleibt: Die Kopplung erlaubt Prompts in native Sessions, der Schalter je Gerät Freigaben und Tasten im Terminal (E95).
  - Prüfung: critical · Test mit und ohne Schalter; `docs/remote-control.md` nachgezogen · manual
- [ ] In eine Terminal-Session schreibt ein Gerät nur mit dem Schalter und nur, wenn kein anderer schreibt (A24).
  - Prüfung: critical · Test mit einem zweiten Schreiber · manual

## Comments

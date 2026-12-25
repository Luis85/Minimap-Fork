# 11: `sessions.send`, `steer`, `interrupt` und `timeline` im Katalog

**What to build:** Vier Operationen des Harness für native Sessions, gerufen von Fenster, CLI und MCP durch dasselbe Tor.

**Type:** task

**Blocked by:** 10, sessions/73, sessions/71, agenten-zugriff/38

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 75, 92, 148, 168, 201, 267

**Anforderungen:** A4, A6, A17, A24

Die erwartete Folgenummer braucht Remote Control ([Erhebung](../../architecture/research/einordnung/f-http.md), Teil 6.5); die Regeln der Art `device` baut agenten-zugriff/61.

Ein Gerät kommt erst mit Schritt 11 ans Tor und zählt bei der Reservierung wie der Besitzer (E168). Fenster und Geräte sind in einer Session derselbe Schreiber, zwei Geräte ebenso (E201); die Fälle je Halter, Rufendem und Operation stehen in ADR `0054`, „Fenster und Gerät in derselben Session“, und agenten-zugriff/60 und agenten-zugriff/61 prüfen sie. Dieses Ticket baut das Register so, dass „derselbe Schreiber“ eine Frage an eine Funktion ist und kein Vergleich von Art und Kennung; die Art `device` selbst kommt mit agenten-zugriff/49.

Aus der dritten Prüfung von Schritt 11 ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md), P2-1), zu Kriterium 5: Die Folgenummer, die die Handyseite sendet, ist `messageVersion` (`src/shared/remote/native-state.ts`); laufender Text eines Laufs entwertet sie nicht. Den Vergleich für ein Gerät macht der Handler für `device` (agenten-zugriff/61, Kriterium 5), der `sessions.steer` die Kennung des laufenden Laufs gibt. Verglichen mit der Folgenummer des Schnappschusses wäre jeder Auftrag in einen laufenden Lauf veraltet.

## Abnahmekriterien

- [ ] `sessions.send` stellt einen Prompt (`PromptInput`) in eine native Session zu; Stufe `control`. Der Composer des Fensters sendet über dieselbe Operation.
  - Prüfung: standard · Test: ein Handler, zwei Wege, gleiche Zeitleiste · manual
- [ ] `sessions.steer` und `sessions.interrupt` wirken, soweit das Backend die Fähigkeit nennt; sonst antworten sie mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Backend · manual
- [ ] `sessions.timeline` liefert die Zeitleiste als Strom mit Wiedergabe ab einer Folgenummer; Stufe `see`.
  - Prüfung: standard · Test mit Abbruch und Wiederaufnahme · manual
- [ ] Schreibt schon ein anderer Aufrufer, antwortet `send` mit `session-busy`; derselbe Aufrufer wird vorgemerkt (A24). Für eine Terminal-Session antworten alle vier mit einem geschlossenen Grund. Fenster und gekoppelte Geräte gelten als derselbe Aufrufer (E168, E201): Zwischen ihnen antwortet `send` nie mit `session-busy`.
  - Prüfung: critical · Test je Fall · manual
- [ ] `sessions.send` nimmt wahlweise eine erwartete Folgenummer, `sessions.steer` eine erwartete Lauf-Kennung; stimmt sie nicht mehr, antwortet die Operation mit einem geschlossenen Grund und stellt nichts zu.
  - Prüfung: critical · Test: Senden mit veralteter Folgenummer · manual
- [ ] Ohne Fenster: eine native Session starten, einen Prompt senden, die Zeitleiste lesen.
  - Prüfung: standard · E2E gegen `minimap serve` mit dem Fake-Anbieter · manual
- [ ] Ein Nachtrag zu ADR `0034-agenten-api-nach-anwendungsfaellen` hält fest, dass Operationen mit `control` in eine native Session schreiben; der Satz „nothing writes into a session“ in `PRODUCT.md` gilt danach nur noch für Terminal-Sessions.
  - Prüfung: review · ADR und `PRODUCT.md` im Diff; der Nutzer hat den Nachtrag angenommen · manual
- [ ] Enthält die Umgebung das Profil von Minimap oder liegt sie darin, liest der Kern für `sessions.send` und `sessions.steer` ein persönliches Whiteboard nur ein, wenn `owner` sendet (E267). Nennt ein anderer Aufrufer, auch mit `control`, eines als Verweis, bekommt er einen geschlossenen Grund, und nichts wird zugestellt oder vorgemerkt. Die Prüfung ist die Funktion aus dateien/96; wer zuerst drankommt, baut sie.
  - Prüfung: critical · Test je Art von Aufrufer, die es beim Bau gibt, mit einer Umgebung, die das Profil enthält, und mit dem Ordner `whiteboards/` des Profils als Umgebung; Test: Zeitleiste und Vormerkung bleiben unverändert · manual

## Comments

- 2026-12-25 (zweite Prüfung der Einordnung von #79): Letztes Kriterium neu. Heute setzt der Kern beim Senden den Inhalt einer Datei für ihren Verweis ein (`fileContent` in `src/main/sessions/native-context.ts`), während `PromptInput` den Inhalt schon mitbringt (`content` in `src/shared/prompts/input.ts`). Bleibt das Einlesen im Kern, läse ein Aufrufer über die Zeitleiste sonst ein persönliches Whiteboard.

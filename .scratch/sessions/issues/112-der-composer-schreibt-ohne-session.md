# 112: Der Composer schreibt ohne Session

**What to build:** „Neuer Chat“ öffnet einen Composer mit eigenem Entwurf, ohne eine Session anzulegen. Erst das Senden macht daraus einen Chat.

**Type:** task

**Blocked by:** 111

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 3 · Entscheidungen 365, 367, 382

**Anforderungen:** A2, A25

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Vier Wege öffnen heute einen leeren Chat: der Schnellstart (`src/renderer/src/stores/native-quick-start.ts`, der leere Chats auch wiederverwendet), die rechte Seitenleiste (`sidebar-chat.ts`), der Startdialog (`src/renderer/src/composables/use-native-start.ts`) und „In neuem Chat fortsetzen“ (`native-continuation.ts`). Die Seitenleiste führt den Entwurf schon vor dem Start (`handOver`).

Was heute an der Kennung der Session hängt, braucht vor dem Senden einen anderen Halt: Arbeitsstand (`attachSession`, `contexts.begin`), Übergabetext (`workContextContinuations.bind`), Dateien und Skills des Ordners, Wahl von Modell und Rechten.

## Abnahmekriterien

- [ ] Keiner der vier Wege legt vor dem Senden eine Session an. Wer den Composer öffnet und schließt, hinterlässt weder Eintrag noch Gespräch beim Anbieter.
  - Prüfung: critical · Test je Weg: Register, Verlauf und Aufrufe am Fake-Anbieter bleiben leer · manual
- [ ] Mehrere offene Composer haben je einen eigenen Entwurf, auch im selben Ordner und in zwei Fenstern. Nach Neuladen und Neustart sind alle wieder da, mit Ordner, Anbieter und Wahl.
  - Prüfung: critical · E2E mit zwei Composern und Neustart · manual
- [ ] Mit dem Senden wird aus dem Composer an derselben Stelle der Chat, ohne Sprung und ohne verlorenen Fokus. Scheitert es, steht der Text noch da, und der Grund erscheint als Wort.
  - Prüfung: review · E2E; gefilmter Übergang nach `docs/howto/live-pruefung.md` · manual
- [ ] Arbeitsstand, Übergabetext, Dateien, Skills und Bild aus dem Fenster gehen mit der ersten Nachricht mit wie heute.
  - Prüfung: critical · Test je Anhang: derselbe Auftrag beim Anbieter wie vorher · manual
- [ ] Leere native Sessions aus früheren Fassungen bleiben, wie sie sind; ihr Entwurf ist lesbar. Es kommen keine neuen dazu.
  - Prüfung: standard · Test mit einem Profil der Vorversion · manual
- [ ] Den Eintrag `native.open` ohne Auftrag gibt es im Fenstervertrag nicht mehr. Alle Texte stehen in Deutsch und Englisch im Katalog, ohne erklärenden Satz.
  - Prüfung: standard · Suche unter `src/shared/contract/`; Texte im Diff · manual

## Comments

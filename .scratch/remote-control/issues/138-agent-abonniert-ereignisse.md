---
stage: verify
---

# 138: Ein Agent abonniert Ereignisse und wird davon geweckt

**What to build:** Ein Agent wählt für seinen eigenen Chat Ereignisse aus dem Katalog, etwa „Prüfungen von #372 fertig“. Tritt eines ein, arbeitet der Chat mit seinem Wissen weiter, ohne dass der Nutzer schreibt.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A5

## Anlass

124 weckt nur bei einer Datei, und nur der Mensch kann es einrichten. Die Projektleitung erfährt von CI-Ergebnissen und fertigen Sessions erst, wenn der Nutzer „stand“ schreibt.

## Vorgaben

- Werkzeug des `minimap`-Servers für den eigenen Chat, nach dem Muster von `chat_rename` und `chat_branch`: abonnieren, ansehen, beenden. Ein anderer Chat ist nicht wählbar.
- Ereignisse und Filter wie in `autopilots_events` und `where` von `autopilots_propose`; kein zweiter Katalog. Dazu eine Datei des Projekts wie in 124.
- Der Mensch erlaubt es je Chat **einmal**, mit einer Rückfrage im Chat wie bei `chat_branch`. Danach abonniert der Agent ohne weitere Rückfrage. Am Handy sieht der Mensch alle Abos und kann jedes einzeln oder alle beenden.
- Ein Abo gilt einmalig oder bis auf Weiteres, höchstens 7 Tage.
- Grenzen: 10 Abos je Chat, 30 Weckungen in 24 Stunden, mindestens 2 Minuten zwischen zwei Weckungen. Die Grenze von fünf aus 124 gilt für selbst gewählte Abos nicht, sonst stünde der Chat nach kurzer Zeit wieder; für das Wecken aus 124 bleibt sie.
- `src/main/remote-control/wakes.ts` erweitern, nicht daneben bauen. Abgrenzung zum Watcher (#383): Der beginnt eine neue Session, hier geht ein bestehender Chat weiter.

## Abnahmekriterien

- [x] Ohne Erlaubnis lehnt das Werkzeug ab und nennt den Grund. Der Agent kann sie sich nicht selbst geben; ein Entzug beendet alle Abos sofort.
  - Prüfung: critical · Unit-Test
- [x] Ein passendes Ereignis weckt den Chat genau einmal, ein unpassendes nie. Arbeitet er gerade, wartet die Weckung. Mehrere Ereignisse ergeben eine Nachricht, die alle nennt.
  - Prüfung: critical · Unit-Test
- [x] Die Nachricht nennt Ereignis, Kennungen, Nummern und feste Werte. Titel, Nachrichten und Dateiinhalte stehen nie darin; ein Branchname ist als Angabe von außen gekennzeichnet.
  - Prüfung: critical · Unit-Test
- [x] Was der Chat selbst auslöst, weckt ihn nicht, etwa das Ende seines eigenen Laufs.
  - Prüfung: critical · Unit-Test
- [x] Alle Grenzen gelten. Ist die Tagesgrenze erreicht, steht „Wecken angehalten“ mit Grund im Chat, bis der Mensch schreibt oder die 24 Stunden vorbei sind.
  - Prüfung: critical · Unit-Test mit gestellter Uhr
- [x] Das Wecken ändert keine Berechtigung: Was der Chat vorher fragen musste, fragt er weiter.
  - Prüfung: critical · Unit-Test
- [x] Abos überstehen einen Neustart und halten kein Update der App auf, solange der Chat nicht arbeitet.
  - Prüfung: critical · Unit-Test
- [ ] Die Projektleitung abonniert die Prüfungen von #372 und wird bei deren Ende ohne Zutun des Nutzers geweckt.
  - Prüfung: review · in der laufenden App · Projektleitung

## Comments

- 26.12.2026, Projektleitung: Vom Nutzer am selben Tag so gewünscht („von Ereignissen geweckt werden und selber abonnieren“). Die Zahlen der Grenzen sind mein Vorschlag.
- 26.12.2026, Umsetzung: gebaut, wartet auf die CI.
  - **Für den Agenten:** `chat.subscribe`, `chat.subscriptions` und `chat.unsubscribe`, nur für den eigenen Chat, Fassung 1.9 der Agenten-API. Abonnieren lässt sich jedes Ereignis des Katalogs mit denselben Filtern wie beim Auslöser eines Autopiloten oder eine Textdatei des Projekts.
  - **Erlaubnis:** Das erste Abo fragt im Chat, am Rechner und am Handy; danach fragt keines mehr. Auch unter „Alles erlauben“ fragt es einmal, und der Schalter beantwortet eine offene Frage nicht. Nach einem Nein fragt der Agent im selben Auftrag nicht noch einmal. Nach einem Entzug erlaubt es nur der Mensch wieder.
  - **Am Handy:** „Mehr zum Chat → Abonnierte Ereignisse“: jedes einzeln oder alle beenden, Erlaubnis geben und nehmen. Der Kopf sagt „Wird geweckt“ oder „Wecken angehalten“. Am Rechner gibt es nur die Rückfrage, keine Liste.
  - **Eigenes:** Erkannt werden der eigene Lauf und, solange der Chat arbeitet, Dateien, Tickets, Commits und Pull Requests, die er selbst angefasst hat. Die Prüfungen nach dem eigenen Push wecken, denn darauf wartet er.
  - **GitHub:** Solange ein Chat ein Ereignis der Pull Requests abonniert hat, liest Minimap GitHub so regelmäßig wie für einen Autopiloten.
  - **Nach einem Neustart** holt der Chat aus dem Journal nach, was inzwischen geschah. Kennt das Journal die Stelle nicht mehr, zählt die Zeit.
  - Gemessen in Chromium bei 390, 320 und quer 844 px, deutsch und englisch: kein Ziel unter 44 px, nichts ragt hinaus. Nicht geprüft: iPhone, WebKit, ein echter Lauf in der App (macht die Projektleitung mit #372).
- 26.12.2026, Umsetzung: `Entwurf grün` auf `e78ada4ade` (https://github.com/MichaelKayos/Minimap/actions/runs/52015322129). Offen: der echte Lauf mit den Prüfungen von #372, den macht die Projektleitung.

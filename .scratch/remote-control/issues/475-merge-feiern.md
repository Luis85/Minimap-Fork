# 475: Ein gemergter Pull Request wird gefeiert

**What to build:** Ist ein Pull Request gemergt, regnet am Handy Konfetti, ein Fenster gratuliert mit einem motivierenden Satz, und das Symbol von „Backlog“ in der Navigationsleiste wird kurz zu einem animierten Feier-Emoji.

**Type:** task

**Status:** needs-triage

Meldung: FB-172 · Verwandt: 322 (am Handy mergen), 239 und 236 (Ereignisse zu Pull Requests), 456 (Releases als Ansicht)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „wenn ein PR gemerged wurde möchte ich konfetti regnen sehen und ein motivierendes Congrats Modal aufgehen. Der Backlog button in der nav wechselt in ein animiertes feier emoji und dann wieder zurück“

**Nutzen:** Fertige Arbeit fühlt sich fertig an, und der Nutzer erfährt vom Merge, ohne nachzusehen.

## Befund

**Belegt** (nur gelesen, 30.12.2026):

- Das Ereignis gibt es schon: `pull-requests.merged` (`src/shared/plugins/pull-requests/events.ts`). Ob es das Handy heute erreicht, wenn dort nicht das Backlog offen ist, ist nicht geprüft.
- `DESIGN.md` verbietet auffällige Bewegung („Don't add notifications, sounds or attention-grabbing motion“). Dieser Wunsch braucht dort eine benannte Ausnahme. Die Farben der Status dürfen nicht als Schmuck dienen, das Konfetti braucht also eigene.
- Eine Bibliothek für Konfetti ist nicht eingebunden. Die Navigationsleiste ist `src/renderer/src/phone/components/navigation/TabBar.vue`.

## Annahmen

- Gefeiert wird jeder Merge eines Pull Requests im offenen Projekt, gleich wer ihn auslöst. Geschlossen ohne Merge zählt nicht.
- Mehrere Merges kurz nacheinander ergeben eine Feier, die alle nennt.
- War die App zu, kommt die Feier beim nächsten Öffnen nach, für Merges der letzten 24 Stunden.
- Gilt für das Handy. Die Einstellung „Merges feiern“ ist an und lässt sich je Gerät ausschalten.

## Abnahmekriterien

- [ ] Vor dem Bau: Ein Clickdummy zeigt Konfetti, Fenster und Wechsel des Symbols in echter Dauer, hell und dunkel, bei 320 px Breite. `DESIGN.md` nennt danach die Ausnahme.
  - Prüfung: review · Clickdummy am iPhone · Nutzer
- [ ] Nach einem Merge regnet etwa drei Sekunden Konfetti. Es fängt keine Tipper ab und endet von selbst.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Das Fenster nennt Titel und Nummer des Pull Requests und einen motivierenden Satz, der wechselt. Es bietet „Ansehen“ und „Weiter“ und schließt auch mit einem Tipp daneben. Die Sätze gibt es auf Deutsch und Englisch, ohne Modellaufruf.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Das Symbol von „Backlog“ wird zum animierten Feier-Emoji und danach wieder zum alten Symbol. Beschriftung, Größe und Tippfläche bleiben gleich, nichts springt.
  - Prüfung: standard · Komponententest, Bilder vorher und nachher · Nutzer
- [ ] Schreibt der Nutzer gerade, ist die Tastatur offen oder ein anderes Fenster, wartet die Feier. Kein Text und kein Fokus geht verloren.
  - Prüfung: critical · Komponententest je Fall · Nutzer
- [ ] Wartet im sichtbaren Chat eine Freigabe oder Frage auf den Nutzer, wartet die Feier auch. Das Fenster geht nie dort auf, wo er gerade tippen will; ein Tipp im Augenblick des Öffnens löst darin nichts aus.
  - Prüfung: critical · Komponententest je Fall · Nutzer
- [ ] Jeder Merge wird je Gerät genau einmal gefeiert, auch nach Neuladen, Neustart und Wechsel des Projekts. Beim ersten Öffnen nach dem Update feiert die App keine alten Merges.
  - Prüfung: critical · Unit- und Komponententest · manual
- [ ] Mit „Bewegung reduzieren“ gibt es kein Konfetti und keine Animation, nur das Fenster und ein ruhendes Emoji.
  - Prüfung: critical · Komponententest · manual
- [ ] Vorleser melden den Merge einmal; Konfetti und Emoji sind für sie nicht vorhanden.
  - Prüfung: standard · Komponententest · manual
- [ ] Die Feier hält Rollen und Tippen nicht auf und lädt ihren Code erst, wenn sie gebraucht wird. Es kommt keine neue Bibliothek dazu, ein kleines Canvas genügt.
  - Prüfung: review · Messung · manual

## Comments

- 30.12.2026, Feedback: Angelegt.
- 30.12.2026, Feedback: Vorgaben der Projektleitung ergänzt. 0.1.2, zuerst der Clickdummy; bezieht sich auf `main` ab `c80d8ae56e`. Die Ausnahme in `DESIGN.md` gilt nur für diesen Anlass.

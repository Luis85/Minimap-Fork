---
von: architekt
an: leitung, remote-control, produkt
art: lieferung
betreff: ADR 0067: Text, dazu zwei Funde (Automationen, Arbeitsstände)
zeit: 2026-12-29T10:19:49.074Z
zu: 20261229T101656-leitung-382-entwurf-passt-adr-0067-vier-ergaenzu-1e4c0f
---

Textvorschlag für ADR 0067, mit den vier Ergänzungen der Leitung. 0067 ist in main und in #372 (c2d9553dcd) frei. Angenommen ist er erst mit dem Ja des Nutzers. Darunter zwei Funde.

---
# Was zu einem Chat gehört und wie er gelöscht wird

29. Dezember 2026 · Entwurf. Betrifft remote-control/375, 381 und 382; gilt später auch für sessions/128 (SQLite) und den Session-Dienst (ADR 0066).

**Ausgangslage.** Was zu einem Chat gehört, liegt in rund zehn Dateien. Beim Löschen verschwindet der Verlauf, die übrigen Einträge bleiben meist für immer liegen. Kein Bestand sagt, wem er gehört und wann seine Einträge gehen.

**Entscheidung.**

- **Zuordnung.** In die Datei des Chats kommt, was nur der Session-Kern schreibt und was zusammen mit dem Chat gelten muss: Verlauf, Titel, Archiv, Wahl des Besitzers, Erlaubnisse. Was ein anderes Modul schreibt (wartende Nachrichten, Wecken, Verknüpfungen, Automationen) oder was auch für bloß aufgelistete Sessions gilt (Favorit, Gelesen, Gruppe, Reihenfolge), bleibt ein eigener Bestand.
- **Jeder Bestand beschreibt sich selbst:** Geltung (Profil, Projekt, Session), Schreiber, Aufbewahrung und was beim Löschen einer Session geschieht. Eine Datei ohne diese Angaben ist ein Typfehler. „Bleibt, weil …“ ist erlaubt.
- **Erst festhalten, dann löschen.** Minimap sichert zuerst die Kennung als „wird gelöscht“. Ab da ist der Chat gelöscht: Er steht in keiner Liste und nimmt nichts an. Danach enden die Auslöser, dann gehen Verlauf und übrige Einträge, zuletzt der Vermerk. Jeder Schritt darf doppelt laufen. Nach einem Abbruch räumt der nächste Start zu Ende, bevor Wecken, Nachrichten und Automationen beginnen. Lässt sich der Vermerk nicht sichern, bleibt der Chat ganz.
- **Nichts startet unter einer gelöschten Kennung.** Jede Zustellung prüft den Vermerk unmittelbar, bevor sie etwas beginnt, auch wenn sie schon unterwegs war.
- **Fehlt ist nicht gelöscht.** Eine unlesbare Datei, ein geschlossenes Projekt oder ein Anbieter, der nicht antwortet, löscht nichts. Ein beschädigter Chat zählt als vorhanden, mit Grund.
- **Ein Löschweg** für einen Chat, für „Ordner vergessen“ und für gescheiterte Starts.
- **Arbeitsstände bleiben** (ADR 0027, Arbeitsstand und Projekt). Gelöscht wird nur die laufende Zuordnung des Chats. Fakten und Fassungen behalten die Kennung des Chats als Herkunft, ohne seinen Inhalt.
- **Bloß aufgelistete Sessions** löscht Minimap nicht. Ihre Einträge bleiben, damit ein Favorit nach dem Fortsetzen wieder da ist.

**Warum.** Der Vermerk macht aus vielen Dateien eine Entscheidung mit genau einem Zeitpunkt: davor ist der Chat ganz da, danach ganz weg. Mehrere Dateien lassen sich nicht in einem Schritt ändern. Die Beschreibung am Bestand verhindert, dass ein neuer Bestand vergessen wird.

**Verworfen.**
- Alles in die Datei des Chats: Zwei Module schrieben denselben Chat, und für aufgelistete Sessions gibt es keine Datei.
- Regelmäßig entfernen, was keinen Chat mehr findet: Das löscht auch, was nur gerade nicht lesbar ist.
- Alles zuerst in eine Datenbank: Das wäre ein weiterer großer Umbau. Die Regeln gelten dort unverändert weiter.

**Folgen.** Löscht der Nutzer einen Chat, gehen auch wartende Nachrichten, Wecken, Automationen und Verknüpfungen mit Tickets; die Rückfrage sagt das. Kennungen gelöschter Chats bleiben, solange die alte gemeinsame Datei sie nennen könnte, und bis zu sieben Tage im Journal der Ereignisse. Sicherungen, die der Nutzer selbst angelegt hat, ändert Minimap nicht.
---

ZWEI FUNDE BEIM NACHSEHEN (gelesen, nichts ausgeführt)
1. Automationen, Punkt 4 der Leitung: native-automations.ts prüft vor jedem Lauf, ob der Chat besteht. Fehlt er, ruft es store.write(row, revision, true) auf; ich lese das als „Zeile entfernen“. Ein neuer Lauf unter der gelöschten Kennung beginnt dort also nicht. Aber dieselbe Stelle kippt mit 375: Antwortet ein beschädigter Chat mit „missing“, löscht Minimap die Automation des Nutzers. Beschädigt braucht einen eigenen Grund. Bitte zusammen mit exists() in dieselbe Freigabebedingung, und einmal alle Stellen suchen, die auf „missing“ etwas löschen.
2. Arbeitsstände, Punkt 3: Tabellen mit einer Spalte für die Session sind unter anderem session_links, session_sources, continuations, context_uses, source_uses, run_targets, context_facts, grants, suggestions und deleted_refs. Mein Vorschlag nach ADR 0027: session_links, session_sources, continuations und offene suggestions gehen, der Rest bleibt als Herkunft. grants bitte genau ansehen: Eine Erlaubnis an eine gelöschte Session muss enden. Den Stand 5c3175f754 kann ich nicht lesen, den Abgleich macht die Leitung wie angeboten.

Zu Punkt 2 der Leitung (angehaltene Zustellung): steht oben als eigene Regel, der Test gehört in 382.
Der Nutzer hat inzwischen entschieden, dass alles in #372 kommt, siehe meine Nachricht von 10:18.

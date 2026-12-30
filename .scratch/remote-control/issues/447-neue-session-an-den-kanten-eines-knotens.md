# 447: Plus-Knöpfe an den vier Seiten eines Knotens beginnen eine neue Session

**What to build:** Am aktiven Knoten der Mindmap erscheint an jeder der vier Seiten ein Plus. Ein Tipp beginnt dort eine neue Session: links als übergeordnete, oben und unten als Geschwister, rechts als Kind.

**Type:** task

**Blocked by:** 281

**Status:** needs-triage

Meldung: FB-157 · Verwandt: 71 (Mindmap), 281 (Chats unterordnen), 308 (Tippen wählt die Session), 309 (Verknüpftes in der Mindmap), 340 (Mindmap-Knopf im Eingabefeld)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 29.12.2026: „wenn ich auf der minimap einen node aktiviere möchte ich, dass an allen 4 enden ein add icon button erscheint. Bei tap auf diesen button kann ich an der entsprechenden kante eine neue session starten. links ist parent, oben/unten siblings, rechts children.“

**Nutzen:** Man plant und verteilt Arbeit direkt auf der Karte. Wo eine neue Session hingehört, zeigt man, statt sie danach einzuordnen.

## Befund

**Belegt** (nur gelesen):

- Ein Tipp macht einen Knoten aktiv, ein zweiter öffnet den Chat (308, `MindMap.vue`). Die Karte wächst nach rechts, der Ursprung steht links; die vier Richtungen passen also zur Darstellung.
- Nach rechts gibt es den Weg schon: „Abzweigen“ im Eingabefeld beginnt einen Zweig, der das bisherige Gespräch kennt (`MapDock.vue`). Für Geschwister und Übergeordnete gibt es keinen.
- Eine Session über eine bestehende zu setzen, geht heute nicht: Die Beziehung entsteht nur durch Abzweigen oder Zusammenführen. Die reine Ordnung ohne Gesprächskontext bringt erst 281, dem die Mindmap folgen soll.
- Zwischen zwei Spalten sind 34 Pixel Platz, zwischen zwei Zeilen 12 (`mindmap.ts`). Für Knöpfe, die man sicher trifft, reicht das nicht ohne Weiteres.

## Entscheidung

Der Nutzer am 29.12.2026 (a): Was die neue Session weiß, hängt von der Richtung ab.

- **Rechts (Kind):** wie „Abzweigen“ heute, die neue Session kennt das Gespräch dieses Knotens.
- **Oben und unten (Geschwister):** Zweig desselben übergeordneten Chats, einsortiert direkt über oder unter dem Knoten. Sie kennt das Gespräch des übergeordneten, nicht das des Knotens.
- **Links (übergeordnet):** neue Session ohne Vorwissen, eingeordnet zwischen den Knoten und seinen bisherigen übergeordneten Chat. Am Gespräch des Knotens ändert sich nichts.

## Abnahmekriterien

- [ ] Nur am aktiven Knoten stehen vier Plus-Knöpfe, links, oben, unten und rechts. Wird ein anderer aktiv, wandern sie mit; die Karte springt dabei nicht.
  - Prüfung: standard · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Jeder Knopf ist auf mindestens 44 mal 44 Pixeln sicher zu treffen, auch zwischen dicht stehenden Knoten und am Rand der Karte. Er löst weder den Nachbarknoten noch das Öffnen des Chats aus.
  - Prüfung: critical · Komponententest, dazu am iPhone · Nutzer
- [ ] Ein Tipp zeigt an der gewählten Stelle einen Platzhalter mit Linie, und das Eingabefeld gilt der neuen Session. Es sagt, was entsteht, etwa „Neu neben „Titel““.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Erst das Senden startet die Session. Abbrechen entfernt den Platzhalter, startet nichts und lässt den Entwurf des Knotens unberührt.
  - Prüfung: critical · Komponententest
- [ ] Danach steht die neue Session genau an der gewählten Stelle, auch in der Chat-Übersicht, nach Neuladen und auf anderen Geräten.
  - Prüfung: critical · Test am Hauptprozess, Komponententest je Richtung · Nutzer
- [ ] Links eingefügt, behält der Knoten seine Kinder, seinen Verlauf und seine Herkunft; er rückt nur eine Ebene tiefer.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Ein Kind kennt das Gespräch des Knotens, Geschwister kennen das des übergeordneten Chats und nicht das des Knotens, eine neue übergeordnete Session beginnt leer.
  - Prüfung: critical · Test am Hauptprozess je Richtung
- [ ] Vor dem Senden ist zu sehen, ob die neue Session ein Gespräch kennt und welches.
  - Prüfung: critical · Komponententest
- [ ] Am ersten Knoten eines Baums gibt es oben und unten keinen Knopf, weil dort ein übergeordneter Chat fehlt.
  - Prüfung: standard · Komponententest
- [ ] Beim Zusammenführen, ohne Verbindung und ohne das Recht, Sessions zu starten, erscheinen die Knöpfe nicht. Lässt sich von einem Knoten nicht abzweigen, fehlt nur der betroffene Knopf.
  - Prüfung: critical · Komponententest je Fall, Vertragstest
- [ ] „Abzweigen“ im Eingabefeld und das Plus rechts gehen denselben Weg.
  - Prüfung: standard · Komponententest
- [ ] Vorleser hören je Knopf, was er tut, etwa „Neue Session unter „Titel“ beginnen“.
  - Prüfung: standard · Komponententest, dazu VoiceOver · manual

## Comments

- 29.12.2026, Feedback: Angelegt. Annahmen: „minimap“ meint die Mindmap der Sessions am Handy; „starten“ heißt, dass man zuerst im Eingabefeld schreibt und mit dem Senden startet; am ersten Knoten entfallen die Knöpfe für Geschwister. Vorschlag: vor dem Bau ein Clickdummy, weil Platz und Treffsicherheit am Handy entscheiden.
- 29.12.2026, Feedback: Laut Projektleitung für 0.1.2 vorgesehen, nach 281 und zuerst als Clickdummy. Er zeigt die vier Knöpfe zwischen dicht stehenden Knoten bei 320 Pixel und was die neue Session weiß.
- 29.12.2026, Feedback: Entscheidung a eingetragen, der Vorschlag gilt damit.

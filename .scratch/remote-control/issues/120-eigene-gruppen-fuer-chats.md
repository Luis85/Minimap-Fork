---
stage: verify
resolved_from: ready-for-agent
---

# 120: Eigene Gruppen für Chats

**What to build:** Auf dem Handy legt man Gruppen an, benennt sie selbst und legt Gespräche hinein.

**Type:** task

**Blocked by:** 96, 203

**Status:** resolved

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · ändert Entscheidung 97 („Eigene, selbst benannte Gruppen gibt es nicht“)

## Anlass

Der Nutzer will Gruppen selbst anlegen und benennen (26.12.2026). Status, Projekt und Pull Request ordnen nach dem Zustand der Arbeit; eigene Gruppen ordnen nach dem Thema, auch über Projekte hinweg.

## Vorgaben

Vom Nutzer: Gruppen selbst anlegen und selbst benennen. Der Rest sind Vorschläge der Projektleitung, angelehnt an 96:

- „Eigene“ ist eine weitere Gruppierung neben Status, Projekt, Pull Request und ohne Gruppen.
- Ein Gespräch liegt mit allen Zweigen in höchstens einer Gruppe. Gespräche ohne Gruppe stehen darunter unter „Ohne Gruppe“.
- Favoriten bleiben oben wie in Entscheidung 98. Die Gruppe eines Favoriten bleibt gespeichert und gilt wieder, wenn der Stern weg ist.
- Gruppen liegen am Rechner wie Favoriten, mit demselben Recht zum Ändern (Entscheidung 99).
- Die Gruppen stehen nach Namen geordnet. Umsortieren und Ziehen gehören nicht dazu.
- Keine erklärenden Texte in der Oberfläche; vorhandene Bausteine verwenden.

## Abnahmekriterien

- [x] Eine Gruppe lässt sich anlegen, umbenennen und löschen. Beim Löschen bleiben die Gespräche erhalten und stehen unter „Ohne Gruppe“.
  - Prüfung: standard · Komponententest
- [x] Ein Gespräch lässt sich an der Zeile in eine Gruppe legen, verschieben und herausnehmen, auch in eine dabei neu angelegte. Seine Zweige gehen mit.
  - Prüfung: standard · Komponententest
- [x] Eine leere Gruppe bleibt in der Ansicht „Eigene“ sichtbar. Leere und doppelte Namen nimmt der Rechner nicht an, und das Handy nennt den Grund.
  - Prüfung: standard · Unit- und Komponententest
- [x] Gruppen und Zuordnung gelten auf jedem gekoppelten Gerät und überstehen einen Neustart der App.
  - Prüfung: standard · Unit-Test
- [x] Ohne „Freigaben und Terminaleingaben erlauben“ sind Gruppen zu sehen, aber nicht zu ändern; der Rechner lehnt eine Änderung ab.
  - Prüfung: critical · Unit-Test am Rechner und Komponententest
- [x] Bei 390 und 320 px ist auch mit langem Gruppennamen nichts abgeschnitten, und jedes Ziel misst mindestens 44 px.
  - Prüfung: review · Bilder der Handyseite

## Comments

- 26.12.2026, Umsetzung: `Entwurf grün` auf `47454cfa7e` ([Lauf 51978799546](https://github.com/MichaelKayos/Minimap/actions/runs/51978799546)) mit Unit-Tests und E2E unter Linux.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.

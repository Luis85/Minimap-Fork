---
stage: verify
---

# 260: Die Aktionen eines Chats stehen in einem eigenen Menü

**What to build:** Ein eigener Knopf „⋯“ öffnet ein Menü mit allem, was sich mit dem Chat tun lässt. „Mehr zum Chat“ zeigt nur noch Angaben; die Knöpfe an seinem Ende entfallen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-062 · Verwandt: 221, 230 (Blatt „Mehr zum Chat“), 134 (Chat nach dem Zielbild), 204 (umbenennen), 124, 138, 139 (wecken), 67, 71 (archivieren, Mindmap), 243 (Menü am Plus), 249 (PR erstellen), 261 (Gestaltung des Blatts)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „die action buttons am ende des more about modal gehen bei langen modals ausserhalb des screens und werden übersehen. Für die action buttons brauchen wir einen dedizierten button und ein dediziertes menü.“

**Nutzen:** Umbenennen, Wecken und Archivieren sind mit zwei Tipps erreichbar und nicht mehr unter Zahlen versteckt.

## Befund

**Belegt** (nur gelesen, `ChatSheet.vue`):

- Bis zu sechs Knöpfe stehen nach allen Angaben: Mindmap, Umbenennen, „Bei Änderung wecken“, „Täglich wecken“, „Wecken durch den Agenten“, Archivieren. Schon bei 221 musste man dafür 115 px rollen. Seitdem kamen Verknüpfungen, Arbeitsstand und Aktivität dazu, mit 255 folgt „Erstellt“.
- Mindmap und Wecken sind auch über Zeilen im Abschnitt „Aktivität“ erreichbar.
- Der Kopf darf nach dem Zielbild höchstens zwei Aktionen haben (134). Der Kontextknopf ist die eine.

## Vorschlag

„⋯“ im Kopf des Chats, neben dem Kontextknopf. Der Kontextknopf steht für Angaben, „⋯“ für Aktionen.

| Gruppe | Einträge |
| --- | --- |
| Chat | Umbenennen, Mindmap |
| Wecken | Bei Änderung, Täglich, Durch den Agenten; je mit Stand, etwa „Täglich, 08:00“ |
| Abgesetzt am Ende | Archivieren, bei Zweigen mit deren Zahl |

## Abnahmekriterien

- [ ] „⋯“ ist im Chat immer sichtbar, ohne zu rollen, und öffnet das Menü mit einem Tipp. Bei 320 px bleibt der Titel lesbar.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer
- [x] Alle heutigen Aktionen des Blatts stehen im Menü, mit denselben Rechten und Rückfragen. In „Mehr zum Chat“ gibt es am Ende keine Knöpfe mehr.
  - Prüfung: standard · Komponententest je Aktion
- [x] Das ganze Menü passt ohne Rollen auf das iPhone des Nutzers, auch mit offener Tastatur bleibt jeder Eintrag erreichbar. Jeder Eintrag ist mindestens 44 px hoch.
  - Prüfung: standard · Test im Browser bei 390 × 844 und 320 px
- [x] Archivieren steht abgesetzt und fragt weiter nach. Geht etwas gerade nicht, steht der Grund am Eintrag.
  - Prüfung: critical · Komponententest
- [x] Tipp daneben, „Zurück“ und Wischen schließen das Menü. Entwurf und Leseposition bleiben, wie sie sind.
  - Prüfung: standard · Komponententest
- [x] Umbenennen und Wecken öffnen direkt ihr Feld; Abbrechen führt in den Chat zurück und nicht in „Mehr zum Chat“.
  - Prüfung: standard · Komponententest
- [ ] Mit Vorleser und Tastatur bedienbar; solange das Menü offen ist, ist „⋯“ hervorgehoben (259).
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen: Der Knopf steht im Kopf des Chats, nicht im Blatt, damit kein zweites Fenster über dem ersten aufgeht. „PR erstellen“ bleibt am Eingabefeld (249) und kommt nicht doppelt ins Menü.
- 27.12.2026, Projektleitung: angenommen, der Platz im Kopf passt zum Zielbild (zwei Aktionen). Zusammen mit 254, 255, 150 und der Anzeige aus 257 bauen: So wächst das Blatt nicht noch einmal mit Knöpfen darunter.
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus.
  - **Geändert gegenüber dem Vorschlag:** Der Knopf zum Pull Request saß im Kopf und wäre die dritte Aktion. Er ist jetzt der erste Eintrag im Menü und steht weiter unter „Stand“. Das kostet dort einen Tipp mehr.
  - Geht etwas gerade nicht, steht der Grund am Eintrag: keine Verbindung, belegt, der Agent arbeitet noch, eine Frage ist offen.
  - Lässt sich mit einem Chat nichts tun, fehlt „⋯“, etwa ohne das Recht dazu.
  - **Im Browser gemessen:** Das Menü ist 403 px hoch und rollt weder bei 390 × 844 noch bei 320 × 568. Alle Einträge sind mindestens 44 px hoch. Mit offener Tastatur ist es nur im Browser, nicht am iPhone geprüft.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 2, 3, 4, 6 belegt. Offen: 5: Test für Wischen und Leseposition. 7: Test für Hervorhebung und Tastatur. 1: Nutzer.
- 28.12.2026, Umsetzung: Fehlende Tests ergänzt: Wischen und Esc schließen nur das Menü, die Leseposition bleibt, der Fokus beginnt am Titel und kehrt zum Knopf zurück (5, 7; `Swipe.test.ts`, `ChatMenu.test.ts`). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 5. Der Rest braucht das iPhone oder VoiceOver.

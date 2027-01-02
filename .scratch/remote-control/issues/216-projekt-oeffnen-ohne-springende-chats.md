---
stage: verify
---

# 216: Beim Öffnen eines Projekts stehen die Chats flach und gesperrt da

**What to build:** Ein Projekt zeigt seine Chats vom ersten Bild an in ihrer endgültigen Ordnung; solange es noch öffnet, sagt die Seite das, statt die Chats als gesperrt zu zeigen.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-019 · Verwandt: 83 (Projekt öffnen), 203 (Zweige in der Übersicht), 208 (Projektauswahl), 210 (feste Reihenfolge)

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidung 96

## Was passiert

Der Nutzer am 26.12.2026: „beim laden des projekts sind alle chat sessions in einer flachen liste und noch nicht verfügbar und im chat gesperrt. Das sieht für den user komisch und sprunghaft aus“.

**Nutzen:** Wer ein Projekt öffnet, sieht gleich die richtige Liste und hält seine Chats nicht für gesperrt.

## Was passieren sollte

Bis das Projekt offen ist, steht dort „wird geöffnet“. Danach erscheint die Liste einmal, mit Zweigen unter ihrem Ursprung und bedienbar.

## Schritte zum Nachstellen

1. Am Rechner ein Projekt schließen, in dem es Chats mit Zweigen gibt, die noch weitergehen können.
2. Am Handy über das Haus dieses Projekt unter „Nicht geöffnet“ antippen.
3. Die Chats stehen kurz ohne Einrückung da; ein sofort geöffneter Chat zeigt „Nur lesen · Projekt nicht geöffnet“. Dann springt die Liste um.

## Ursache

**Belegt** (Code gelesen, auch im laufenden Stand `1fef366408`; nicht am Gerät nachgestellt):

- **Zu früh gewechselt:** `choose` in `src/renderer/src/phone/composables/use-projects.ts` wartet, bis der Rechner das Projekt geöffnet hat, stößt dann das Neuladen der Chats nur an (`opened()`, ohne darauf zu warten) und wechselt sofort. Bis die neue Liste da ist, stehen die alten Zeilen da, und die sagen noch „geschlossen“.
- **Flach:** Für Chats eines geschlossenen Projekts lässt `ownRow` in `src/main/remote-control/directory.ts` die Herkunft (`origins`) weg. Ohne sie bildet das Handy keine Bäume, und jeder Zweig steht einzeln. Auch die Folge der Zweige (`nth`) gibt es nur für offene Projekte.
- **Gesperrt:** Dieselben Zeilen tragen `closed`; damit zeigt der Chat das Schloss statt des Eingabefelds.

**Vermutet:** Beim Start der App tritt derselbe Zustand auf, wenn die Freigabe läuft, bevor alle Projekte offen sind. Beim Dienst wartet sie auf `projectsOpened`, bei einem Start von Hand nicht.

## Abnahmekriterien

- [x] Nach dem Antippen eines geschlossenen Projekts steht „wird geöffnet“ da, bis die neue Liste gelesen ist. Zeilen aus der Zeit davor erscheinen nie als Chats des geöffneten Projekts.
  - Prüfung: standard · Komponententest mit verzögerter Liste · manual
- [x] Zweige stehen auch in einem geschlossenen Projekt unter ihrem Ursprung und in derselben Folge wie im geöffneten. Beim Öffnen ändert keine Zeile Platz oder Einrückung.
  - Prüfung: standard · Unit-Test am Rechner und Komponententest · manual
- [ ] Ein Chat, der schon offen steht, während sein Projekt aufgeht, wird ohne Zutun bedienbar; bis dahin steht dort, dass das Projekt öffnet, nicht „Nur lesen“. Angefangener Text bleibt stehen.
  - Prüfung: standard · Komponententest · manual
- [x] Ein wirklich geschlossenes Projekt bleibt nur lesbar, und der Rechner nimmt dafür nichts an.
  - Prüfung: critical · vorhandener Test in `shares.test.ts`
- [x] Scheitert das Öffnen oder das Lesen der Liste, stehen Grund und „Erneut versuchen“ da, und niemand hängt in „wird geöffnet“ fest.
  - Prüfung: standard · Komponententest
- [ ] Startet die App neu, zeigt das Handy die Chats eines Projekts, das gleich wieder aufgeht, nicht zwischendurch flach oder gesperrt.
  - Prüfung: standard · Test mit einem Start, bei dem das Fenster später kommt · manual

## Comments

- 26.12.2026, Feedback: Annahme: Der Nutzer meint das Öffnen über die Projektauswahl. Tritt es auch nach einem Neustart der App auf, deckt es das letzte Kriterium ab.
- 26.12.2026, Projektleitung: angenommen, vor 211.
- 26.12.2026, Umsetzung: Gebaut. Der Rechner nennt Herkunft und Folge der Chats auch für geschlossene Projekte; beim Öffnen ändern sich nur Sperre und Bedienbarkeit. Die Handyseite wechselt erst, wenn die neue Liste da ist, und liest dabei einen offenen Chat gleich mit; bis dahin steht in ihm „Wird am Rechner geöffnet …“ statt „Nur lesen“. Fehlt die Liste danach, steht „Chats nicht geladen.“ mit „Erneut versuchen“ an der Zeile, und die Wahl bleibt, wie sie war. Auch ein am Rechner geöffnetes Projekt, dessen alte Zeilen noch dastehen, liest die Seite vor dem Wechsel neu.
- 26.12.2026, Umsetzung: Zum Neustart der App: Beim Dienst beginnt die Freigabe weiter erst, wenn die Projekte offen sind. Beim Start von Hand öffnet die App kein Projekt von selbst; dort bleiben die Chats bis zum Öffnen gesperrt, stehen aber nicht mehr flach da.
- 26.12.2026, Umsetzung: `Entwurf grün` für `9f9bc9b4c9` ([Lauf 51996508063](https://github.com/MichaelKayos/Minimap/actions/runs/51996508063)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen: Dass angefangener Text beim Aufgehen des Projekts stehen bleibt, ist nicht eigens getestet, und der Neustart der App ist nicht nachgestellt.

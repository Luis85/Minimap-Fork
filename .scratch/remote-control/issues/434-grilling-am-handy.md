# 434: Ein Grilling lässt sich am Handy führen wie am Rechner

**What to build:** Der Nutzer beantwortet die Fragen eines Grillings am Handy, sieht Empfehlung, Überblick und Zusammenfassung und wechselt mittendrin das Gerät.

**Type:** task

**Status:** needs-triage

**Blocked by:** 431, 433

Gehört zu 430, kommt in 0.1.1.

## Abnahmekriterien

- [ ] Jede Frage eines Grillings ist am Handy zu beantworten, auch „Empfehlungen übernehmen“ und das Zurückgehen.
  - Prüfung: standard · Komponententests, E2E mit Fake-Agent · Nutzer am iPhone
- [ ] Wer am Rechner beginnt, macht am Handy bei derselben Frage mit denselben Antworten weiter, und umgekehrt.
  - Prüfung: critical · Test mit zwei Geräten
- [ ] Bei 320 px und offener Tastatur sind Frage, Antwort und „Senden“ erreichbar; Tippflächen sind mindestens 44 px groß.
  - Prüfung: standard · Messung im Browser
- [ ] Es benutzt die Teile der App, wo diese ohne Fenster auskommen.
  - Prüfung: standard · Regeltest der Handyseite

## Comments

- 29.12.2026, Umsetzung: angelegt nach den Entscheidungen des Nutzers in 430.
- 29.12.2026, Projektleitung: Freigegeben.
- 29.12.2026, Projektleitung: **Kommt in 0.1.1, nicht in #372.** Entscheidung des Nutzers in der Session der Integration, im Wortlaut: „warten“. Vorher nicht beginnen.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.

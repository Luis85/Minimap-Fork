# 92: Updatehinweis und manuellen Neustart am Handy gestalten

**What to build:** Ein ruhiger Hinweis meldet eine erfolgreich bereitgestellte Version. Die Person entscheidet selbst, wann sie die neue Version öffnet.

**Type:** task

**Blocked by:** 88, 91

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 3, 5, 7

**Anforderungen:** A3, A4, A7

Die bestehenden Komponenten `ScreenNotice` und `ScreenHeader` sowie die Texte beider Sprachen nutzen. Keine erzwungene Navigation und kein automatisches Wiederholen eines Auftrags.

## Abnahmekriterien

- [ ] Ein älterer Client zeigt den Text aus A7 genau einmal je Gerät und Zielversion. Ein aktueller Client und ein fehlgeschlagenes Update zeigen nichts.
  - Prüfung: standard · Zwei Clients, davon einer zeitweise offline, nach Wiederverbindung und Schließen überprüfen. · manual
- [ ] Der Hinweis lässt sich schließen. Bei sichtbarer Tastatur auf 360 px bleiben Entwurf, Fokus und Senden verfügbar. Die Aktualisierung lädt weder Seite noch Service Worker zwangsweise neu.
  - Prüfung: review · Mit Tastatur, Screenreader und langem Text in Deutsch und Englisch prüfen. · manual
- [ ] Nach bewusstem Neustart wird der Stand erst nach erneuter Rechteprüfung wieder angezeigt. Bei drohendem Entwurfsverlust vorher warnen. Nach Entzug keine Rückkehr zu geschützten Inhalten.
  - Prüfung: critical · Mit ungesendetem Text, laufendem Auftrag und zwischenzeitlich entzogenem Gerät testen. · manual

## Comments

Bedienentwurf im [Clickdummy](../prototype/cli-server/README.md). Die Abnahme durch den Nutzer steht aus.

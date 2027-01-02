# 439: Eine Freigabe zeigt die Schritte eines Befehls statt eines Textblocks

**What to build:** Bittet ein Agent um einen Befehl, zeigt die Freigabe, welche Werkzeuge er womit aufruft, und hebt hervor, was etwas verändert.

**Type:** task

**Blocked by:** 438

**Status:** needs-triage

Meldung: FB-153 · Verwandt: 235 (Freigaben verständlich), 364 und 367 (Freigaben reagieren), 370 (Zugangsdaten)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

„Freigaben müssen dafür auch verbessert werden.“ (29.12.2026, ganzes Zitat in 438)

**Nutzen:** Man weiß vor dem Erlauben, was passieren wird. Heute steht unter „Befehl ausführen?“ der ganze Text, oft länger als der Bildschirm.

## Befund

**Belegt** (nur gelesen, 29.12.2026): Bei Befehlen zeigt die Freigabe einen festen Satz und den vollständigen Text in einem rollenden Feld (`ask-words.ts`, `ApprovalBox.vue`, `ExactText.vue`). 235 verlangt, dass ein Befehl vor dem Erlauben ganz zu sehen ist. Das bleibt der Maßstab.

## Abnahmekriterien

- [ ] Die Freigabe zeigt die Schritte wie in 438. Der unveränderte Befehl steht im selben Kasten, mit einem Tipp aufzuklappen.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Die Schritte verschweigen nichts. Lässt sich ein Teil nicht sicher zerlegen, steht der ganze Befehl sofort offen da, mit einem Satz dazu.
  - Prüfung: critical · Test mit absichtlich irreführenden Befehlen: verschachtelt, kodiert, unsichtbare Zeichen, Umbrüche · unabhängige Prüfung
- [ ] Schritte, die löschen, überschreiben, ins Netz senden, pushen oder mehr Rechte verlangen, sind hervorgehoben und stehen auch bei langen Listen ohne Rollen sichtbar da.
  - Prüfung: critical · Unit-Test je Art, Bilder bei 390 und 320 px
- [ ] Die Hervorhebung ist ein Hinweis, keine Zusage. Nirgends steht, ein Befehl sei ungefährlich.
  - Prüfung: critical · Durchsicht der Texte
- [ ] Führt ein Schritt ein Skript oder eingebetteten Text aus, sagt es die Zeile, und der Inhalt lässt sich dort öffnen.
  - Prüfung: critical · Komponententest
- [ ] Erlaubt wird genau der Befehl, den der Agent geschickt hat. Einzelne Schritte lassen sich nicht erlauben.
  - Prüfung: critical · Vertragstest
- [ ] Nach der Antwort steht im Verlauf derselbe Eintrag wie in 438, ohne Sprung.
  - Prüfung: standard · Komponententest
- [ ] Die Knöpfe bleiben ohne Rollen erreichbar; alle Regeln aus 235, 364, 367 und 370 gelten weiter.
  - Prüfung: critical · vorhandene Tests
- [ ] App und Handy zeigen dieselben Schritte.
  - Prüfung: standard · Komponententest

## Comments

- 29.12.2026, Feedback: angelegt aus FB-153. **Zu entscheiden:** 235 verlangt, dass der Befehl nicht nur hinter einem Tipp steht. Vorschlag: Die lückenlose Liste der Schritte erfüllt das; gelingt sie nicht, steht der Befehl offen da. Bitte mit der Sicherheitsprüfung abstimmen.
- 29.12.2026, Feedback: Vorgabe der Projektleitung zur Regel aus 235, sie geht den Kriterien oben vor: Eine Liste der Schritte genügt nur, wenn der ganze Befehl im Wortlaut ohne Tipp daneben steht oder die Liste ihn Zeichen für Zeichen enthält. Lässt er sich nicht sicher zerlegen, steht der Text wie heute da.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“ auf die Empfehlung): kommt in 0.1.1,** nicht in #372 und nicht in 0.1.0.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.

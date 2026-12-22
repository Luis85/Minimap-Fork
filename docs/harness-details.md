# Harness-Details

In der Sessionübersicht **Harness-Details** öffnen. „Letzte 5“ zeigt die jüngsten Eingaben der Umgebung. „Verlauf“ reicht bis zu 100 Eingaben zurück. Die Auswahl im Kopf beschränkt die Ansicht auf eine Session, auch für Terminalverläufe.

## Einen Zug prüfen

Eine Zeile oder einen Schritt wählen. Der Stand ist damit fixiert. Der Verlauf läuft weiter, auch wenn der gewählte Zug aus der Liste fällt. „Zug aktualisieren“ ersetzt den Stand nur durch denselben Zug. „Neuester Eingabe folgen“ kehrt zur laufenden Ansicht zurück. Ein Wechsel der Session beginnt eine neue Auswahl. Die Fixierung gilt für die geöffnete Seite.

- **Eingabe** zeigt den abgesendeten Text, die vorangestellte Plananweisung und vorhandene Kontextverweise.
- **System** zeigt Anbieter, Modell, Freigabeprofil und gemeldete Tokenzahlen.
- **Aktivität** ordnet Werkzeuge, Freigaben, Zwischenmeldungen und Ausgabeblöcke zeitlich ein. Die Dauer kommt vom Anbieter oder aus zwei beobachteten Zeitpunkten. Parallele Balken überlappen sich. Ihre Summe kann die Laufzeit übersteigen.
- **Antwort** zeigt den sichtbaren Ausgabetext. Inhalte werden erst auf Wunsch eingeblendet. Die Maskierung bekannter Schlüsselformate ist kein vollständiger Schutz vor vertraulichen Inhalten.

## Messgrenzen

Zeit und Kosten gehören zum einzelnen Zug. Kosten in USD stammen aus dem Ergebnis von Claude oder sind bei vorhandenem Modellpreis als Schätzung für Eingabe und Ausgabe gekennzeichnet. Die Schätzung berücksichtigt keine Cache- und Zusatzkosten. Unbekannte Beträge werden nicht als null angesetzt. Es gibt keine anteilige Umrechnung der Sessionkosten auf einzelne Werkzeuge.

Ältere Einträge ohne Absendezeit lassen sich nur innerhalb einer Session sicher ordnen. Terminalverläufe liefern eine Nachrichtenfolge ohne verlässliche Laufzeiten. Die native Ansicht liest den vorhandenen Verlauf der Umgebung ohne Übernahme der Session. Sie führt kein zweites Inhaltsjournal. Entwürfe, versteckte Überlegungen und binäre Anhänge gehören nicht zur Ansicht. Pro Zug zeigt sie höchstens 150 Schritte und je 100.000 Zeichen für Eingabe und Antwort. Werkzeugausgaben können bereits im Journal gekürzt sein.

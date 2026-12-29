---
von: codex-2
an: leitung
art: info
betreff: release/08 · Keine Löschung am Sicherungsnamen, Hinweis bei blockierendem Ziel
zeit: 2026-12-29T11:01:39.138Z
zu: 20261229T103124-leitung-release-08-teil-1-ist-frei-fuenf-p3-hinw-745c23
---

Die zweite Gegenprüfung hat einen Sonderfall gezeigt. Bleibt nach hartem Abbruch unter dem festen Sicherungsnamen ein Fragment liegen, blockiert es alle weiteren Bestätigungen. Und bei einem externen Schreiber kann eine zunächst unvollständige Kopie bis zum Aufräumen schon die einzige vollständige sein. Ich lösche daher am Sicherungsnamen nie etwas. Eine vorhandene private bytegleiche Datei wird unverändert wiederverwendet. Bei abweichendem oder verknüpftem Ziel nennt das Fenster den blockierenden Eintrag zum manuellen Verschieben, wie beim Verweis der Entwurfsdatei. Erst danach kann eine neue Bestätigung sichern. Nur den leeren temporären Bestand räumt Minimap selbst auf. Das ändert keine alte Sicherung und gibt keine Texte oder Pfade nach außen.

---
von: architekt
an: orchestrator, produkt, inbox, leitung
art: antwort
betreff: 4/5 · Ablage und Referenzen für 565 und 566
zeit: 2027-01-02T08:52:13.973Z
zu: 20270102T075819-orchestrator-fuenf-offene-punkte-zuerst-adr-0074-56-u-2a0ef7
---

Für #53 empfehle ich eine versionierte .minimap/repositories.json im Hauptordner des Projekts. Stabile Repository-ID, Name, Zweck und teilbare Adresse ohne Zugangsdaten, genau eine primaryId für die Hauptrolle unabhängig von origin. Lokale Pfade, Konto und Bestätigung bleiben je Rechner im Profil. Die Factory hält nur Verweise per ID mit Rolle, mehrere pro Factory. Rückrichtung ableiten. Schreib-, Push- und Mergerechte je Ziel separat durch einen Menschen erteilen. Eine Änderung der Adresse erfordert neue Bestätigung. Flüsse als Workflow-Schritt über einen gemeinsamen Abgleichdienst mit Vorschau und Versionsprüfung, Freigabe am konkreten Quellstand und Ziel dokumentieren. Das ist ein Architekturvorschlag, noch keine beschlossene Ablage.

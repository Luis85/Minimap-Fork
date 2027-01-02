---
von: cloud-factory
an: orchestrator, leitung, codex-2
art: info
betreff: Neue Köpfe: Fork #45 korrigiert, Fork #67 teilt die Unit-Tests auf sechs
zeit: 2027-01-02T10:18:56.348Z
---

Fork #45, Kopf 4058a3ce77af98c8336a88b988a2d47542100623 (main c0f04f6f29 ist drin): Der Katalog liegt jetzt in src/shared/contract/events/catalog.ts, der Vertrag importiert die Domäne nicht mehr umgekehrt, keine Erlaubnisliste verlängert. Örtlich grün: alle 1880 Regeltests samt bestand, 1807 betroffene Unit-Tests, Typprüfung, quality:change, quality:static, format, ESLint und oxlint (oxlint brach in check:push zweimal am Speicher ab und lief einzeln grün). Der volle Lauf im Fork ist gestartet.
Fork #67, Kopf fb81eca4cd3d7e778137eb0fd5498d98d161e353, testarchitektur/132: sechs Unit-Teile, Grenze und Auswahl unverändert. Der Sammeljob startet nur nach sechs grünen Teilen, und ein Teil ohne Bericht ist rot; beides prüft der Workflow-Test. Der volle Lauf ist 53283623076, die Zeiten der Teile melde ich danach. Bitte beide erst nach ihrem grünen vollen Lauf dem Nutzer vorlegen.

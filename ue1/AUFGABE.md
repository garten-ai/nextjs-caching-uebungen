# Übung 1 · Cache-Verhalten vorhersagen

Dauer: 45 Minuten. Sie arbeiten im Labor (Docker Compose, siehe `README.md`). Die Anwendung dieser Übung ist der Dienst `ue1` unter http://127.0.0.1:3102 (Next.js 15.5.29, Produktionsbuild). Alle Daten sind synthetisch und kommen aus der Datenquelle, die jeden Zugriff zählt.

## Aufgabe

Unter `app/src/app/` liegen sechs Routen: `/ue1/1` bis `/ue1/6` (Route 4 ist ein JSON-Endpunkt unter `/api/ue1/4`). Lesen Sie den Quelltext jeder Route und tragen Sie in `vorhersage.csv` Ihre Vorhersage ein:

- `statisch_oder_dynamisch`: wird die Seite beim Build vorgerendert (`statisch`) oder bei jedem Request gerendert (`dynamisch`)?
- `zugriffe_je_request`: wie viele Zugriffe auf die Datenquelle macht ein Request, nachdem die Seite einmal ausgeliefert wurde (`0` oder `1`)?

Prüfen Sie danach Ihre Vorhersage mit

    docker compose run --rm tools /checks/ue1.sh

Das Skript misst jede Route im laufenden Labor, vergleicht mit Ihrer Datei und besteht nur, wenn alle zwölf Vorhersagen stimmen. Die Spalten `beobachtet` und `ursache` füllen Sie nach dem ersten Lauf aus: Was haben Sie gesehen, und welche der vier Cache-Ebenen (Request Memoization, Data Cache, Full Route Cache, Router Cache) oder welche Segment-Konfiguration erklärt es? Die Prüfung besteht nur mit ausgefüllter `ursache` je Route.

Die Seiten können Sie auch im Browser öffnen; sie zeigen unter anderem `renderedAt` (Zeitpunkt des Renderns), mehrere außerdem `upstreamSeq` (Nummer des Zugriffs auf die Datenquelle, den die Seite angezeigt hat). Der JSON-Endpunkt von Route 4 liefert `upstreamSeq` und kein `renderedAt`.

## Abgabe

`vorhersage.csv` mit allen fünf Spalten je Route.

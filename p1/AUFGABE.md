# Praxisprojekt · High-Traffic-Setup umbauen

Dauer: 60 Minuten (10 Minuten Lesen und Baseline, 30 Minuten Umbau, 10 Minuten Prüfen, 10 Minuten Besprechung im Plenum). Labor (Docker Compose, siehe `README.md`). Die Anwendung ist der Dienst `p1` (Next.js 15.5.29, Produktionsbuild) unter http://127.0.0.1:3104; zusätzlich laufen zwei Instanzen `p1a` und `p1b` derselben Anwendung hinter einem Load Balancer unter http://127.0.0.1:3106 (Kopfzeile `x-lb-upstream` nennt bei einer erfolgreichen Antwort Adresse und Port der Instanz, die geantwortet hat: zwei verschiedene Adressen sind die zwei Instanzen; bei einem Fehler kann die Kopfzeile leer oder mehrere Adressen enthalten; `docker compose exec p1a hostname -i` nennt die Adresse von `p1a` ohne Port). Die Datenquelle unter http://127.0.0.1:4000 zählt jeden Zugriff (`/stats`) und antwortet standardmäßig mit 200 ms Latenz je Aufruf (`/config`).

## Ausgangslage

Der Kurs-Shop mit hohem Verkehr: `/katalog` (Produktkatalog mit Verkaufschart), `/produkt/[id]` (Produktseite mit Bestand und Bewertungen), `/angebote` (Tagesangebote mit Aktualisierungsendpunkt `POST /api/angebote/aktualisieren`). Alle Daten stammen aus der Datenquelle. Den letzten Deploy hat jemand zusammengesetzt, der nicht mehr im Team ist; die Seiten „funktionieren“, aber unter Last kommen sie an ihre Grenzen.

## Aufgabe

1. **Baseline und Engpässe finden.** Messen Sie zuerst mit den Werkzeugen des Labors, bevor Sie etwas ändern: Zugriffe der Datenquelle (`/stats`), Zeit bis zum ersten Byte und Chunks (`/checks/lib/ttfb.mjs`, `/checks/lib/chunks.mjs`), Client-JavaScript je Seite (`/checks/lib/jsbytes.mjs`), Last (`/checks/lib/load.mjs` oder `autocannon`), Build-Ausgabe (`out/build-p1.txt`). Notieren Sie mindestens vier Engpässe beim Rendering, beim Caching und bei der Datenabfolge. Jeder Engpass braucht einen Beleg: eine Zahl, eine Ausgabe oder eine Codestelle.
2. **Umbauen.** Ändern Sie Rendering und Caching so, dass die Messung an derselben Stelle besser wird. Begründen Sie jede Änderung mit einer Quelle aus dem Kurs (Folie oder Doku-Seite).
3. **Bewerten.** Benennen Sie, was dieses Setup von einer Plattform verlangt (gemeinsamer Cache mehrerer Instanzen, Streaming, eindeutige Deployment-Kennung) und was Sie im eigenen Betrieb selbst bauen müssten.

Halten Sie Ihr Ergebnis in `p1/entscheidung.md` fest, je Engpass eine Zeile: Beleg (Messung, Ausgabe oder Codestelle), Maßnahme, Messung danach, Quelle.

## Werkzeuge

Start und Neubau (im Ordner der `compose.yml`):

    docker compose up -d p1 p1a p1b lbp1     (erster Start baut, etwa eine Minute)
    docker compose restart p1                (nach einer Änderung, etwa 30 Sekunden; die Instanzen p1a und p1b folgen dem Neustart; Build-Log in out/build-p1.txt)
    docker compose up -d --force-recreate p1 p1a p1b   (erzeugt die Container neu; ein vollständiger Neuaufbau mit frischen Paketen ist docker compose down -v und danach docker compose up -d --build)

Messen und Last (im Container `tools`, die Instanzen direkt über `http://p1a:3000` und `http://p1b:3000`):

    docker compose run --rm tools node /checks/lib/ttfb.mjs http://p1:3000/produkt/1 3
    docker compose run --rm tools node /checks/lib/chunks.mjs http://p1:3000/produkt/1
    docker compose run --rm tools node /checks/lib/jsbytes.mjs http://p1:3000/katalog
    docker compose run --rm tools node /checks/lib/load.mjs http://lbp1/angebote 10 10
    docker compose run --rm tools autocannon -d 10 -c 10 http://p1:3000/katalog

Datenquelle ändern und zählen (Port 4000, nur localhost):

    curl http://127.0.0.1:4000/stats
    curl -X POST http://127.0.0.1:4000/prices/5 -H 'content-type: application/json' -d '{"priceCents":1990}'
    curl -X POST http://127.0.0.1:4000/stock/1 -H 'content-type: application/json' -d '{"delta":-1}'
    curl -X POST http://127.0.0.1:4000/products/1 -H 'content-type: application/json' -d '{"name":"Rucksack Nord Sonderedition"}'

## Prüfen

Das Skript setzt die Latenz der Datenquelle für die Messung auf 200 ms, ändert den Preis von Produkt 5 und stellt beides danach wieder her; die Zugriffszähler setzt die Messung selbst zurück. Starten Sie Prüfläufe nacheinander, nicht gleichzeitig.

    docker compose run --rm tools checks/p1.sh

Die Prüfung misst vier Stellen gegen Grenzwerte und besteht nur, wenn alle vier eingehalten sind. Welche Engpässe dahinterstecken und wie Sie sie beheben, bleibt Ihre Aufgabe; Ihr Text in `entscheidung.md` wird nicht geprüft.

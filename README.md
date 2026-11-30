# Next.js Caching & Skalierung · Übungen

Dieses Repository enthält die Übungen `ue1/`, `ue2/` und `p1/` zu Caching und Skalierung mit Next.js 15.5.29 im Produktionsbuild. Jeder Ordner enthält die Aufgabe in `AUFGABE.md` und den Ausgangsstand der Anwendung unter `app/`. Dazu kommt die Laborumgebung als Docker-Compose-Projekt im Wurzelordner: eine Datenquelle, ein Load Balancer für das Praxisprojekt und ein Container mit den Prüfskripten. Alle Daten sind synthetisch.

## Voraussetzungen

- Docker mit Compose v2 (`docker compose`) und Git zum Klonen; `curl` auf dem Host nur für die Beispielaufrufe der Datenquelle in den Aufgaben.
- Freie Ports auf 127.0.0.1: 3102, 3103, 3104, 3106 und 4000.
- Plattenplatz: etwa 3,5 GB für Images, Pakete, Builds und Container.
- Zeit: der erste Start lädt die Images (etwa 850 MB) und die npm-Pakete und baut die Anwendungen; planen Sie dafür einige Minuten ein.

## Start

Im Wurzelordner dieses Repository:

    docker compose up -d --build
    docker compose ps

Für die Übungen 1 und 2 genügt `docker compose up -d --build api ue1 ue2`. Die Dienste des Praxisprojekts starten Sie bei Bedarf mit `docker compose up -d --build p1 p1a p1b lbp1`.

Sobald `api`, `ue1`, `ue2`, `p1`, `p1a` und `p1b` in `docker compose ps` als `healthy` stehen (`lbp1` hat keine Gesundheitsprüfung und steht als `running`), laufen:

| Dienst | URL (nur localhost) | Zweck |
|---|---|---|
| `api` | http://127.0.0.1:4000 | Datenquelle (Bun), zählt jeden Zugriff: `/stats`, `/config`, `POST /stats/reset` |
| `ue1` | http://127.0.0.1:3102 | Anwendung von Übung 1 |
| `ue2` | http://127.0.0.1:3103 | Anwendung von Übung 2 |
| `lbp1` | http://127.0.0.1:3106 | Load Balancer (nginx) vor den beiden Instanzen `p1a` und `p1b` derselben Anwendung; die Kopfzeile `x-lb-upstream` nennt bei einer erfolgreichen Antwort Adresse und Port (`:3000`) der Instanz, die geantwortet hat: zwei verschiedene Adressen sind die zwei Instanzen, und `docker compose exec p1a hostname -i` nennt die Adresse einer Instanz ohne Port. Bei einem Fehler kann die Kopfzeile leer oder können mehrere Adressen darin stehen; die Zählung der Instanzen gilt für erfolgreiche Antworten |
| `p1` | http://127.0.0.1:3104 | Anwendung des Praxisprojekts als einzelner Dienst |
| `tools` | – | Container mit curl, jq, autocannon, den Prüfskripten unter `checks/` und den Messhelfern unter `checks/lib/`; kein Port, er läuft nur über `docker compose run` |

Quellcode ändern und übernehmen: `docker compose restart p1` baut die Praxisanwendung neu und startet sie; die Instanzen `p1a` und `p1b` folgen dem Neustart von selbst, auch gelöschte Dateien verschwinden so. Ein Neustart von `p1a` oder `p1b` allein übernimmt nur den vorhandenen Build. Für die anderen Anwendungen gilt `docker compose restart <Dienst>` entsprechend; geänderte Paketabhängigkeiten brauchen den vollständigen Neuaufbau. Container neu erzeugen: `docker compose up -d --force-recreate <Dienst>` (beim Praxisprojekt `p1 p1a p1b`). Einen vollständigen Neuaufbau mit frischen Paketen gibt es nur mit `docker compose down -v` und danach `docker compose up -d --build`; `node_modules` und `.next` liegen in benannten Volumes, nie im Repository.

## Übungen

Die Prüfskripte ändern die Datenquelle während des Laufs und stellen Name, Preis und im Praxisprojekt die Latenz danach wieder her; die Zugriffszähler setzt die Messung selbst zurück. Starten Sie Prüfläufe nacheinander, nicht gleichzeitig.

### Übung 1 · Cache-Verhalten vorhersagen (`ue1/`)

Dauer: 45 Minuten. Sie arbeiten im Labor (Docker Compose, siehe Abschnitt „Start“). Die Anwendung dieser Übung ist der Dienst `ue1` unter http://127.0.0.1:3102 (Next.js 15.5.29, Produktionsbuild). Alle Daten sind synthetisch und kommen aus der Datenquelle, die jeden Zugriff zählt.

Prüfen: `docker compose run --rm tools /checks/ue1.sh`

### Übung 2 · Revalidierungsstrategie für drei Datenarten (`ue2/`)

Dauer: 30 Minuten. Labor (Docker Compose, siehe Abschnitt „Start“). Die Anwendung dieser Übung ist der Dienst `ue2` unter http://127.0.0.1:3103 (Next.js 15.5.29, Produktionsbuild). Die Datenquelle (http://127.0.0.1:4000) zählt jeden Zugriff unter `/stats` und lässt sich ändern: `POST /products/:id` mit `{"name": "..."}`, `POST /prices/:id` mit `{"priceCents": ...}`, `POST /stock/:id` mit `{"delta": ...}`.

Prüfen: `docker compose run --rm tools /checks/ue2.sh`

### Praxisprojekt · High-Traffic-Setup umbauen (`p1/`)

Dauer: 60 Minuten (10 Minuten Lesen und Baseline, 30 Minuten Umbau, 10 Minuten Prüfen, 10 Minuten Besprechung im Plenum). Labor (Docker Compose, siehe Abschnitt „Start“). Die Anwendung ist der Dienst `p1` (Next.js 15.5.29, Produktionsbuild) unter http://127.0.0.1:3104; zusätzlich laufen zwei Instanzen `p1a` und `p1b` derselben Anwendung hinter einem Load Balancer unter http://127.0.0.1:3106 (Kopfzeile `x-lb-upstream` nennt bei einer erfolgreichen Antwort Adresse und Port der Instanz, die geantwortet hat: zwei verschiedene Adressen sind die zwei Instanzen; bei einem Fehler kann die Kopfzeile leer oder mehrere Adressen enthalten; `docker compose exec p1a hostname -i` nennt die Adresse von `p1a` ohne Port). Die Datenquelle unter http://127.0.0.1:4000 zählt jeden Zugriff (`/stats`) und antwortet standardmäßig mit 200 ms Latenz je Aufruf (`/config`).

Prüfen: `docker compose run --rm tools checks/p1.sh` (Aufgabe, Messwerkzeuge und Hinweise stehen in `p1/AUFGABE.md`)

## Stopp

    docker compose down -v

Entfernt die Container, das Netz und die benannten Volumes mit den installierten Paketen und Builds. Die gebauten Images bleiben und stehen unter dem Projektnamen `nextjs-uebungen`.

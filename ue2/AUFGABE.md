# Übung 2 · Revalidierungsstrategie für drei Datenarten

Dauer: 30 Minuten. Labor (Docker Compose, siehe `README.md`). Die Anwendung dieser Übung ist der Dienst `ue2` unter http://127.0.0.1:3103 (Next.js 15.5.29, Produktionsbuild). Die Datenquelle (http://127.0.0.1:4000) zählt jeden Zugriff unter `/stats` und lässt sich ändern: `POST /products/:id` mit `{"name": "..."}`, `POST /prices/:id` mit `{"priceCents": ...}`, `POST /stock/:id` mit `{"delta": ...}`.

## Ausgangslage

Drei Routen holen ihre Daten mit `cache: 'no-store'`: `/katalog` (Produktkatalog), `/preise` (Preise), `/profil` (Nutzerprofil nach dem Cookie `user`). Jeder Request geht an die Datenquelle. Das ist korrekt, aber unter Last zu teuer.

## Anforderungen

| Datenart | darf höchstens alt sein | eine Änderung muss sichtbar sein innerhalb von | sonst |
|---|---|---|---|
| Produktkatalog | 30 Sekunden | 30 Sekunden | kein Datenzugriff je Request, wenn nichts geändert wurde |
| Preise | 5 Sekunden | 5 Sekunden | kein Datenzugriff je Request, wenn nichts geändert wurde |
| Nutzerprofil | – | sofort | niemals Daten eines anderen Nutzers anzeigen (Cookie `user`, Header `x-user` an die Datenquelle) |

## Aufgabe

1. Entwurf in `strategie.md`: für jede Datenart die Strategie im Modell „bis Next.js 15" (Mechanismus und Werte) und im Modell „ab Next.js 16" mit Cache Components (`use cache`, `cacheLife`, `cacheTag`, `revalidateTag`), je mit einem Satz Begründung.
2. Umsetzung im Modell „bis 15" in `app/src/app/` (die Routen des Dienstes `ue2`). Danach den Dienst neu bauen: `docker compose restart ue2` (etwa 15 Sekunden).
3. Prüfen:

       docker compose run --rm tools /checks/ue2.sh

   Die Prüfung ändert Katalog und Preise in der Datenquelle, misst die Zeit bis zur Sichtbarkeit und die Zahl der Zugriffe, und prüft die Trennung der Profile. Sie besteht nur, wenn alle drei Datenarten die Anforderungen erfüllen.

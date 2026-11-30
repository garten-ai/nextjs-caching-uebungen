#!/bin/bash
# Check of the project exercise: four bottlenecks against the running service (default http://p1:3000)
# and the two instances p1a and p1b behind the load balancer. Run in the tools container:
#   checks/p1.sh [base-url]          default http://p1:3000
# The instances p1a and p1b follow every restart of p1 and run its build.
# The price of product 5 and the latency of the data source go back to their starting values at every end, also after an
# abort; the access counters are reset by the measurement itself and are not restored. Runs of this check go one after
# another, not in parallel: two runs on the same data stock would save each other's test values.
set -o pipefail
BASE=${1:-http://p1:3000}
API=http://api:4000
A=http://p1a:3000
B=http://p1b:3000
fail=0
ms() { date +%s%3N; }
for u in "$BASE" "$A" "$B"; do
  t0=$(date +%s)
  until curl -sf --max-time 3 "$u/api/health" >/dev/null || [ $(( $(date +%s) - t0 )) -ge 120 ]; do sleep 2; done
  if ! curl -sf --max-time 3 "$u/api/health" >/dev/null; then
    echo "FEHLER: $u/api/health nach 120 s nicht erreichbar (Build fehlgeschlagen oder Dienst nicht gestartet, Log unter out/build-*.txt)"
    exit 1
  fi
done

fact() { curl -s --max-time 10 "$1" | grep -oE "data-fact=\"$2\">[^<]*" | sed 's/.*>//'; }
post() { curl -sf --max-time 10 -X POST "$API$1" -H 'content-type: application/json' -d "$2" >/dev/null; }
price_now() { curl -sf --max-time 10 "$API/prices" | jq '.items[] | select(.id==5) | .priceCents'; }
latency_now() { curl -sf --max-time 10 "$API/config" | jq '.latencyMs'; }
next_free() { # BASE VALUE...: the first number from BASE upwards that is none of the values
  local p=$1 a; shift
  while :; do
    for a in "$@"; do [ "$p" = "$a" ] && { p=$((p + 1)); continue 2; }; done
    echo "$p"; return 0
  done
}
fresh_price() { # VALUE...: a price of this run that differs from every value given
  next_free $(( $(date +%s%3N) % 8000 + 1000 )) "$@"
}

# The starting values are read and checked for type and content before anything changes: the price must be a whole
# number, the latency too, and both instances must show the price; otherwise nothing is changed.
original_price=$(curl -sf --max-time 10 "$API/prices" | jq -e '.items[] | select(.id==5) | .priceCents | select(type == "number" and . == floor)')
original_latency=$(curl -sf --max-time 10 "$API/config" | jq -e '.latencyMs | select(type == "number" and . == floor)')
a=$(fact "$A/angebote" "preis 5"); b=$(fact "$B/angebote" "preis 5")
if [ -z "$original_price" ] || [ -z "$original_latency" ]; then
  echo "Ausgangswerte nicht lesbar oder ungueltig (Preis 5: ${original_price:-fehlt}, Latenz: ${original_latency:-fehlt}): PRUEFUNG ABBRUCH, nichts geaendert."
  exit 1
fi
if [ -z "$a" ] || [ -z "$b" ]; then
  echo "Sichtbarer Preis 5 auf den Instanzen nicht lesbar (p1a: ${a:-fehlt}, p1b: ${b:-fehlt}): PRUEFUNG ABBRUCH, nichts geaendert."
  exit 1
fi
# restore writes the starting values back; what the data source shows afterwards counts, not the HTTP status. Every value
# gets up to three attempts, and the traps stay active, so an abort during the reset ends in a second call that goes on
# with what is missing.
restore() {
  local attempt
  for attempt in 1 2 3; do
    [ "$(price_now)" = "$original_price" ] || post /prices/5 "$(jq -nc --argjson priceCents "$original_price" '{priceCents: $priceCents}')"
    if [ "$latency_set" = yes ]; then [ "$(latency_now)" = "$original_latency" ] || post /config "$(jq -nc --argjson latencyMs "$original_latency" '{latencyMs: $latencyMs}')"; fi
    if [ "$(price_now)" = "$original_price" ] && { [ "$latency_set" = no ] || [ "$(latency_now)" = "$original_latency" ]; }; then return 0; fi
    sleep 1
  done
  echo "Zuruecksetzen fehlgeschlagen, Preis 5 = $(price_now), Latenz = $(latency_now) statt $original_price und $original_latency: FEHLT"
  fail=1
}
latency_set=no
trap 'restore' EXIT
trap 'restore; exit 130' INT TERM

if [ "$original_latency" = 200 ]; then
  echo "Latenz der Datenquelle: 200 ms"
else
  latency_set=yes
  echo "Latenz der Datenquelle: $original_latency ms, fuer die Messung auf 200 ms gesetzt"
  post /config '{"latencyMs": 200}' || { echo "Latenz der Datenquelle nicht einstellbar: FEHLT"; fail=1; }
fi

echo "== 1. Katalog: Cache-Kopfzeile des zweiten Requests =="
curl -s -o /dev/null "$BASE/katalog"; sleep 1
c=$(curl -s -D - -o /dev/null "$BASE/katalog" | tr -d '\r' | grep -i '^x-nextjs-cache' | awk '{print $2}')
if [ "$c" = HIT ]; then echo "x-nextjs-cache beim zweiten Request: $c: ok"; else echo "x-nextjs-cache beim zweiten Request: ${c:-fehlt} (Erwartung HIT): FEHLT"; fail=1; fi

echo "== 2. Produktseite /produkt/1: erstes Byte und Gesamtzeit (Median von drei Laeufen, Latenz der Datenquelle 200 ms) =="
line=$(node /checks/lib/median.mjs "$BASE/produkt/1" 3)
echo "$line"
read -r _ ttfb _ total _ <<<"$line"
if [ "$ttfb" -le 150 ]; then echo "erstes Byte $ttfb ms (Grenze 150 ms): ok"; else echo "erstes Byte $ttfb ms (Grenze 150 ms): FEHLT"; fail=1; fi
if [ "$total" -le 400 ]; then echo "Gesamtzeit $total ms (Grenze 400 ms): ok"; else echo "Gesamtzeit $total ms (Grenze 400 ms): FEHLT"; fi
[ "$total" -le 400 ] || fail=1

echo "== 3. Katalog: Client-JavaScript der Seite (HTML und alle Script-Chunks, roh) =="
kb=$(node /checks/lib/jsbytes.mjs "$BASE/katalog" | grep -oE 'total raw [0-9]+ kB' | grep -oE '[0-9]+')
echo "total raw ${kb} kB"
if [ "${kb:-99999}" -le 700 ]; then echo "Client-JavaScript ${kb} kB (Grenze 700 kB): ok"; else echo "Client-JavaScript ${kb} kB (Grenze 700 kB): FEHLT"; fail=1; fi

echo "== 4. Angebote: Preisänderung in der Datenquelle erscheint auf beiden Instanzen (ohne Aufruf des Aktualisierungsendpunkts) =="
# The target price is new in every run and differs from the current price and from what both instances show, so no cache holds it.
a=$(fact "$A/angebote" "preis 5"); b=$(fact "$B/angebote" "preis 5")
goal=$(fresh_price "$original_price" "$a" "$b")
post /prices/5 "$(jq -nc --argjson priceCents "$goal" '{priceCents: $priceCents}')" || { echo "Aenderung des Preises abgelehnt: FEHLT"; fail=1; }
t0=$(ms); ok=0
while [ $(( $(ms) - t0 )) -lt 15000 ]; do
  a=$(fact "$A/angebote" "preis 5"); b=$(fact "$B/angebote" "preis 5")
  if [ "$a" = "$goal" ] && [ "$b" = "$goal" ]; then ok=1; break; fi
  sleep 1
done
if [ "$ok" = 1 ]; then echo "beide Instanzen zeigen $goal nach $(( $(ms) - t0 )) ms (Grenze 15000 ms): ok"; else echo "p1a=$a, p1b=$b nach 15 s (Erwartung $goal auf beiden): FEHLT"; fail=1; fi
restore
trap - EXIT INT TERM
if [ "$fail" = 0 ]; then echo "PRUEFUNG BESTANDEN."; else echo "PRUEFUNG NICHT BESTANDEN."; fi
exit $fail

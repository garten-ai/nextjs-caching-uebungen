#!/bin/bash
# Check of exercise 2: the requirements on catalog, prices and profile against a running service.
# Run in the tools container: checks/ue2.sh [base-url]   (default http://ue2:3000)
# The name of product 2 and the price of product 5 go back to their starting values at every end, also after an abort;
# the access counters of the data source are reset by the measurement itself and are not restored. Runs of this
# check go one after another, not in parallel: two runs on the same data stock would save each other's test values.
set -o pipefail
BASE=${1:-http://ue2:3000}
API=http://api:4000
fail=0
ms() { date +%s%3N; }
until curl -sf --max-time 5 "$BASE/api/health" >/dev/null; do sleep 2; done

fact() { curl -s --max-time 10 "$1" ${2:+-H "Cookie: user=$2"} | grep -oE "data-fact=\"$3\">[^<]*" | sed 's/.*>//'; }
calls_two() { # one warm-up request, one second, then two requests; prints the number of data source calls
  curl -s -o /dev/null "$1" ${2:+-H "Cookie: user=$2"}
  sleep 1
  curl -s -X POST "$API/stats/reset" >/dev/null
  curl -s -o /dev/null "$1" ${2:+-H "Cookie: user=$2"}
  curl -s -o /dev/null "$1" ${2:+-H "Cookie: user=$2"}
  curl -s "$API/stats" | jq .total
}
within() { # URL KEY EXPECTED MAXSECONDS [cookie]: time until the fact value equals the expectation
  local url="$1" key="$2" want="$3" max="$4" cookie="$5" t0 t
  t0=$(ms)
  while :; do
    local have; have=$(fact "$url" "$cookie" "$key")
    if [ "$have" = "$want" ]; then t=$(( $(ms) - t0 )); echo "$t"; return 0; fi
    if [ $(( ($(ms) - t0) / 1000 )) -ge "$max" ]; then echo "-1"; return 1; fi
    sleep 1
  done
}
post() { curl -sf --max-time 10 -X POST "$API$1" -H 'content-type: application/json' -d "$2" >/dev/null; }
name_now() { curl -sf --max-time 10 "$API/products/2" | jq '.item.name'; }
price_now() { curl -sf --max-time 10 "$API/prices" | jq '.items[] | select(.id==5) | .priceCents'; }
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

# The starting values are read as JSON values (quotes, backslashes and trailing newlines come back byte for byte) and
# checked for type and content before anything changes: the price must be a whole number, the name a non-empty string.
original_name=$(curl -sf --max-time 10 "$API/products/2" | jq -e '.item.name | select(type == "string" and length > 0)')
original_price=$(curl -sf --max-time 10 "$API/prices" | jq -e '.items[] | select(.id==5) | .priceCents | select(type == "number" and . == floor)')
if [ -z "$original_name" ] || [ -z "$original_price" ]; then
  echo "Ausgangswerte nicht lesbar oder ungueltig (Produkt 2: ${original_name:-fehlt}, Preis 5: ${original_price:-fehlt}): PRUEFUNG ABBRUCH, nichts geaendert."
  exit 1
fi
shown_price=$(fact "$BASE/preise" "" "preis 5")
if [ -z "$shown_price" ]; then
  echo "Sichtbarer Preis 5 auf $BASE/preise nicht lesbar: PRUEFUNG ABBRUCH, nichts geaendert."
  exit 1
fi
# restore writes the starting values back; what the data source shows afterwards counts, not the HTTP status. Every value
# gets up to three attempts, and the traps stay active, so an abort during the reset ends in a second call that goes on
# with what is missing.
restore() {
  local attempt
  for attempt in 1 2 3; do
    [ "$(name_now)" = "$original_name" ] || post /products/2 "$(jq -n --argjson name "$original_name" '{name: $name}')"
    [ "$(price_now)" = "$original_price" ] || post /prices/5 "$(jq -nc --argjson priceCents "$original_price" '{priceCents: $priceCents}')"
    if [ "$(name_now)" = "$original_name" ] && [ "$(price_now)" = "$original_price" ]; then return 0; fi
    sleep 1
  done
  echo "Zuruecksetzen fehlgeschlagen, Produkt 2 = $(name_now), Preis 5 = $(price_now) statt $original_name und $original_price: FEHLT"
  fail=1
}
trap 'restore' EXIT
trap 'restore; exit 130' INT TERM

# Every run changes product 2 to a name of its own and product 5 to a price that differs from the current price and from the
# value the application shows, so that a stale cache never holds the target.
goal_name="Sonderedition $(date +%s%3N)"
goal_price=$(fresh_price "$original_price" "$shown_price")

echo "== Katalog =="
post /products/2 "$(jq -n --arg name "$goal_name" '{name: $name}')" || { echo "Aenderung des Namens abgelehnt: FEHLT"; fail=1; }
t=$(within "$BASE/katalog" "name 2" "$goal_name" 30)
if [ "$t" -ge 0 ] && [ "$t" -le 30000 ]; then echo "Aenderung sichtbar nach $t ms (Ziel $goal_name, Grenze 30000 ms): ok"; else echo "Aenderung innerhalb von 30 s sichtbar (Ziel $goal_name): FEHLT"; fail=1; fi
c=$(calls_two "$BASE/katalog")
if [ "$c" = 0 ]; then echo "Datenzugriffe bei zwei Requests ohne Aenderung: $c: ok"; else echo "Datenzugriffe bei zwei Requests ohne Aenderung: $c (Grenze 0): FEHLT"; fail=1; fi

echo "== Preise (Datenquelle $original_price, sichtbar $shown_price) =="
post /prices/5 "$(jq -nc --argjson priceCents "$goal_price" '{priceCents: $priceCents}')" || { echo "Aenderung des Preises abgelehnt: FEHLT"; fail=1; }
t=$(within "$BASE/preise" "preis 5" "$goal_price" 5)
if [ "$t" -ge 0 ] && [ "$t" -le 5000 ]; then echo "Aenderung sichtbar nach $t ms (Ziel $goal_price, Grenze 5000 ms): ok"; else echo "Aenderung innerhalb von 5 s sichtbar (Ziel $goal_price): FEHLT"; fail=1; fi
c=$(calls_two "$BASE/preise")
if [ "$c" = 0 ]; then echo "Datenzugriffe bei zwei Requests ohne Aenderung: $c: ok"; else echo "Datenzugriffe bei zwei Requests ohne Aenderung: $c (Grenze 0): FEHLT"; fail=1; fi

echo "== Profil =="
n1=$(fact "$BASE/profil" u1 name); n2=$(fact "$BASE/profil" u2 name)
if [ "$n1" = "Aylin Beispiel" ] && [ "$n2" = "Benedikt Muster" ]; then echo "u1=$n1, u2=$n2: ok"; else echo "Trennung der Profile: u1=$n1, u2=$n2: FEHLT"; fail=1; fi
restore
trap - EXIT INT TERM
if [ "$fail" = 0 ]; then echo "PRUEFUNG BESTANDEN."; else echo "PRUEFUNG NICHT BESTANDEN."; fi
exit $fail

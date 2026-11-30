#!/bin/bash
# Check of exercise 1: the predictions in the CSV against the running service ue1.
# Run in the tools container: checks/ue1.sh [path/to/vorhersage.csv]
CSV=${1:-/teilnehmer/ue1/vorhersage.csv}
UE1=http://ue1:3000
API=http://api:4000
fail=0

if [ ! -f "$CSV" ]; then
  echo "FEHLER: $CSV nicht gefunden"
  exit 1
fi
until curl -sf "$UE1/api/health" >/dev/null; do sleep 2; done

measure() {
  local route="$1" rel="${1#/}"
  local kind="dynamisch"
  if [ -f "/build-ue1/.next/server/app/$rel.html" ]; then kind="statisch"; fi
  curl -s -o /dev/null "$UE1$route"
  curl -s -X POST "$API/stats/reset" >/dev/null
  curl -s -o /dev/null "$UE1$route"
  curl -s -o /dev/null "$UE1$route"
  local total
  total=$(curl -s "$API/stats" | jq .total)
  echo "$kind $((total / 2))"
}

printf '%-12s | %-10s %-10s | %-10s %-10s | %s\n' Route Vorhersage Zugriffe Messung Zugriffe Ergebnis
for route in /ue1/1 /ue1/2 /ue1/3 /api/ue1/4 /ue1/5 /ue1/6; do
  line=$(awk -F';' -v r="$route" '$1==r {print; exit}' "$CSV")
  if [ -z "$line" ]; then
    printf '%-12s | Zeile fehlt\n' "$route"
    fail=1
    continue
  fi
  IFS=';' read -r _ pkind pcalls observed cause <<<"$line"
  read -r mkind mcalls <<<"$(measure "$route")"
  verdict=ok
  if [ -z "$pkind" ] || [ -z "$pcalls" ]; then
    verdict="VORHERSAGE FEHLT"
  elif [ "$pkind" != "$mkind" ] || [ "$pcalls" != "$mcalls" ]; then
    verdict="FALSCH"
  fi
  if [ -z "$(printf '%s' "$cause" | tr -d ' ')" ]; then
    if [ "$verdict" = ok ]; then verdict="URSACHE FEHLT"; else verdict="$verdict, URSACHE FEHLT"; fi
  fi
  case "$verdict" in ok) ;; *) fail=1 ;; esac
  printf '%-12s | %-10s %-10s | %-10s %-10s | %s\n' "$route" "${pkind:--}" "${pcalls:--}" "$mkind" "$mcalls" "$verdict"
done
if [ "$fail" = 0 ]; then
  echo "PRUEFUNG BESTANDEN: alle Vorhersagen stimmen, jede Route hat eine Ursache."
else
  echo "PRUEFUNG NICHT BESTANDEN."
fi
exit $fail

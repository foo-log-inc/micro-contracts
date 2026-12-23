#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
root=http://127.0.0.1:19088
oha=../../loadtool/bin/oha
tick=$(getconf CLK_TCK)
declare -A paths=([1]=/ping [3]=/users/42 [4]='/query?n=10&sort=desc' [5]=/body [6]=/hooks)
data='{"name":"bench","age":42,"note":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}'
cleanup() {
  if [[ -n ${pid:-} ]]; then kill "$pid" 2>/dev/null || :; wait "$pid" 2>/dev/null || :; fi
}
trap cleanup EXIT
measure() {
  local s=$1 mode=$2 rep=$3 file="run-$1-$2-$3.json"
  local -a args=()
  if [[ $s == 5 ]]; then args=(-m POST -H "Content-Type: application/json" -d "$data"); fi
  coproc SERVER { exec taskset -c 7 target/release/f10 http "$mode"; }
  pid=$SERVER_PID
  read -r -t 3 ready <&"${SERVER[0]}"
  [[ $ready == ready && $(curl -fsS "$root/ping") == ok ]]
  taskset -c 3-6 "$oha" -z 1s -c 64 --no-tui -w --output-format json "${args[@]}" "$root${paths[$s]}" >/dev/null
  printf x >&"${SERVER[1]}"
  read -r b0 a0 <&"${SERVER[0]}"
  t0=$EPOCHREALTIME
  read -ra pre < "/proc/$pid/stat"
  taskset -c 3-6 "$oha" -z 2s -c 64 --no-tui -w --output-format json "${args[@]}" "$root${paths[$s]}" > "$file"
  read -ra post < "/proc/$pid/stat"
  t1=$EPOCHREALTIME
  printf x >&"${SERVER[1]}"
  read -r b1 a1 <&"${SERVER[0]}"
  cleanup
  pid=
  local cpu=$((post[13]+post[14]-pre[13]-pre[14]))
  echo "$s,$mode,$rep,$tick,$cpu,$((b1-b0)),$((a1-a0)),$t0,$t1" >> raw.csv
  jq -er --arg s "$s" --arg mode "$mode" --argjson rep "$rep" --argjson sec "$cpu" --argjson hz "$tick" --argjson b "$((b1-b0))" --argjson a "$((a1-a0))" '
  .statusCodeDistribution["200"] as $n |
  if $n > 0 and (.statusCodeDistribution|length)==1 and (.errorDistribution|length)==0 then
  [$s,$mode,$rep,.summary.requestsPerSec,($sec*1000000000/$hz/$n),(.latencyPercentiles.p50*1000000),(.latencyPercentiles.p99*1000000),($b/$n),($a/$n),"NA",($sec*100/$hz/.summary.total)] | @csv
  else error("HTTP errors") end' "$file"
}
for rep in {1..10}; do
  for s in 1 3 4 5 6; do
    if (( (rep+s)%2 )); then order="H A"; else order="A H"; fi
    for mode in $order; do measure "$s" "$mode" "$rep"; done
  done
done

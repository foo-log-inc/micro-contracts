set -eu
export GOMAXPROCS=1 TOKIO_WORKER_THREADS=4
p=''
stop(){ if [ -n "$p" ];then kill -KILL "$p" 2>/dev/null || true; wait "$p" 2>/dev/null || true;p='';fi;}
trap stop EXIT
data='{"name":"bench","age":42,"note":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}'
while read -r i j rep;do
 root=simple/http/next-$lang
 mkdir -p "$root"
 case $i in 1|8) path=/ping;;3) path=/users/42;;4) path="/query?n=10&sort=desc";;5) path=/body;;6) path=/hooks;;esac
 export LARGE=0
 n=10
 if [ "$i" = 8 ];then export LARGE=1;n=1000;fi
 export ROUTE_COUNT=$n PORT=19088
 if [ "$j" = A ] && [ "$lang" != old ];then jrun=2;else jrun=$j;fi
 case "$lang-$j" in
 ts-D|ts-H)set -- node --trace-gc --import tsx next/dist/simple/ts/server.ts "$j";;
 old-A)set -- node --trace-gc --import tsx old/app.ts server 1;;
 old-H)set -- node --trace-gc --import tsx old/app.ts server 0;;
 old-D|old-R)set -- env OLD_ROOT="../next/dist/old-$j/" node --trace-gc --import tsx old/app.ts server 1;;
 ts-*|old-*)set -- node --trace-gc --import tsx simple/ts/main.ts server "$jrun";;
 go-D|go-H)set -- env GODEBUG=gctrace=1 "next/dist/simple/go/f$n" "$j";;
 go-*)set -- env GODEBUG=gctrace=1 simple/go/app127 "$jrun";;
 rust-D|rust-H)set -- "target/release/new$n" http "$j";;
 rust-*)set -- "target/release/f$n" "$jrun";;
 *)exit 2;;
 esac
 out=$root/$i-$j-$rep
 if [ -f "$root/ticks" ] && grep -q "^$i $j $rep " "$root/ticks";then continue;fi
 taskset -c 7 "$@" </dev/null >"$root/app.log" 2>&1 & p=$!
 for k in $(seq 1 250);do if curl -fsS http://127.0.0.1:19088/ping >/dev/null 2>&1;then break;fi;sleep .02;done
 kill -0 "$p" || exit 1
 if [ "${CHECK:-0}" = 1 ];then
   base=http://127.0.0.1:19088
   for q in /ping /users/42 '/query?n=10&sort=desc' /hooks;do
     test "$(curl -fsS "$base$q")" = ok || { echo "failure $lang $n $j $q";exit 1; }
   done
   test "$(curl -fsS -H 'Content-Type: application/json' -d "$data" "$base/body")" = ok || { echo "body failure $lang $n $j";exit 1; }
   if [ "$j" = D ] || [ "$j" = H ] || [ "$j" = A ];then
     test "$(curl -sS -o /dev/null -w '%{http_code}' "$base/users/abc")" = 400 || { echo "invalid failure $lang $n $j";exit 1; }
   fi
   echo "ok $lang $n $j"
   stop
   continue
 fi
 out=$root/$i-$j-$rep
 runload(){
 d=$1; shift
 if [ "$i" = 5 ];then set -- -m POST -H "Content-Type: application/json" -d "$data";fi
 taskset -c 3-6 loadtool/bin/oha -z "$d" -c 64 --no-tui -w --output-format json "$@" "http://127.0.0.1:19088$path"
 }
 date -u +%FT%T >>"$root/cpu.log"; ps -eo pid,psr,comm | grep -E "(cargo|rustc|go$|node|tsc|cc1|vitest|test|make|oha|npm)" >>"$root/cpu.log" || true
 runload 1s >/dev/null
 readcpu(){ awk '{print $14+$15}' /proc/$p/stat; }
 gc0=$(wc -l <"$root/app.log")
 start=$(readcpu)
 runload 2s >"$out.json"
 ticks=$(($(readcpu)-start))
 gc1=$(wc -l <"$root/app.log")
 sed -n "$((gc0+1)),${gc1}p" "$root/app.log" >"$out.gc"
 echo "$i $j $rep $gc0 $gc1" >>"$root/gc-count"
 echo "$i $j $rep $ticks" | tee -a "$root/ticks"
 stop
done <"$plan"

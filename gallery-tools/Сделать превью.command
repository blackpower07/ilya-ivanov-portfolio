#!/bin/bash
# Двойной щелчок → выбрать папку с оригиналами → рядом появится «<папка> — превью» со знаками.
cd "$(dirname "$0")"
DIR="$(osascript -e 'POSIX path of (choose folder with prompt "Папка с оригиналами для клиента")' 2>/dev/null)"
[ -z "$DIR" ] && exit 0
./make-proofs.sh "$DIR"
open "${DIR%/} — превью"
echo; read -n 1 -s -r -p "Готово. Нажми любую клавишу, чтобы закрыть."

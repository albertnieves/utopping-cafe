#!/bin/bash
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0])>=24?0:1)' 2>/dev/null; then
 echo "Instala Node.js 24 o superior desde nodejs.org o usa dist/Utopping.html para la demo sin servidor."
 exit 1
fi
ip=$(ipconfig getifaddr en0 || ipconfig getifaddr en1)
export PORT=3286 HOST=0.0.0.0
echo "Demo de prueba. Utiliza solo una red privada de confianza."
echo "Mac: http://127.0.0.1:$PORT"
if [ -n "$ip" ]; then echo "Móvil en la misma red: http://$ip:$PORT"; fi
echo "Para terminar pulsa Control+C"
node system/server.cjs

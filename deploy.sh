#!/bin/sh
# Envia o site para a VM. O destino fica no .deploy.env (fora do git):
#   HOST=usuario@ip
#   KEY=/caminho/da/chave
set -e
cd "$(dirname "$0")"
. ./.deploy.env
tar czf /tmp/charretecord-site.tgz index.html style.css app.js assets
scp -q -i "$KEY" /tmp/charretecord-site.tgz "$HOST:/tmp/charretecord-site.tgz"
ssh -i "$KEY" "$HOST" 'sudo tar xzf /tmp/charretecord-site.tgz -C /var/www/charretecord --no-same-owner && sudo chmod -R a+rX /var/www/charretecord && rm /tmp/charretecord-site.tgz'
rm /tmp/charretecord-site.tgz
echo "Publicado em https://charretecord.foundrytrouxas.com.br"

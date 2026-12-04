#!/bin/sh
# Envia o site para a VM. O destino fica no .deploy.env (fora do git):
#   HOST=usuario@ip
#   KEY=/caminho/da/chave
set -e
cd "$(dirname "$0")"
. ./.deploy.env
# o CDN guarda o app.js e o style.css por mais tempo que o max-age: o hash do conteúdo no link
# faz cada versão nova ser buscada de novo
tmp=$(mktemp -d)
cp -r index.html style.css app.js assets "$tmp/"
v=$(cat app.js style.css | sha1sum | cut -c1-10)
sed -i "s|href=\"style.css\"|href=\"style.css?v=$v\"|; s|src=\"app.js\"|src=\"app.js?v=$v\"|" "$tmp/index.html"
tar czf /tmp/charretecord-site.tgz -C "$tmp" index.html style.css app.js assets
rm -r "$tmp"
scp -q -i "$KEY" /tmp/charretecord-site.tgz "$HOST:/tmp/charretecord-site.tgz"
ssh -i "$KEY" "$HOST" 'sudo tar xzf /tmp/charretecord-site.tgz -C /var/www/charretecord --no-same-owner && sudo chmod -R a+rX /var/www/charretecord && rm /tmp/charretecord-site.tgz'
rm /tmp/charretecord-site.tgz
echo "Publicado em https://charretecord.foundrytrouxas.com.br (v=$v)"

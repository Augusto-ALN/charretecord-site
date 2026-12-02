# Site do Charretecord

https://charretecord.foundrytrouxas.com.br

Site estático (HTML, CSS e JS, sem build) que apresenta o Charretecord e baixa a versão mais recente.

## Publicar

```sh
./deploy.sh
```

Envia `index.html`, `style.css`, `app.js` e `assets/` para `/var/www/charretecord` na VM. O destino e a chave SSH ficam num `.deploy.env` local, fora do git:

```sh
HOST=usuario@ip-da-vm
KEY=/caminho/da/chave
```

## Como funciona na VM

- **Caddy** (`/etc/caddy/Caddyfile`): bloco `http://charretecord.foundrytrouxas.com.br` servindo `/var/www/charretecord`. O HTTPS fica com a CDN, que fala com a VM por HTTP. Quem entra por `http://` é redirecionado para `https://` pelo cabeçalho `X-Forwarded-Proto`.
- **Versão mais recente**: `/usr/local/bin/charretecord-latest` roda a cada 10 minutos (`/etc/cron.d/charretecord-latest`) e salva a release mais recente do GitHub em `latest.json`. O `app.js` lê esse arquivo para apontar os botões de download para o `.exe` e o `.zip` atuais. Se ele faltar, usa a API do GitHub direto.

## Testar localmente

```sh
python -m http.server 8765
```

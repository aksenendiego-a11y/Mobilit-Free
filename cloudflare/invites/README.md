# Free Mobility — validação online de convites

Worker separado (`free-mobility-invites`, Cloudflare Workers + D1). Não altera
o Worker existente em `../worker.js` (failover do opengym.ch).

**Estado: código pronto, NÃO publicado.** Sem a URL real configurada no app
(`VITE_INVITE_API_URL`), o Free Mobility continua funcionando exatamente como
na 1.5.8: convites locais, só neste aparelho. Nada aqui finge estar online.

## Como funciona

- Admin entra com usuário/senha no servidor (senha guardada como PBKDF2 com
  salt; sessão é um token aleatório de 12 h, guardado no D1 só como hash).
- Admin gera códigos `FM-XXXX-XXXX`; o código em texto aparece **uma vez**.
  No D1 fica só `SHA-256(CODE_PEPPER + código)` — sem o segredo `CODE_PEPPER`,
  nem um vazamento do banco permite testar códigos. Sem esse segredo, o
  Worker responde 503 (falha fechada).
- Convidado digita o código no app → `POST /validate` → recebe um token do
  aparelho (30 dias, limitado pela validade do convite; padrão máx. 3
  aparelhos por convite, ajustável ao gerar).
- A cada abertura com internet, o app revalida o token
  (`POST /validate/token`). Revogar apaga os tokens: na próxima abertura
  online o aparelho é bloqueado.
- **Carência offline: 7 dias** desde a última validação online bem-sucedida
  (configurável em `GRACE_DAYS` no `wrangler.jsonc`; o app usa o valor que a
  API devolve). Sem internet dentro da carência, o app abre normalmente.
  Depois da carência, pede o código de novo (precisa de internet uma vez).
- Tentativas de código/login são limitadas (20 e 10 por 15 min por IP+código/
  usuário, guardados como hash — sem IP nem código em texto no banco).

## Passo único do Diego para publicar (uma vez)

Pré-requisito: conta Cloudflare gratuita. Nenhuma senha passa por chat nem
fica no repositório; os segredos são digitados direto no terminal/dashboard.

```bash
cd cloudflare/invites
npx wrangler login                                  # abre o navegador, autoriza
npx wrangler d1 create free-mobility-invites        # copie o database_id impresso
# cole o database_id em wrangler.jsonc (REPLACE_WITH_D1_DATABASE_ID)
npx wrangler d1 migrations apply free-mobility-invites --remote -c wrangler.jsonc

# Segredos: invente valores longos e aleatórios e guarde num cofre de senhas.
# CODE_PEPPER nunca pode mudar depois que houver códigos gerados (invalidaria todos).
npx wrangler secret put CODE_PEPPER -c wrangler.jsonc
npx wrangler secret put ADMIN_SETUP_TOKEN -c wrangler.jsonc

npx wrangler deploy -c wrangler.jsonc
# URL final: https://free-mobility-invites.<sua-conta>.workers.dev
curl https://free-mobility-invites.<sua-conta>.workers.dev/health
```

Criar o administrador (uma vez; depois disso `/admin/setup` responde 409 para
sempre, mesmo com o token). Rode num terminal seu, substituindo os valores —
não cole a senha em chat:

```bash
curl -X POST https://free-mobility-invites.<sua-conta>.workers.dev/admin/setup \
  -H 'content-type: application/json' \
  -H 'x-setup-token: <ADMIN_SETUP_TOKEN que você definiu>' \
  -d '{"username":"diego","password":"<senha forte, mín. 10 caracteres>"}'
```

Depois, ligue o app à URL e gere a release nova (build de sempre, só com a
variável a mais):

```bash
cd frontend
VITE_INVITE_API_URL=https://free-mobility-invites.<sua-conta>.workers.dev npm run build:mobile
```

Com a variável presente, a tela de acesso valida online, o botão
“Sou o administrador” vira o login de administrador do servidor e o painel
gera/revoga/reativa códigos no D1. Sem a variável, tudo continua local
(1.5.8). “Solicitar acesso” (WhatsApp/e-mail) não muda nos dois modos.

> Atenção: códigos gerados no modo local (1.5.8) **não** existem no servidor.
> Ao ligar o online, gere códigos novos pelo painel e envie de novo.

## Testes

```bash
node --test cloudflare/invites/worker.test.mjs   # SQL real via node:sqlite, sem rede
```

## Endpoints

| Método | Rota | Quem |
|---|---|---|
| GET | `/health` | público |
| POST | `/admin/setup` | header `x-setup-token`, só sem admin |
| POST | `/admin/login` | `{username,password}` → token 12 h |
| POST | `/admin/logout` | admin |
| GET/POST | `/admin/invites` | admin (POST devolve o código uma vez) |
| POST | `/admin/invites/:id/revoke` · `/reactivate` (`{days}` estende) | admin |
| DELETE | `/admin/invites/:id` | admin |
| POST | `/validate` | `{code,deviceId}` → token do aparelho |
| POST | `/validate/token` | `{token,deviceId}` → revalidação |

Custo esperado: plano gratuito do Workers (100 mil requisições/dia) e do D1
cobrem folgado o uso de convites.

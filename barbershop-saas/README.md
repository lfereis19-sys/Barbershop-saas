# ✂ BarberPro SaaS

Sistema completo de agendamento para multi-barbearias com painel admin master.

---

## 🏗 Arquitetura

```
barbershop-saas/
├── backend/                 # Node.js + Express + PostgreSQL
│   ├── src/
│   │   ├── config/          # database.js, app.js
│   │   ├── controllers/     # auth, barbershop, barber, appointment, service, admin
│   │   ├── middleware/       # auth (JWT), errorHandler, upload
│   │   ├── migrations/       # Schema do banco (auto-executadas)
│   │   ├── models/           # (referência de tipos)
│   │   ├── routes/           # Todas as rotas da API
│   │   ├── seeds/            # Dados iniciais (admin + demo)
│   │   ├── services/         # email, notification, scheduler
│   │   ├── utils/            # logger (winston), response helpers
│   │   └── server.js         # Entry point
│   ├── .env.example
│   ├── .env.dev              # ← copie para .env no dev
│   └── Dockerfile
├── frontend/                # React + Vite + TailwindCSS
│   ├── src/
│   │   ├── components/       # AdminLayout, OwnerLayout, BarberLayout, ClientLayout, shared
│   │   ├── contexts/         # authStore (Zustand)
│   │   ├── pages/            # admin/, barber/, client/ + Landing, Login, Register…
│   │   └── services/         # api.js (axios + interceptors)
│   └── Dockerfile
├── docker/
│   └── nginx.conf
├── docker-compose.yml        # Produção (postgres + backend + frontend + nginx)
├── docker-compose.dev.yml    # Dev local (apenas postgres)
└── README.md
```

---

## 🚀 GUIA COMPLETO – DO ZERO AO AR

### PRÉ-REQUISITOS

| Ferramenta | Versão mínima | Download |
|---|---|---|
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | (incluso no Node) |
| Git | qualquer | https://git-scm.com |
| VSCode | qualquer | https://code.visualstudio.com |
| Docker Desktop | qualquer | https://docker.com/desktop *(opcional, só para DB local fácil)* |
| PostgreSQL | 14+ | https://www.postgresql.org/download *(se não usar Docker)* |

---

## 📦 PASSO 1 – Abrir o projeto no VSCode

```bash
# 1. Clone o repositório (ou abra a pasta que você baixou)
git clone https://github.com/seu-usuario/barbershop-saas.git
cd barbershop-saas

# 2. Abrir no VSCode
code .
```

**No VSCode:**
- Aceite instalar as extensões recomendadas quando aparecer o popup
- Abra o terminal integrado: `Ctrl + `` ` (backtick) ou `View > Terminal`

---

## 🐘 PASSO 2 – Subir o banco de dados PostgreSQL

### Opção A – Com Docker (recomendado, mais simples)

```bash
# No terminal do VSCode, na raiz do projeto:
docker-compose -f docker-compose.dev.yml up -d

# Verificar se está rodando:
docker ps
# Deve aparecer: barberpro_db_dev  →  postgres:16-alpine
```

> Credenciais criadas automaticamente:
> - **Host:** localhost:5432
> - **Banco:** barbershop_saas
> - **Usuário:** barberpro
> - **Senha:** barberpro123

### Opção B – PostgreSQL instalado localmente

```bash
# Abra o psql ou pgAdmin e execute:
CREATE USER barberpro WITH PASSWORD 'barberpro123';
CREATE DATABASE barbershop_saas OWNER barberpro;
GRANT ALL PRIVILEGES ON DATABASE barbershop_saas TO barberpro;
```

> Depois ajuste os valores no `.env` conforme suas credenciais locais.

---

## ⚙️ PASSO 3 – Configurar as variáveis de ambiente

```bash
# Copiar o arquivo de ambiente de desenvolvimento
cp backend/.env.dev backend/.env
```

**Abra `backend/.env` no VSCode** e verifique:

```env
# Se usou Docker (Opção A), estes valores já estão corretos:
DB_HOST=localhost
DB_PORT=5432
DB_NAME=barbershop_saas
DB_USER=barberpro
DB_PASSWORD=barberpro123

# Se usou PostgreSQL local (Opção B), ajuste conforme sua instalação
```

> 💡 Para e-mail e Stripe, deixe em branco durante o desenvolvimento.
> O sistema apenas loga as operações sem enviar e-mails.

---

## 📦 PASSO 4 – Instalar dependências

```bash
# No terminal do VSCode, na RAIZ do projeto:

# Instalar dependências do backend
cd backend
npm install

# Instalar dependências do frontend
cd ../frontend
npm install

# Voltar para a raiz
cd ..
```

---

## 🗄️ PASSO 5 – Criar tabelas e dados iniciais

```bash
# No terminal, dentro da pasta backend/:
cd backend

# Executar migrations (cria todas as tabelas)
npm run migrate

# Executar seeds (cria admin + barbearia demo)
npm run seed
```

**Saída esperada:**
```
✅ Database connected successfully
✅ Running migration: 001_create_extensions
✅ Running migration: 002_create_users
... (todas as migrations)
✅ All migrations completed successfully!
✅ Admin master created: admin@barberpro.com / Admin@123456
✅ Demo owner created: owner@barbearia.demo / Demo@12345
✅ Seed completed successfully!
```

> ⚠️ Se aparecer erro de conexão, verifique se o banco está rodando (`docker ps`) e se o `.env` está correto.

---

## ▶️ PASSO 6 – Rodar em desenvolvimento

Abra **2 terminais** no VSCode (clique no `+` no painel de terminais):

**Terminal 1 – Backend:**
```bash
cd backend
npm run dev
```
Saída esperada: `BarberPro API on port 4000 [development]`

**Terminal 2 – Frontend:**
```bash
cd frontend
npm run dev
```
Saída esperada: `Local: http://localhost:3000/`

### ✅ Abra o navegador em: http://localhost:3000

**Contas de acesso disponíveis:**

| Papel | E-mail | Senha |
|---|---|---|
| Admin Master | admin@barberpro.com | Admin@123456 |
| Dono da barbearia | owner@barbearia.demo | Demo@12345 |
| Barbeiro | barber@barbearia.demo | Barber@12345 |

**Barbearia demo pública:** http://localhost:3000/barbearia/barbearia-classica-demo

---

## 🐛 DEPURAÇÃO NO VSCODE

Para debugar o backend com breakpoints:

1. Pressione `F5` ou `Run > Start Debugging`
2. Selecione **"Backend (Debug)"**
3. Coloque breakpoints clicando na margem esquerda dos arquivos `.js`

---

## 🏭 DEPLOY EM PRODUÇÃO

---

### 🚂 OPÇÃO 1 – Railway (Mais fácil, ~R$ 25/mês)

**1. Acesse https://railway.app e faça login com GitHub**

**2. Crie um projeto:**
- Clique em `+ New Project`
- Selecione `Deploy from GitHub repo`
- Selecione seu repositório

**3. Adicione o banco de dados:**
- No projeto, clique em `+ New`
- Selecione `Database > PostgreSQL`
- Railway cria automaticamente as variáveis `PGHOST`, `PGDATABASE`, etc.

**4. Configure o serviço Backend:**
- Clique no serviço do repositório
- Em `Settings > Build Command`: `cd backend && npm install`
- Em `Settings > Start Command`: `cd backend && node src/server.js`
- Em `Variables`, adicione:

```
NODE_ENV=production
PORT=4000
DB_HOST=${{Postgres.PGHOST}}
DB_PORT=${{Postgres.PGPORT}}
DB_NAME=${{Postgres.PGDATABASE}}
DB_USER=${{Postgres.PGUSER}}
DB_PASSWORD=${{Postgres.PGPASSWORD}}
DB_SSL=true
JWT_SECRET=gere-uma-chave-aleatoria-forte-aqui
JWT_REFRESH_SECRET=outra-chave-aleatoria-forte-aqui
FRONTEND_URL=https://seu-projeto.up.railway.app
ADMIN_EMAIL=seu@email.com
ADMIN_PASSWORD=SuaSenhaForte@123
```

**5. Configure o serviço Frontend:**
- Adicione um `+ New Service > GitHub Repo` (mesmo repo)
- `Build Command`: `cd frontend && npm install && npm run build`
- `Start Command`: `cd frontend && npx serve dist -p 3000`
- `Variables`:
```
VITE_API_URL=https://backend.up.railway.app/api
```

**6. Execute as migrations:**
- No serviço Backend, vá em `Settings > Deploy > Pre-deploy Command`:
```
cd backend && node src/migrations/run.js && node src/seeds/run.js
```

---

### 🎨 OPÇÃO 2 – Render (Gratuito com limitações)

**Backend:**
1. Acesse https://render.com > `New > Web Service`
2. Conecte seu repositório GitHub
3. Configure:
   - **Build Command:** `cd backend && npm install`
   - **Start Command:** `cd backend && node src/server.js`
   - **Environment:** Node

4. Adicione as variáveis de ambiente (igual à Railway acima)

5. Em `New > PostgreSQL`, crie o banco e copie a `Internal Database URL`
6. Adicione `DATABASE_URL` nas env vars do backend

**Frontend:**
1. `New > Static Site`
2. **Build Command:** `cd frontend && npm install && npm run build`
3. **Publish Directory:** `frontend/dist`
4. **Redirect/Rewrite:** `/* → /index.html` (200 – para SPA)

---

### 🖥️ OPÇÃO 3 – VPS (DigitalOcean, Hetzner, Contabo)

**1. Acesse seu servidor via SSH:**
```bash
ssh root@IP_DO_SERVIDOR
```

**2. Instale Docker:**
```bash
curl -fsSL https://get.docker.com | sh
apt install docker-compose-plugin -y
```

**3. Clone o projeto:**
```bash
git clone https://github.com/seu-usuario/barbershop-saas.git /opt/barberpro
cd /opt/barberpro
```

**4. Crie o arquivo `.env` de produção na raiz:**
```bash
nano .env
```

Conteúdo do `.env`:
```env
DB_USER=barberpro
DB_PASSWORD=SUA_SENHA_FORTE_AQUI
DB_NAME=barbershop_saas
JWT_SECRET=chave-aleatoria-min-32-caracteres-aqui
JWT_REFRESH_SECRET=outra-chave-aleatoria-32-chars
FRONTEND_URL=https://seudominio.com
ADMIN_EMAIL=admin@seudominio.com
ADMIN_PASSWORD=SenhaAdmin@123
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu@gmail.com
SMTP_PASS=app-password-do-gmail
```

**5. Suba todos os containers:**
```bash
docker compose up -d --build
```

**6. Execute migrations e seeds (primeira vez apenas):**
```bash
docker compose exec backend node src/migrations/run.js
docker compose exec backend node src/seeds/run.js
```

**7. Configure SSL com Certbot (Let's Encrypt):**
```bash
apt install certbot -y
certbot certonly --standalone -d seudominio.com -d www.seudominio.com

# Copie os certificados para docker/ssl/
mkdir -p /opt/barberpro/docker/ssl
cp /etc/letsencrypt/live/seudominio.com/fullchain.pem /opt/barberpro/docker/ssl/
cp /etc/letsencrypt/live/seudominio.com/privkey.pem /opt/barberpro/docker/ssl/

# Descomente as linhas SSL no docker/nginx.conf
# Reinicie o nginx
docker compose restart nginx
```

**8. Renovação automática de SSL:**
```bash
crontab -e
# Adicione:
0 3 * * 0 certbot renew --quiet && cp /etc/letsencrypt/live/seudominio.com/*.pem /opt/barberpro/docker/ssl/ && docker compose -f /opt/barberpro/docker-compose.yml restart nginx
```

---

## 🔄 ATUALIZAÇÕES EM PRODUÇÃO (VPS)

```bash
cd /opt/barberpro

# Puxar mudanças
git pull origin main

# Rebuild e restart
docker compose up -d --build

# Se tiver novas migrations:
docker compose exec backend node src/migrations/run.js
```

---

## 🔐 CHECKLIST DE SEGURANÇA PARA PRODUÇÃO

- [ ] `JWT_SECRET` e `JWT_REFRESH_SECRET` com pelo menos 32 caracteres aleatórios
- [ ] `ADMIN_PASSWORD` forte (maiúscula + número + especial)
- [ ] `DB_PASSWORD` forte e diferente do dev
- [ ] SSL/HTTPS ativo
- [ ] Firewall: apenas portas 80 e 443 expostas (no Docker, não expor 5432 e 4000)
- [ ] Backups automáticos do PostgreSQL configurados
- [ ] `.env` fora do git (`.gitignore` já protege)

---

## 📊 ROTAS DA API

| Método | Rota | Descrição | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Cadastro | Público |
| POST | `/api/auth/login` | Login | Público |
| GET | `/api/auth/me` | Dados do usuário logado | JWT |
| GET | `/api/barbershops` | Listar barbearias | Público |
| GET | `/api/barbershops/slug/:slug` | Barbearia por slug | Público |
| GET | `/api/barbershops/my` | Minhas barbearias | Owner |
| GET | `/api/barbershops/:id/dashboard` | Dashboard da barbearia | Owner |
| GET | `/api/appointments/slots` | Horários disponíveis | Público |
| POST | `/api/appointments` | Criar agendamento | Client |
| GET | `/api/appointments/my` | Meus agendamentos | Client |
| GET | `/api/appointments/barber` | Agenda do barbeiro | Barber |
| GET | `/api/admin/dashboard` | Painel admin | Admin Master |
| GET | `/api/admin/barbershops` | Todas as barbearias | Admin Master |
| PATCH | `/api/admin/barbershops/:id/approve` | Aprovar barbearia | Admin Master |

**Health check:** GET `/health`

---

## 🆘 SOLUÇÃO DE PROBLEMAS COMUNS

**Erro: `ECONNREFUSED 127.0.0.1:5432`**
```bash
# O banco não está rodando. Suba o Docker:
docker-compose -f docker-compose.dev.yml up -d
```

**Erro: `password authentication failed`**
```bash
# Verifique o backend/.env – usuário/senha/banco devem coincidir com o Docker
```

**Erro: `Cannot find module`**
```bash
# Reinstale as dependências:
cd backend && npm install
cd ../frontend && npm install
```

**Frontend mostra tela em branco**
```bash
# Verifique se o backend está rodando na porta 4000
# Abra http://localhost:4000/health – deve retornar JSON
```

**Porta 3000 ou 4000 em uso**
```bash
# macOS/Linux:
lsof -i :4000 | grep LISTEN
kill -9 <PID>

# Windows (PowerShell):
netstat -ano | findstr :4000
taskkill /PID <PID> /F
```

---

## 📧 CONFIGURAR GMAIL PARA E-MAILS

1. Acesse https://myaccount.google.com/security
2. Ative `Verificação em duas etapas`
3. Vá em `Senhas de app` > Selecione `Outro` > Digite `BarberPro`
4. Copie a senha de 16 caracteres gerada
5. No `.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu@gmail.com
SMTP_PASS=xxxx xxxx xxxx xxxx
```

---

*BarberPro SaaS — Desenvolvido com Node.js, PostgreSQL, React e TailwindCSS*

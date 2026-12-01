# SATIC-back — TypeScript + Express + PostgreSQL

Back-end do **SATIC** (*Sistema de Alocação de Turmas do Instituto de Computação — UFAL*) desenvolvido em **TypeScript + Express 5**, com persistência relacional em **PostgreSQL** (suportando tanto PostgreSQL 16+ externo/Docker quanto **PGlite** embarcado para desenvolvimento local), modelo de **aulas de 50 minutos**, **Motor de Busca em Espaço de Estados (MRV + Best-Fit)**, **Motor de Sugestões de Horário + Sala** em `Worker Threads`, **Logs Estruturados JSON** e **Histórico Transacional de Auditoria**.

---

## Estrutura do Projeto

* **`docker-compose.yml` e `ts/Dockerfile`**: Orquestração completa dos serviços `satic-postgres` (`postgres:16-alpine`) e `satic-api` (`node:22-alpine` não-root com `HEALTHCHECK` e `AUTO_MIGRATE`/`AUTO_SEED`).
* **`docs/`**
  * [`api-contratos-frontend.md`](docs/api-contratos-frontend.md): Especificação das rotas REST (consultas, CRUD, geração, confirmação em lote, sugestões, publicação, fila assíncrona e auditoria).
  * [`modelo-aulas-e-motor-de-sugestoes.md`](docs/modelo-aulas-e-motor-de-sugestoes.md): Modelo de aulas de 50 minutos (`M1–M6`, `T1–T6`, `N1–N4`, `SEG–SAB`), turnos por curso (`CC`, `EC`, `IA`) e arquitetura do motor de sugestões em 3 estágios.
  * [`registro-migracao-typescript.md`](docs/registro-migracao-typescript.md): Registro histórico da etapa 1 de migração para TypeScript + Express.
  * [`roteiro-apresentacao-satic.md`](docs/roteiro-apresentacao-satic.md): Roteiro de demonstração ao vivo com consultas SQL de verificação de persistência e auditoria no PostgreSQL.
  * [`satic_er_chen.drawio`](docs/satic_er_chen.drawio): Diagrama Entidade-Relacionamento (DER) na notação de Peter Chen.
* **`ts/`**
  * **`migrations/001..007`**:
    * `001_criar_schema_inicial.sql`: 7 tabelas principais do modelo lógico (`sala`, `professor`, `restricoes_horario`, `disciplina`, `turma`, `professor_turma`, `alocacao`).
    * `002_integridade_alocacao.sql`: `UNIQUE(id_turma)` e `CHECK` constraints de domínio.
    * `003_aulas_semanais_e_curso_ia.sql`: coluna `aulas_semanais` e curso `IA` noturno.
    * `004_auditoria_alocacao.sql`: coluna e trigger `atualizado_em`.
    * `005_campos_espacos_preferencias_publicacao.sql`: `status` (`Disponível`/`Manutenção`), `pcs`, `equipamentos`, `observacao` em `sala`; `preferencias_horario`; `semestre_publicacao`; `regime`, `carga_max` e `permitir_mudar_formato`.
    * `006_historico_auditoria.sql`: tabela `auditoria_log` e triggers PL/pgSQL com snapshots `JSONB`.
    * `007_periodo_turma.sql`: coluna `periodo VARCHAR(60)` na tabela `turma`, populada com os períodos curriculares por curso extraídos dos 3 PPCs oficiais do IC/UFAL (CC 2019, EC 2023 e IA 2026), suportando turmas conjuntas (ex.: `'2º CC / 1º EC'`, `'Eletiva CC / 3º EC'`).
  * **`src/shared/`**: Tipos (`tipos.ts`), parser SIGAA (`horario-sigaa.ts`), modelo de grade de 50 min (`grade.ts`) e validador isomórfico (`validador.ts`), também servidos ao navegador via `GET /shared/*.js`.
  * **`src/motor/`**: `StateSpaceSearch`, `sugestoes.ts`, `AlocadorService`, `RemanejamentoService`, `SugestoesService`, `motor-worker.ts` e `fila-motor.service.ts`.
  * **`src/db/`**: Conexão e transações (`connection.ts`), `migrator.ts`, `run-migrations.ts` e repositórios (`SalaRepository`, `ProfessorRepository`, `DisciplinaRepository`, `TurmaRepository`, `AlocacaoRepository`, `AuditoriaRepository`).
  * **`src/api/`**: Servidor Express 5 (`app.ts`, `server.ts`), `logger.ts` e rotas REST (`routes/`).
  * **`test/`**: Suíte completa de testes unitários, regressão de gabaritos, PGlite e integração PostgreSQL real.

---

## Como Executar

### Pré-requisitos
* **Node.js 22.14+** (execução nativa de TypeScript com `--experimental-strip-types`).
* **PostgreSQL 16+** (instalado localmente ou via Docker), ou nenhum banco externo usando o modo **PGlite**.

### Opção 1: Execução Local Imediata (PGlite — sem Docker nem PostgreSQL instalado)
```powershell
cd ts
npm install
npm run local          # PostgreSQL (PGlite) + migrations 001..007 + seed 2026.2 + grade inicial + API em http://localhost:3001
npm run local:amostra  # O mesmo, com 17 turmas reais para testes manuais (dados em ts/.pglite-amostra)
```
* Os dados ficam persistidos em `ts/.pglite/` (fora do Git) e sobrevivem a reinícios. Use `npm run local -- --resetar` para recriar do zero.
* **Amostra para testes manuais** (`src/seed/amostra.ts`): 17 turmas reais de `2026.2`, todas as 19 salas e 2 reservas externas cobrindo regras específicas (RN-02, choque docente, co-docência, IA noturna e reservas fixas). Para rodar junto ao banco completo, use outra porta (`$env:PORT=3101; npm run local:amostra`) e abra o front-end com `?api=http://localhost:3101`.
* **Uma instância por vez:** o script cria a trava `ts/.pglite.lock` (com PID) para evitar corrupção por acesso concorrente ao PGlite. Se fechar o terminal e a porta `:3001` continuar ocupada no Windows:
  ```powershell
  Stop-Process -Id (Get-NetTCPConnection -LocalPort 3001 -State Listen).OwningProcess
  ```

### Opção 2: PostgreSQL 16 Local ou via Docker Compose
Na raiz do `SATIC-back/` (para Docker completo com PostgreSQL 16 + API):
```powershell
docker compose up -d --build
```
Ou subindo apenas o PostgreSQL (Docker ou instalação local) e rodando a API no host com `ts/.env` (veja `ts/.env.example`):
```powershell
cd ts
npm install
npm run migrate     # Executa migrations 001..007 (cria o banco 'satic' automaticamente se não existir)
npm run db:seed     # Salas, docentes, oferta 2026.2 (períodos PPC por curso), 2 reservas EXTERNA_FIXA e grade inicial
npm start           # Inicia a API em http://localhost:3001 (ou 'npm run dev' com --watch)
```

---

## Verificação e Testes

```powershell
cd ts
npm run typecheck          # Checagem estrita de tipos TypeScript (tsc --noEmit)
npm test                   # Suíte completa: 174 testes (30 suítes, incluindo PostgreSQL real via PGlite)
npm run test:integration   # Testes de integração contra um PostgreSQL 16 externo ativo
```

---

## Resumo das Rotas REST

| Grupo | Endpoints Principais | Descrição |
|---|---|---|
| **Saúde & Compartilhado** | `GET /api/health`, `GET /shared/*.js` | Status da API/PostgreSQL e módulos ES compartilhados (`grade`, `validador`, `horario-sigaa`, `tipos`) |
| **Disciplinas** | `GET/POST /api/disciplinas`, `GET/PUT/DELETE /api/disciplinas/:codigo` | CRUD completo de disciplinas da matriz curricular |
| **Espaços Físicos** | `GET/POST /api/salas`, `GET/PUT/DELETE /api/salas/:id`, `PATCH /api/salas/:id/status` | Catálogo, criação/edição (capacidade, PCs, equipamentos, observação) e alternância `Disponível`/`Manutenção` |
| **Docentes** | `GET/POST /api/professores`, `GET/PUT/DELETE /api/professores/:siape`, `PUT /api/professores/:siape/disponibilidade`, `/restricoes`, `/preferencias` | CRUD docente (SIAPE, regime, carga máxima) e gestão de disponibilidade (`RN-02` e preferências) |
| **Turmas** | `GET/POST /api/turmas`, `GET/PUT/DELETE /api/turmas/:id`, `PATCH /api/turmas/:id/motor` | CRUD completo de turmas ofertadas (cursos, período por curso, vagas, horário SIGAA, docentes e `permitirMudarFormato`) |
| **Alocações & Motor** | `GET/DELETE /api/alocacoes`, `POST /api/alocacoes/gerar`, `/validar`, `/confirmar`, `/confirmar-lote`, `GET /api/alocacoes/conflitos`, `POST /api/alocacoes/sugestoes` | Consulta, geração transacional (`MRV + Best-Fit`), validação ágil, remanejamento em lote e sugestões em 3 estágios |
| **Publicação & Fila** | `GET /api/alocacoes/publicacao`, `POST /api/alocacoes/publicar`, `POST /api/alocacoes/jobs/gerar`, `POST /api/alocacoes/jobs/sugestoes`, `GET /api/alocacoes/jobs/:jobId` | Publicação oficial do semestre (`RASCUNHO` → `DEFINITIVA`) e execução assíncrona em `Worker Threads` |
| **Auditoria** | `GET /api/auditoria`, `GET /api/auditoria/:id` | Histórico transacional (`auditoria_log`) com snapshots `JSONB`, autor e `X-Request-Id` |

---

## Regras de Persistência e Robustez

* **Uma alocação por turma** (`UNIQUE (id_turma)` na migration 002) com status `RASCUNHO`, `DEFINITIVA` e `EXTERNA_FIXA`.
* **Proteção de reservas e confirmadas:** `/gerar` substitui apenas alocações `RASCUNHO` numa única transação; `EXTERNA_FIXA` e `DEFINITIVA` são preservadas no banco, enquanto turmas `DEFINITIVA` em conflito recebem alternativas pontuais na central de conflitos para decisão manual.
* **Lock transacional por semestre** (`pg_advisory_xact_lock`): impede gravações concorrentes em `/gerar` e `/confirmar`.
* **Ordenação binária** (`COLLATE "C"`) nas consultas ao banco que alimentam o motor para resultados determinísticos independentes do collation do SO.
* **Tratamento de erros e segurança HTTP:** respostas padronizadas (`400`, `404`, `409`, `503` em `src/api/app.ts`) omitindo detalhes internos quando `NODE_ENV=production`; `CORS_ORIGIN` configurável via `.env` para publicação na intranet do IC/UFAL.

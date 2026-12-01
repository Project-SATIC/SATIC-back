# Roteiro de Apresentação e Demonstração ao Vivo — Projeto SATIC

**Público-alvo:** Banca / Professora da disciplina e colegas de equipe  
**Persona Central:** **Ana Luisa** (Secretaria Acadêmica do Instituto de Computação — IC/UFAL)  
**Objetivo da Demonstração:** Comprovar, ao vivo, como o **SATIC** resolve as dores reais do pós-oferta acadêmica dos cursos de **Ciência da Computação (CC)**, **Engenharia de Computação (EC)** e **Inteligência Artificial (IA)**, demonstrando **persistência relacional real no PostgreSQL** (via **pgAdmin 4**) e trilha de auditoria automática em cada operação.

---

## 0. Checklist Pré-Apresentação (5 minutos antes de começar)

> [!IMPORTANT]
> Deixe **duas janelas abertas lado a lado** (ou em `Alt + Tab` rápido):
> 1. **Navegador** com o SATIC aberto em `http://127.0.0.1:8040`
> 2. **pgAdmin 4** conectado ao banco `satic`, com o **Query Tool** (`Alt + Shift + Q`) aberto e pronto para rodar consultas com **`F5`**.

### Comandos para subir o sistema conectado ao PostgreSQL local:
1. **Terminal 1 — Backend (`SATIC-back/ts`):**
   ```powershell
   cd "c:\Users\g4bri\Documents\Workspaces\VSCode Workspace\SATIC-back\ts"
   npm.cmd run migrate
   npm.cmd run db:seed
   npm.cmd start
   ```
2. **Terminal 2 — Frontend (`SATIC-front/tests/experiment_4`):**
   ```powershell
   cd "c:\Users\g4bri\Documents\Workspaces\VSCode Workspace\SATIC-front\tests\experiment_4"
   node tools/serve.cjs
   ```

```mermaid
flowchart LR
    A["Ato 1: Visão da Grade\n+ PPCs Multi-Curso"] --> B["Ato 2: Zerar e Gerar Grade\n(Motor < 100 ms + Persistência)"]
    B --> C["Ato 3: Cadastro de Docente\ne Nova Turma Conjunta"]
    C --> D["Ato 4: Imprevistos e Efeito Dominó\n(Manutenção Lab + Indisponibilidade)"]
    D --> E["Ato 5: Rascunho, Publicação Oficial\ne Exportação Google Agenda (.ICS)"]
```

---

## Ato 1 — A Grade Pós-Oferta, Cores por Curso e os 3 PPCs Oficiais

### 🎯 A Dor de Ana Luisa que estamos resolvendo
* **Antes do SATIC:** Ana recebia as listas das coordenações de **CC**, **EC** e **IA** e montava a grade manualmente em planilhas e no Google Agenda. Era difícil distinguir visualmente turmas exclusivas de turmas conjuntas (`CC, EC`), saber em qual período cada disciplina caía em cada curso (ex.: uma disciplina que é **Eletiva em CC**, mas **Obrigatória do 3º período em EC**) e identificar reservas fixas de outros institutos (`IF`, `FALE`) que ocupam salas do IC.

### 🖥️ Passo a Passo no Sistema (SATIC)
1. **Mostrar a Grade de Horários (`Grade`):**
   * Aponte as **linhas em aulas de 50 minutos** (`M1` a `M6`, `T1` a `T6`, `N1` a `N4`) com listras alternadas (*zebra-striping*) para facilitar a leitura horizontal e os dias de **Segunda a Sábado (`SEG` a `SAB`)**.
   * Destaque os **badges coloridos por curso**:
     * **CC** (Azul-Índigo), **EC** (Verde-Petróleo), **IA** (Roxo-Ameixa) e turmas conjuntas exibindo **`[CC] [EC]`** lado a lado.
   * Destaque a tag **`LAB`** centralizada no topo dos cards de disciplinas práticas e a tag **`EXTERNA`** (passe o mouse sobre o card `IF0001` ou `FALE0002` para exibir *"Reserva fixa de outro instituto"*).
2. **Testar a Expansão e o Painel Lateral Redimensionável:**
   * Clique em um card compacto da grade: mostre que o primeiro clique **apenas expande o card** para leitura rápida sem poluir a tela.
   * Clique no **nome da disciplina** dentro do card (ex.: `ECOM017` ou `ECOM005`) para abrir o painel lateral à direita.
   * Mostre que o painel lateral **comprime a grade sem cobrir nenhuma coluna** (*reflow*) e arraste a borda esquerda do painel para mostrar que ele é **redimensionável**.
   * Aponte no painel as linhas separadas de **Curso (`CC, EC`)** e **Período (`Eletiva CC / 3º EC`)**, refletindo fielmente os PPCs oficiais.
3. **Filtrar por Curso + Período:**
   * No topo da grade, filtre por **Curso: `EC`** e **Período: `3º Período`** (ou `10º Período`) para mostrar a visão limpa de uma turma/coorte sem choques e sem buracos ociosos. Volte os filtros para `Todos`.

### 🗄️ Prova no PostgreSQL (pgAdmin 4)
Rode no Query Tool (`F5`) para mostrar as 88 turmas e os períodos compostos por curso gravados no banco:
```sql
SELECT t.id,
       d.codigo AS cod_disciplina,
       d.nome AS disciplina,
       t.codigo_turma,
       t.cursos_ofertados,
       t.periodo,
       t.horario_sigaa
FROM turma t
JOIN disciplina d ON d.codigo = t.id_disciplina
ORDER BY d.codigo, t.codigo_turma
LIMIT 25;
```

---

## Ato 2 — Da Estaca Zero à Grade Completa em Segundos ("Zerar Grade" + Motor de Busca)

### 🎯 A Dor de Ana Luisa que estamos resolvendo
* **Antes do SATIC:** Distribuir 86 turmas do IC em 19 espaços físicos respeitando capacidade de alunos, exigência de laboratório, horários docentes e reservas externas levava **dias de trabalho manual**.

### 🖥️ Passo a Passo no Sistema (SATIC)
1. **Zerar a Grade para simular o início do semestre:**
   * Na barra de ferramentas da Grade, clique no botão **"Zerar grade"**.
   * Mostre que as **86 turmas do IC** foram para a gaveta **"Não alocadas"** (enquanto as 2 reservas `EXTERNA_FIXA` permaneceram protegidas) e a barra superior marcou **`86 alterações não salvas`**.
   * Clique em **"Confirmar tudo"** para gravar a grade zerada no banco de dados.
2. **Mostrar os filtros e ordenação na gaveta "Não alocadas":**
   * Abra a gaveta **"Não alocadas (86)"**, filtre rapidamente por **Curso (`IA` ou `CC`)** ou **Ambiente (`Laboratório`)** e ordene por **`Alunos`**, mostrando como Ana encontra qualquer turma pendente instantaneamente.
3. **Alocar todas as turmas automaticamente pelo Motor:**
   * Clique no botão **"Gerar grade"** no canto superior direito.
   * Escolha a prioridade **"Minimizar janelas"** (ou **"Preferências"**) e clique em **"Executar motor"**.
   * Em menos de 1 segundo, o motor planeja a alocação; clique em **"Colocar no rascunho"** e depois em **"Confirmar tudo"**.

### 🗄️ Prova no PostgreSQL (pgAdmin 4)
Rode este `SELECT` **quando zerar a grade** (mostrará apenas as 2 reservas `EXTERNA_FIXA`) e rode novamente **após gerar e confirmar a grade** (mostrará todas as 88 alocações persistidas no banco):
```sql
SELECT status, COUNT(*) AS total_alocacoes
FROM alocacao
GROUP BY status
ORDER BY status;
```
E para exibir as alocações recém-gravadas com sala, turma e horário:
```sql
SELECT a.id,
       d.codigo AS disciplina,
       t.codigo_turma AS turma,
       s.nome AS sala_alocada,
       a.horario_codigo,
       a.status,
       a.atualizado_em
FROM alocacao a
JOIN turma t ON t.id = a.id_turma
JOIN disciplina d ON d.codigo = t.id_disciplina
JOIN sala s ON s.id = a.id_sala
ORDER BY a.atualizado_em DESC
LIMIT 15;
```

---

## Ato 3 — Cadastro e Edição de Docentes e Turmas Multi-Curso no Pós-Oferta

### 🎯 A Dor de Ana Luisa que estamos resolvendo
* **Antes do SATIC:** Quando chegava um professor substituto/novo ou uma coordenação pedia para abrir uma turma extra (ou alterar vagas/horário SIGAA de uma turma existente), Ana não tinha interface integrada com validação: precisava anotar por fora e torcer para o horário não bater com outra disciplina do mesmo período.

### 🖥️ Passo a Passo no Sistema (SATIC)
1. **Cadastrar e Editar um Docente (`Professores`):**
   * Vá na aba **Professores**, clique nas colunas (`Docente`, `SIAPE`, `Regime`, `Carga`) para demonstrar a **ordenação estilo Windows Explorer (`▲/▼`)**.
   * Clique em **"+ Novo docente"** e cadastre:
     * **Nome completo:** `Carlos Eduardo Menezes`
     * **Matrícula SIAPE:** `9988776`
     * **Regime:** `Dedicação Exclusiva (DE)`
     * **Carga máxima semanal:** `16`
   * Clique em **"Criar docente"**.
   * Em seguida, no painel lateral do próprio docente recém-criado, clique em **"Editar docente"**, altere a carga máxima para **`18`** e clique em **"Salvar alterações"**.
2. **Cadastrar uma Nova Turma Conjunta (`Turmas`):**
   * Vá na aba **Turmas** e clique em **"+ Nova turma"**.
   * Preencha:
     * **Código da disciplina:** `COMP399`
     * **Nome da disciplina:** `Tópicos Especiais em Sistemas`
     * **Código da turma:** `01`
     * **Cursos e período curricular em cada curso:** Marque **`CC`** (selecione **`7º período`**) e marque **`EC`** (selecione **`Eletiva`**). Destaque para a banca como o sistema permite períodos independentes por curso!
     * **Docente responsável:** Selecione `Carlos Eduardo Menezes`
     * **Vagas / estudantes:** `35`
     * **Ambiente exigido:** `Laboratório`
     * **Horário SIGAA:** `35T34`
   * Clique em **"Criar turma"**.

### 🗄️ Prova no PostgreSQL (pgAdmin 4)
Comprove que tanto o docente quanto a disciplina e a turma conjunta (`7º CC / Eletiva EC`) foram gravados em tabelas relacionais normalizadas:
```sql
-- 1. Verificar o docente cadastrado e atualizado:
SELECT matricula_siape, nome, regime, carga_max
FROM professor
WHERE matricula_siape = '9988776';

-- 2. Verificar a nova turma conjunta e o vínculo com o docente:
SELECT t.id,
       t.id_disciplina,
       d.nome AS nome_disciplina,
       t.cursos_ofertados,
       t.periodo,
       t.vagas,
       t.horario_sigaa,
       p.nome AS docente_vinculado
FROM turma t
JOIN disciplina d ON d.codigo = t.id_disciplina
LEFT JOIN professor_turma pt ON pt.id_turma = t.id
LEFT JOIN professor p ON p.matricula_siape = pt.matricula_siape
WHERE t.id_disciplina = 'COMP399';
```

---

## Ato 4 — Imprevistos de Última Hora e Resolução do "Efeito Dominó"

### 🎯 A Dor de Ana Luisa que estamos resolvendo
* **Antes do SATIC:** Esta é a **maior dor de Ana Luisa**. Quando a grade já estava quase pronta e um laboratório entrava em manutenção (ex.: ar-condicionado quebrado ou reforma elétrica) ou um docente ficava indisponível em um turno, mexer em uma turma causava um **efeito dominó** que quebrava várias outras salas e horários.

### 🖥️ Passo a Passo no Sistema (SATIC)
1. **Cenário A — Interditar um Laboratório (`Espaços`):**
   * Vá na aba **Espaços**, clique no **Lab 02** (ou **Sala 01 IC**) para abrir o painel lateral.
   * Clique em **"Editar espaço"**, mude o **Status operacional** de `Disponível` para **`Manutenção`** e clique em **"Salvar alterações"**.
   * Observe que o contador da aba **Conflitos** no topo sobe imediatamente!
2. **Cenário B — Restrição e Preferência de Horário de um Docente (`Professores`):**
   * Vá na aba **Professores**, clique em um docente com turmas alocadas (ex.: **Almir Pereira Guimarães** ou **André Lage Freitas**).
   * Na matriz **Disponibilidade semanal** do painel lateral, verifique um slot onde aparece **`Ocup.`** (ex.: `SEG M1` ou `TER M3`) e clique nele para alternar até ficar vermelho (**`Indisp.`** — violando a regra **RN-02**), e marque outro horário livre como **`Pref.`** (Preferencial).
3. **Resolução Automática via Motor de Sugestões (`Conflitos`):**
   * Vá na aba **Conflitos**: mostre que o sistema lista todos os conflitos com a regra violada (`Espaço indisponível`, `RN-02 Disponibilidade`, etc.).
   * Clique no botão **"Resolver via motor"** no topo da lista de conflitos.
   * Mostre as **Alternativas sugeridas pelo motor** para cada turma em conflito:
     * O motor indica se é uma **Troca direta de sala** (mantendo o horário), uma **Sugestão de novo horário + sala** (respeitando o turno do curso, a preferência do docente e evitando choques ou **janelas ociosas** nas disciplinas obrigatórias do mesmo período!) ou um **Remanejamento em cadeia (2 movimentos)**.
   * Clique em **"Aplicar alternativa"** para colocar a solução no rascunho e clique em **"Confirmar tudo"** na barra superior.
   * Volte o espaço **Lab 02** para `Disponível` quando desejar demonstrar a restauração.

### 🗄️ Prova no PostgreSQL (pgAdmin 4)
Mostre no banco que o status da sala, a restrição/preferência do docente e o novo remanejamento da turma foram persistidos:
```sql
-- 1. Status operacional e recursos das salas no PostgreSQL:
SELECT id, nome, tipo_espaco, capacidade, status, pcs, equipamentos
FROM sala
WHERE nome ILIKE '%Lab 02%' OR status = 'Manutenção';

-- 2. Restrições (RN-02) e preferências de horário do docente no banco:
SELECT matricula_siape, horario, tipo
FROM (
    SELECT matricula_siape, horario_indisponivel AS horario, 'indisponivel' AS tipo FROM restricoes_horario
    UNION ALL
    SELECT matricula_siape, horario_preferencial AS horario, 'preferencial' AS tipo FROM preferencias_horario
) disp
ORDER BY matricula_siape, horario
LIMIT 20;
```

---

## Ato 5 — Edição Manual Guiada, Publicação Oficial, Auditoria e Google Agenda (`.ICS`)

### 🎯 A Dor de Ana Luisa que estamos resolvendo
* **Antes do SATIC:** Ana tinha medo de testar mudanças na planilha principal e perder o que já estava fechado; além disso, depois de terminar a grade, precisava cadastrar manualmente os eventos no **Google Agenda** do IC.

### 🖥️ Passo a Passo no Sistema (SATIC)
1. **Edição Manual com Seletor Inteligente de Salas (`Grade`):**
   * Na **Grade**, clique no nome de qualquer turma alocada para abrir o painel lateral e clique em **"Editar alocação"**.
   * Clique no seletor **"Sala ou laboratório"**: mostre a **lista customizada rolável** que abre sempre para baixo até o limite do botão *Cancelar*, indicando em tempo real quais salas estão **`Livre`** e quais estão **`Ocupada`** ou com **`Cap. insuf.`** naquele horário.
   * Escolha uma sala livre, clique em **"Aplicar no rascunho"** e depois em **"Confirmar tudo"**.
2. **Publicar a Grade Oficial do Semestre (`Publicar grade`):**
   * Com todos os ajustes confirmados, clique no botão **"Publicar grade"** na barra da grade.
   * Mostre que o status no topo muda para **"Grade 2026.2 publicada"** e todas as alocações passam do status `RASCUNHO` para **`DEFINITIVA`** (protegidas contra sobrescrita acidental).
3. **Exportar para o Google Agenda (`.ICS`), Planilha SIAP (`.XLSX`), Ocupação (`.CSV`) e PDFs:**
   * Clique no botão **"Exportar"** na barra de ferramentas da Grade.
   * Mostre os **5 exportadores nativos** disponíveis:
     * **`Agenda (ICS · Google Agenda)`** — baixa o arquivo `.ics` pronto para importar no Google Agenda das salas do IC;
     * **`Grade oficial (PDF)`** — abre a impressão institucional em A4 paisagem com turnos e quadro geral;
     * **`Grade por professor (PDF)`** — resumo de carga docente + fichas individuais com indisponibilidades/preferências;
     * **`Planilha SIAP (XLSX)`** — arquivo `.xlsx` com 3 abas (*Oferta SIAP*, *Ocupacao Salas*, *Carga Docente*);
     * **`Ocupação de salas (CSV)`** — planilha de ocupação semanal por espaço físico.

### 🗄️ Prova Final no PostgreSQL — A Trilha de Auditoria (`auditoria_log`)
> [!TIP]
> **Este é o fechamento de ouro para a pergunta da professora sobre persistência!**  
> Além de gravar o estado atual nas tabelas, o PostgreSQL do SATIC possui *triggers* `PL/pgSQL` que registram automaticamente uma **caixa-preta (`auditoria_log`)** em formato `JSONB` com o **"antes"** e o **"depois"** de cada alteração feita durante a apresentação.

Rode no Query Tool (`F5`):
```sql
-- 1. Comprovar que o semestre foi publicado e as alocações viraram DEFINITIVA:
SELECT * FROM semestre_publicacao;

-- 2. Exibir o histórico completo de tudo o que foi feito ao vivo na apresentação:
SELECT id,
       entidade,
       operacao,
       entidade_id,
       autor,
       criado_em,
       dados_anteriores,
       dados_novos
FROM auditoria_log
ORDER BY id DESC
LIMIT 20;
```

# Plano de implementação

Passo a passo usado para executar o [plano de design](design-plan.md): entregar os épicos **Pessoa** e **Envolvimento** do [MINI_PRD.md](../MINI_PRD.md) no front-end (`client/`), sem alterar o back-end (`server/`). Os resultados dos testes estão em [manual-tests.md](manual-tests.md).

O escopo se limita ao que as histórias do PRD pedem. Cada arquivo novo parte de um arquivo existente do projeto (indicado como "Modelo" em cada etapa), para manter o mesmo padrão.

---

## 1. Regras

- `server/` não é alterado.
- Nenhuma dependência nova e nenhuma refatoração das telas existentes.
- Os comandos rodam dentro do container (não há `node_modules` local):
  ```bash
  docker compose exec frontend pnpm lint
  ```
  ```bash
  docker compose exec frontend pnpm lint:tsc
  ```
- **Antes de cada commit:** `lint` e `lint:tsc` passam, e as checagens manuais da etapa foram feitas no navegador. Os prints de `docs/evidence/` são tirados nesse momento, não no final.

---

## 2. O que o PRD pede e onde cada item é entregue

| História do PRD | Etapa |
|-----------------|-------|
| Cadastrar pessoas | C1: modal de cadastro |
| Consultar pessoas cadastradas | C1: tabela de pessoas |
| CPF único | C1: o 409 do back-end vira uma mensagem em português |
| Vincular uma pessoa a um relato com um tipo de envolvimento | C3: formulário no painel de envolvidos |
| Ver os envolvidos de um relato | C2: painel de envolvidos |
| Ver com clareza se um relato é anônimo | C2: etiqueta no topo do painel, a partir do `is_anonymous` do back-end |

**Fora do escopo, de propósito** (nada disso é pedido pelo PRD):
- editar ou excluir pessoas;
- remover envolvimentos;
- coluna de anonimato na lista de relatos;
- página de detalhe do relato;
- indicadores no dashboard.

Sem ações de excluir na interface, o problema de soft delete do back-end (F1) não pode ser atingido pelas telas novas.

---

## 3. Achados no back-end que afetam o cliente

Levantados lendo o código do back-end e chamando a API antes de implementar. Os riscos correspondentes estão na seção 5 do plano de design.

| ID | Achado | Como foi tratado |
|----|--------|------------------|
| F1 | Soft delete junto com índices únicos (`people.cpf` e `involvements(record_id, person_id)`): reutilizar o CPF de uma pessoa excluída, ou vincular de novo um envolvimento removido, devolve **500** com a mensagem SQL crua. | A interface não tem ações de excluir. Registrado como risco R1. |
| F2 | Não existe `PUT` para envolvimentos. | Sem edição do tipo. Fora do escopo. |
| F3 | Um envolvimento cuja pessoa foi excluída (só possível pela API) volta com `person: null`. | A tabela do painel mostra "Pessoa removida" no nome. |
| F4 | As mensagens de erro do back-end estão em inglês (`CPF already registered`, `Person already involved in this record`). | Só as duas mensagens que as telas novas podem disparar são traduzidas, usando o parâmetro `makeMessage` que o `handleServiceError` já tem. |
| F5 | O back-end só confere se o CPF tem 11 dígitos. Os CPFs do seed não passam no cálculo dos dígitos verificadores. | Mesma regra do CNPJ: obrigatório, 11 dígitos, só números. |
| F6 | `GET /records` não traz `is_anonymous`. | O anonimato aparece só no painel, que já chama `GET /records/{id}/involvements`. Nenhuma requisição extra por relato. |

---

## 4. Etapas e commits

| # | Mensagem do commit |
|---|--------------------|
| C0 | `docs: add design plan` |
| C1 | `feat(client): add people registration and listing` |
| C2 | `feat(client): show record involvements and anonymity (epic 2)` |
| C3 | `feat(client): link people to records (epic 2)` |
| C4 | `docs: add manual test scenarios and evidence` |
| Correção | `fix(client): reset selected record when closing involvements drawer` |

### C0: Plano de design

**Antes de escrever:** subir o ambiente como no README (`docker compose up -d`, `composer install`, migrate e seed). No Insomnia, chamar `GET /people`, `POST /people` com um CPF repetido e `GET /records/1/involvements`, para ver as respostas reais.

**Arquivo:** `docs/design-plan.md`, com:
- o entendimento do PRD;
- as telas: a página `/people` (tabela e botão "Cadastrar") e uma ação "Envolvidos" em cada linha de `/records`, que abre um painel lateral;
- as decisões: os cortes de escopo da seção 2, o anonimato sempre vindo do back-end e a regra do CPF (F5);
- os riscos: F1, F3 e F6, confirmados na API rodando.

### C1: Épico 1, Pessoa

**Modelo:** os services de `domain/company/api/` e a tela de empresas, numa versão mais simples: sem Context, sem `useCallback` e sem `Form.useForm` (ver seção 5).

**Arquivos:**
- `domain/person/person.type.ts`: o tipo `Person`, copiado do `API.md`.
- `domain/person/api/list-people.service.ts` e `create-person.service.ts`. As respostas vêm em `{ people: [...] }` e `{ person: {...} }`.
- `domain/person/components/CreatePersonModal.tsx`: o formulário fica dentro do modal, porque não existe edição. Campos:
  - nome;
  - CPF (11 dígitos, só números);
  - e-mail;
  - data de nascimento com `<Input type="date" />`, que já devolve o `AAAA-MM-DD` que a API espera.

  Recebe `onClose` e `onCreated` como props. Passa `makeMessage` para o `handleServiceError`, para o 409 virar "Este CPF já está cadastrado." (F4).
- `pages/People.page.tsx`: guarda a lista com `useState` e carrega com `useEffect`. Colunas: nome, CPF, e-mail e data de nascimento (formatada com `dayjs`).
- `router.tsx`: rota `/people`. `MainLayout.tsx`: item "Pessoas" no menu, com o ícone `TeamOutlined`.

**Checagens manuais:**
- Cadastrar uma pessoa: ela aparece na lista.
- Cadastrar com um CPF existente: aparece o erro em português.
- Enviar com campos vazios ou CPF de 10 dígitos: o formulário bloqueia.

**Resultado:** as três checagens passaram. Prints: `c1-people-list.jpg` e `c1-duplicate-cpf.jpg`.

### C2: Épico 2, ver os envolvidos e o anonimato

**Modelo:** o fluxo de "abrir a partir da linha" do `EditRecordModal.tsx` (`setRecordId` mais uma flag de visibilidade no `Records.context.tsx`).

**Arquivos:**
- `domain/involvement/involvement.type.ts`: o tipo `InvolvementType` (os 4 valores da API), o tipo `Involvement` com `person: Person | null` (F3) e o dicionário `TYPE_LABELS` (Relatante, Testemunha, Vítima, Denunciado).
- `domain/involvement/api/list-involvements.service.ts`: devolve `{ involvements, is_anonymous }`.
- `domain/record/Records.context.tsx`: mais uma flag, `isInvolvementsDrawerVisible`, ao lado da flag do modal de edição.
- `RecordsActionsCell.tsx`: um terceiro botão ("Envolvidos", `TeamOutlined`) que guarda o id do relato e abre o painel.
- `domain/involvement/components/InvolvementsDrawer.tsx` (`Drawer` do Ant Design):
  - título: o título do relato;
  - uma etiqueta no topo, "Anônimo" (laranja) ou "Identificado" (verde), a partir do `is_anonymous`;
  - a `Table` compartilhada, com tipo (etiqueta colorida), nome, CPF e e-mail;
  - os dados são carregados por uma função `fetchInvolvements`, chamada no `useEffect`. Ela fica separada porque o C3 chama a mesma função depois de cada vínculo.
- `Records.page.tsx`: desenha o painel quando ele está aberto e existe um relato escolhido.

**Checagens manuais:**
- Relato #1 (seed): "Identificado", com Ana como Relatante e Bruno como Denunciado.
- Relato #2: "Anônimo", com Carla como Testemunha.
- Relato #3 (seed, sem envolvidos): "Anônimo" e tabela vazia. Cobre o caso "relato novo" sem precisar criar dados.

**Resultado:** as três checagens passaram. Prints: `c2-identified-record.jpg` e `c2-anonymous-record.jpg`.

### C3: Épico 2, vincular pessoas a relatos

**Modelo:** o select de empresa com busca do `RecordFields.tsx`.

**Arquivos:**
- `domain/involvement/api/create-involvement.service.ts`: `POST /records/{id}/involvements` com `{ person_id, type }`.
- `domain/involvement/components/AddInvolvementForm.tsx`: formulário em linha dentro do painel, acima da tabela:
  - select de pessoa com busca por nome ou CPF. Pessoas já vinculadas ao relato aparecem desabilitadas, o que aplica a regra 1 do PRD antes de enviar;
  - select de tipo, montado a partir do `TYPE_LABELS`;
  - ao enviar, chama o service e depois o `fetchInvolvements` do C2, para a tabela e a etiqueta serem atualizadas a partir do back-end;
  - o `makeMessage` traduz o 409 para "Esta pessoa já está vinculada a este relato." (F4). É só uma proteção, caso a desabilitação seja contornada;
  - a lista de pessoas é carregada dentro do próprio formulário, com `listPeople()` do C1. Não precisa de um Context de pessoas.
- `InvolvementsDrawer.tsx`: calcula os ids das pessoas já vinculadas e mostra o formulário dentro de `<Show when={!isLoading}>`. Assim, depois de cada vínculo, o formulário é recriado vazio, sem precisar de `Form.useForm`.

**Checagens manuais:**
- Abrir um relato anônimo e vincular uma pessoa como Relatante: a etiqueta muda para "Identificado".
- Vincular uma pessoa como Testemunha em outro relato anônimo: continua "Anônimo".
- Uma pessoa já vinculada aparece desabilitada no select.
- Enviar sem pessoa ou sem tipo: o formulário bloqueia.

**Resultado:** as quatro checagens passaram. Prints: `c3-linked-person-disabled.jpg` e `c3-whistleblower-identified.jpg`.

### C4: Testes manuais e evidências

**Arquivos:** `docs/manual-tests.md` e `docs/evidence/*.jpg`.

Para cada cenário, o formato que o README pede: o que foi testado, como (passos), o resultado esperado e o resultado obtido. As checagens do C1 ao C3 já cobrem os 5 cenários sugeridos pelo PRD.

**Resultado:** 12 cenários (CT-01 a CT-12), uma tabela ligando os cenários do PRD aos testes e os 6 prints.

### Correção depois da revisão final

Na revisão final, comparando com o modal de edição, apareceu um bug do C2:
- **Causa:** fechar o painel não limpava o relato escolhido (`recordId`) no Context. O modal de edição faz essa limpeza.
- **Efeito:** abrir "Envolvidos" de um relato, fechar e depois excluir esse relato derrubava a página. O Context procurava um id que não existia mais na lista e lançava um erro.
- **Correção:** o `onClose` do painel, em `Records.page.tsx`, também chama `setRecordId(null)`.
- **Teste:** criar um relato temporário, abrir e fechar o painel dele e excluí-lo. A página continua funcionando.

---

## 5. Convenções de código

O código novo usa só o básico de React, para ficar fácil de ler e de manter:

- Componentes como `export function`, props, `useState`, `useEffect` (carregar ao abrir, com `[]`) e o `App.useApp()` que o tratamento de erros precisa. Nenhum Context novo, nem `useCallback`, `useMemo`, `useRef`, render props, `Form.useForm` ou hooks próprios. O C2 só acrescenta uma flag ao Context de relatos que já existia, seguindo o botão de editar.
- O estado fica na página. Modais e painéis recebem `onClose` e `onCreated` / `onAdded` como props.
- `*.type.ts` exporta `type` simples. `*.service.ts` segue o formato existente: um `const` exportado, com o JSDoc `@service` / `@route` / `@http`.
- `if` explícito com `return` antecipado, sem ternários aninhados.
- Nomes completos e descritivos (`recordId`, `linkedPersonIds`, `isInvolvementsDrawerVisible`).
- Reaproveitar `Table`, `Show`, `Request`, `handleServiceError` e `hasServiceError` de `domain/@shared/`.
- Toda requisição passa por um arquivo `*.service.ts`. Os componentes nunca chamam `fetch` direto.
- Depois de gravar, recarregar do back-end. Nunca alterar o estado local para simular o resultado, e nunca calcular o anonimato no cliente.
- Textos da interface em português. Código, tipos e identificadores em inglês.
- Formatação segue o ESLint do projeto: 4 espaços, aspas simples, ponto e vírgula e ordem dos imports.
- Comentários curtos, em inglês, só para explicar o porquê (ex: por que uma pessoa aparece desabilitada, por que `person` pode ser `null`).

---

## 6. Verificação

- `pnpm lint` e `pnpm lint:tsc` passam em todos os commits.
- `pnpm test` passa (7 testes).
- `pnpm build` falha por erros de tipo em `src/domain/@shared/service.helper.test.ts`. O arquivo veio assim no commit inicial e não foi alterado nesta entrega: os objetos falsos que o teste passa (ex: `message`, que só tem `error`) não têm todos os métodos que o tipo `useAppProps` exige. Os testes em si rodam e passam. O código da aplicação compila sem erros (`pnpm lint:tsc`).

---

## 7. Extensões possíveis

Se houver tempo, nesta ordem. Cada uma é independente e não exige mexer nas etapas anteriores:

1. **Busca na tabela de pessoas** (filtro no cliente por nome ou CPF). Pequena, e atende direto o "localizar contatos" do PRD.
2. **Coluna de anonimato na lista de relatos.** Uma requisição de envolvimentos por relato (F6).
3. **Remover envolvimento.** A confirmação deve avisar que a pessoa não poderá ser vinculada de novo (F1).
4. **Editar ou excluir pessoas.** Excluir tem a mesma ressalva do F1 para o CPF.

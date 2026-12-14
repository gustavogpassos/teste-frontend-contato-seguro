# Plano de design

Entrega no front-end dos épicos **Pessoa** e **Envolvimento** do [MINI_PRD.md](../MINI_PRD.md), usando a API REST já existente, documentada em [API.md](../API.md). Todo o trabalho acontece em `client/`. O back-end (`server/`) não é alterado.

---

## 1. Entendimento do problema

O produto é usado por **membros de comitê**, as pessoas que recebem, registram e investigam relatos dentro de uma empresa. Hoje o sistema guarda empresas e relatos, mas um relato não diz **quem** está envolvido nele. Esse contexto acaba espalhado ou perdido, o que enfraquece a investigação.

O PRD resolve isso com dois conceitos complementares:

- **Pessoa (épico 1):** um cadastro central de pessoas que pertence ao sistema, não a uma empresa. A mesma pessoa pode ser reutilizada em vários relatos. O CPF identifica a pessoa e deve ser único.
- **Envolvimento (épico 2):** o vínculo entre uma pessoa e um relato, com um papel: relatante, testemunha, vítima ou denunciado. Uma pessoa aparece no máximo uma vez por relato. Um relato sem relatante é **anônimo**. O anonimato é consequência dos envolvimentos, não um campo marcado no relato.

O valor principal é que o membro de comitê consiga abrir um relato e ver na hora quem está envolvido e se o relato foi feito de forma anônima.

---

## 2. Escopo

### Dentro do escopo

As histórias de usuário dos dois épicos:

| História | Entregue por |
|----------|--------------|
| Cadastrar pessoas para usá-las nos relatos | Página "Pessoas" com formulário de cadastro |
| Consultar pessoas cadastradas | Tabela de pessoas |
| Não duplicar pessoas (CPF único) | Regra do back-end, exibida com uma mensagem clara em português |
| Vincular pessoas a um relato com um tipo de envolvimento | Formulário dentro do painel de envolvidos do relato |
| Ver os envolvidos de um relato | Painel de envolvidos aberto a partir da lista de relatos |
| Ver com clareza se um relato é anônimo | Etiqueta no topo do painel |

### Fora do escopo

- Editar ou excluir pessoas e remover envolvimentos. As histórias do PRD não pedem isso, e essas ações disparam o risco do back-end descrito em R1.
- Uma coluna de anonimato na lista de relatos (ver R4).
- Uma página de detalhe do relato, indicadores no dashboard, autenticação e notificações. As duas últimas também estão nos "não objetivos" do PRD.

Extensões possíveis, se houver tempo, estão na seção 6.

---

## 3. Solução

As telas novas seguem os padrões que a aplicação já usa: uma página com tabela e botão "Cadastrar", formulários em modais do Ant Design e ações em cada linha da tabela. A interface continua em português.

### 3.1 Página de pessoas (`/people`)

- Um item novo **"Pessoas"** no menu lateral.
- Uma tabela com nome, CPF, e-mail e data de nascimento (exibida como `DD/MM/AAAA`).
- Um botão **"Cadastrar"** que abre um modal com os quatro campos obrigatórios:
  - **Nome**: obrigatório.
  - **CPF**: obrigatório, exatamente 11 dígitos, só números.
  - **E-mail**: obrigatório, formato válido.
  - **Data de nascimento**: obrigatória, escolhida no campo de data nativo do navegador.
- Depois de salvar, o modal fecha e a tabela é recarregada.
- Se o CPF já estiver cadastrado, o formulário continua aberto e mostra "Este CPF já está cadastrado."

### 3.2 Painel de envolvidos (a partir de `/records`)

Cada linha da tabela de relatos ganha uma ação nova **"Envolvidos"**, ao lado de editar e excluir. Ela abre um painel lateral (`Drawer` do Ant Design) para aquele relato, com três partes:

1. **Etiqueta de anonimato:** "Anônimo" ou "Identificado", visível assim que o painel abre. Isso atende a terceira história sem que o usuário precise ler a lista.
2. **Formulário de vínculo:** um select de pessoa com busca e um select de tipo de envolvimento, mais um botão "Adicionar".
   - Pessoas já vinculadas ao relato aparecem desabilitadas, então a regra "uma vez por relato" fica visível antes de enviar.
   - Depois de vincular, a lista e a etiqueta são recarregadas da API.
3. **Tabela de envolvidos:** tipo (exibido como etiqueta colorida), nome, CPF e e-mail.

Escolhi um painel lateral em vez de uma página separada porque:
- mantém o usuário na lista de relatos, onde o fluxo de investigação já começa;
- reaproveita o mecanismo de "abrir a partir da linha" que o modal de edição já tem.

---

## 4. Decisões

| Decisão | Motivo |
|---------|--------|
| O anonimato é sempre lido do `is_anonymous` da API e nunca calculado no cliente. | O PRD diz que o anonimato é responsabilidade do envolvimento, e o back-end já o calcula. Uma única fonte da verdade evita que a tela e a API discordem. |
| O CPF é validado apenas como "11 dígitos numéricos". O cálculo dos dígitos verificadores não é aplicado. | É a mesma regra do back-end. O seed usa CPFs que não passam no cálculo (ex: `12345678901`), então uma regra mais rígida no cliente contradiria a API e rejeitaria dados que o sistema já tem. |
| As mensagens de erro do back-end que as telas novas podem disparar são traduzidas para português. | A API responde em inglês (`CPF already registered`, `Person already involved in this record`). O `handleServiceError` existente já aceita uma mensagem personalizada, então nenhum mecanismo novo é necessário. |
| Pessoas já vinculadas a um relato ficam desabilitadas no select. | Evita um erro que o usuário só veria depois de enviar. O 409 do back-end continua como proteção. |
| As ações de excluir e editar ficam de fora para pessoas e envolvimentos. | As histórias não pedem, e elas expõem o risco R1 do back-end. |
| Nenhuma dependência nova. | Ant Design, Dayjs e os campos nativos do navegador cobrem tudo o que está acima. |

---

## 5. Riscos

Identificados lendo o código do back-end. R1 e R3 foram depois confirmados na API rodando (ver "Confirmação no ambiente rodando" abaixo).

| ID | Risco | Impacto | Mitigação |
|----|-------|---------|-----------|
| R1 | Pessoas e envolvimentos usam **soft delete**, mas o banco mantém **índices únicos** em `people.cpf` e no par `(record_id, person_id)`. A checagem de duplicidade do serviço ignora as linhas excluídas. Reutilizar o CPF de uma pessoa excluída, ou vincular de novo um envolvimento removido, falha no banco e devolve **500** com a mensagem SQL crua, em vez do 409 esperado. | O usuário veria um erro ilegível, e um vínculo removido nunca poderia ser recriado. | As telas novas não têm ações de excluir, então isso não pode ser atingido por elas. Se a exclusão for adicionada depois, a confirmação deve avisar sobre isso e o 500 deve ganhar uma mensagem legível. O mesmo padrão já existe no CNPJ das empresas, na tela atual de Empresas, que está fora do escopo desta entrega. |
| R2 | Não existe rota para atualizar um envolvimento. Trocar o tipo exigiria excluir e criar de novo, o que cai no R1. | O tipo de um envolvimento não pode ser corrigido. | Fora do escopo. Registrado aqui para quem for estender a funcionalidade. |
| R3 | Se uma pessoa for excluída pela API, os envolvimentos dela continuam e são listados com `person: null`. Um relatante excluído ainda deixa o relato "identificado". | Uma tela que assume que a pessoa sempre existe quebraria. | A tabela de envolvidos mostra "Pessoa removida" quando a pessoa não existe. |
| R4 | A lista de relatos (`GET /records`) não traz `is_anonymous`. Ele só existe por relato. | Uma coluna de anonimato na lista precisaria de uma requisição a mais por relato. | O anonimato aparece no painel, que já busca os envolvimentos. A coluna fica como extensão possível. |

### Confirmação no ambiente rodando

R1 e R3 foram confirmados na API rodando, com o seed, antes da implementação. Os testes usaram um relato e pessoas criados só para isso, então os dados do seed não foram alterados. Os dados de teste foram excluídos depois.

| Verificação | Sequência de requisições | Resultado |
|-------------|--------------------------|-----------|
| CPF duplicado de uma pessoa ativa | `POST /people` com um CPF do seed | `409 CONFLICT`, "CPF already registered" (como documentado) |
| R1, pessoa | Criar uma pessoa, `DELETE /people/{id}`, `POST /people` com o mesmo CPF | **`500 SERVER_ERROR`**, "SQLSTATE[23000]: Integrity constraint violation: 1062 Duplicate entry '...' for key 'people.cpf'" |
| Vínculo duplicado com o envolvimento ativo | `POST /records/{id}/involvements` duas vezes para a mesma pessoa | `409 CONFLICT`, "Person already involved in this record" (como documentado) |
| R1, envolvimento | Vincular uma pessoa, `DELETE` no envolvimento, vincular a mesma pessoa de novo | **`500 SERVER_ERROR`**, "Duplicate entry '...' for key 'involvements.record_id'" |
| R3 | Vincular uma pessoa como relatante, `DELETE /people/{id}`, `GET /records/{id}/involvements` | O envolvimento continua listado com **`person: null`**, e `is_anonymous` continua **`false`** |

Outra observação dos mesmos testes: respostas de sucesso sempre voltam com status HTTP 200, mesmo nas criações. O status pretendido (`201` nas criações, segundo os controllers) só aparece no campo `statusCode` do corpo, porque o `ResponseBuilder` descarta o resultado do `withStatus`. As respostas de erro usam o status HTTP correto. O cliente já lê o corpo, então nada muda.

---

## 6. Extensões possíveis

Se houver tempo, em ordem de prioridade. Nenhuma exige mudar o que está descrito acima.

1. Um campo de busca na tabela de pessoas (por nome ou CPF).
2. Uma coluna de anonimato na lista de relatos, aceitando a requisição por relato (R4).
3. Remover envolvimentos, com o aviso do R1.
4. Editar e excluir pessoas, com a mesma ressalva do R1 para o CPF.

---

## 7. Validação

Cada cenário será verificado manualmente no navegador, e os resultados serão registrados em um documento separado com os passos, o resultado esperado, o resultado obtido e capturas de tela. Os cenários incluem os cinco sugeridos pelo PRD:

- Cadastrar uma pessoa e vê-la na lista.
- Tentar um CPF duplicado e ver a mensagem de validação.
- Vincular uma pessoa a um relato e ver o vínculo no painel.
- Abrir um relato sem relatante e vê-lo marcado como anônimo.
- Casos de falha: campos obrigatórios vazios, CPF inválido e pessoa já vinculada ao relato.

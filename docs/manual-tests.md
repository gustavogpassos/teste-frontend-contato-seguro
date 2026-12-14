# Testes manuais e evidências

Cenários validados manualmente no navegador para os épicos **Pessoa** e **Envolvimento** do [MINI_PRD.md](../MINI_PRD.md). O plano está em [design-plan.md](design-plan.md).

## Ambiente

- Containers do `docker-compose.yml` rodando, com o banco migrado e populado pelo seed (`composer run phinx:migrate` e `composer run phinx:seed`).
- Front-end em `https://localhost:5100`, no Google Chrome.
- Dados do seed usados nos testes:
  - pessoas: Ana Silva (CPF 12345678901), Bruno Costa (98765432100) e Carla Mendes (11122233344);
  - relato #1: Ana como Relatante e Bruno como Denunciado;
  - relato #2: Carla como Testemunha;
  - relato #3: sem envolvidos.
- Os cenários foram executados na ordem abaixo. Alguns usam dados criados por cenários anteriores (a pessoa "Daniel Teste" é criada no CT-02).

## Cobertura dos cenários sugeridos pelo PRD

| Cenário do PRD | Testes |
|---|---|
| Épico 1.1: cadastrar uma pessoa e vê-la na listagem | CT-02 |
| Épico 1.2: CPF já existente | CT-03 |
| Épico 2.1: vincular uma pessoa a um relato e verificar o vínculo | CT-09, CT-10 |
| Épico 2.2: relato sem relatante é anônimo | CT-07, CT-08, CT-09 |
| Épico 2.3: cenário de falha (dado obrigatório ausente ou vínculo inválido) | CT-11, CT-12 |

Os demais testes (CT-01, CT-04, CT-05 e CT-06) cobrem a consulta e as validações de formulário.

---

## Épico 1: Pessoa

### CT-01: Listar pessoas cadastradas

1. **O que foi testado:** a página de pessoas mostra as pessoas cadastradas.
2. **Como foi testado:** clicar em "Pessoas" no menu lateral.
3. **Resultado esperado:** uma tabela com nome, CPF, e-mail e data de nascimento (no formato `DD/MM/AAAA`) das três pessoas do seed.
4. **Resultado obtido:** como esperado. Ex: Ana Silva, 12345678901, ana.silva@example.com, 15/03/1990.

### CT-02: Cadastrar uma nova pessoa

1. **O que foi testado:** o cadastro de uma pessoa nova e a sua exibição na listagem.
2. **Como foi testado:**
   1. Na página "Pessoas", clicar em "Cadastrar".
   2. Preencher: nome "Daniel Teste", CPF "55566677788", e-mail "daniel.teste@example.com" e data de nascimento 20/05/1992.
   3. Clicar em "Cadastrar".
3. **Resultado esperado:** o modal fecha e Daniel Teste aparece na tabela.
4. **Resultado obtido:** como esperado. A tabela passou a ter quatro pessoas, com Daniel Teste e a data 20/05/1992.

![Listagem com a pessoa cadastrada](evidence/c1-people-list.jpg)

### CT-03: Cadastrar com CPF já existente

1. **O que foi testado:** a regra de CPF único.
2. **Como foi testado:**
   1. Na página "Pessoas", clicar em "Cadastrar".
   2. Preencher todos os campos, usando o CPF da Ana Silva (12345678901).
   3. Clicar em "Cadastrar".
3. **Resultado esperado:** o cadastro é recusado com uma mensagem clara em português, e o formulário continua aberto com os dados preenchidos.
4. **Resultado obtido:** como esperado. Aparece a notificação "Algo deu errado! Este CPF já está cadastrado.", o modal continua aberto e nenhuma pessoa nova entra na tabela. A API responde 409 com a mensagem em inglês ("CPF already registered"), que a tela traduz.

![Mensagem de CPF duplicado](evidence/c1-duplicate-cpf.jpg)

### CT-04: Cadastrar com campos obrigatórios vazios

1. **O que foi testado:** a validação de campos obrigatórios.
2. **Como foi testado:** abrir o modal "Cadastrar pessoa" e clicar em "Cadastrar" sem preencher nada.
3. **Resultado esperado:** o formulário não é enviado e cada campo mostra uma mensagem.
4. **Resultado obtido:** como esperado. Aparecem "Por favor, digite um nome.", "Por favor, digite um CPF.", "Por favor, digite um e-mail." e "Por favor, informe a data de nascimento.". Nenhuma requisição é enviada.

### CT-05: Cadastrar com CPF de 10 dígitos

1. **O que foi testado:** a validação do formato do CPF.
2. **Como foi testado:** preencher o modal com nome, e-mail e data válidos e o CPF "5556667778" (10 dígitos), e clicar em "Cadastrar".
3. **Resultado esperado:** o formulário não é enviado e o campo CPF mostra uma mensagem.
4. **Resultado obtido:** como esperado. Aparece "O CPF deve ter 11 números, sem pontuação." embaixo do campo CPF.

---

## Épico 2: Envolvimento

### CT-06: Consultar os envolvidos de um relato identificado

1. **O que foi testado:** a consulta dos envolvidos e a indicação de relato identificado.
2. **Como foi testado:** na página "Relatos", clicar no botão "Envolvidos" (ícone de pessoas) da linha do relato #1.
3. **Resultado esperado:** um painel lateral com o título do relato, a etiqueta "Identificado" e a tabela com Ana Silva (Relatante) e Bruno Costa (Denunciado).
4. **Resultado obtido:** como esperado.

![Relato identificado](evidence/c2-identified-record.jpg)

### CT-07: Relato com envolvidos, mas sem relatante

1. **O que foi testado:** um relato que tem envolvidos, mas nenhum relatante, aparece como anônimo.
2. **Como foi testado:** abrir os envolvidos do relato #2.
3. **Resultado esperado:** a etiqueta "Anônimo" e Carla Mendes como Testemunha na tabela.
4. **Resultado obtido:** como esperado.

![Relato anônimo](evidence/c2-anonymous-record.jpg)

### CT-08: Relato sem nenhum envolvido

1. **O que foi testado:** um relato sem envolvidos aparece como anônimo.
2. **Como foi testado:** abrir os envolvidos do relato #3, que não tem envolvidos no seed.
3. **Resultado esperado:** a etiqueta "Anônimo" e a tabela vazia.
4. **Resultado obtido:** como esperado. A tabela mostra "Não há dados".

### CT-09: Vincular uma pessoa sem tornar o relato identificado

1. **O que foi testado:** um vínculo com um tipo diferente de relatante não muda o anonimato.
2. **Como foi testado:**
   1. Abrir os envolvidos do relato #2 (anônimo).
   2. Escolher "Bruno Costa" em "Pessoa" e "Testemunha" em "Tipo".
   3. Clicar em "Adicionar".
3. **Resultado esperado:** Bruno Costa aparece na tabela como Testemunha, e a etiqueta continua "Anônimo".
4. **Resultado obtido:** como esperado. Depois do vínculo, o formulário volta vazio.

### CT-10: Vincular um relatante a um relato anônimo

1. **O que foi testado:** vincular um relatante torna o relato identificado.
2. **Como foi testado:**
   1. Abrir os envolvidos do relato #3 (anônimo, sem envolvidos).
   2. Escolher "Daniel Teste" (criado no CT-02) em "Pessoa" e "Relatante" em "Tipo".
   3. Clicar em "Adicionar".
3. **Resultado esperado:** Daniel Teste aparece na tabela como Relatante e a etiqueta muda para "Identificado".
4. **Resultado obtido:** como esperado.

![Relato identificado depois do vínculo](evidence/c3-whistleblower-identified.jpg)

### CT-11: Pessoa já vinculada ao relato

1. **O que foi testado:** a regra "uma pessoa aparece apenas uma vez por relato" (vínculo inválido).
2. **Como foi testado:** abrir os envolvidos do relato #2 e abrir a lista de "Pessoa".
3. **Resultado esperado:** Carla Mendes, já vinculada ao relato, aparece desabilitada e não pode ser escolhida.
4. **Resultado obtido:** como esperado. Carla Mendes aparece em cinza e não reage ao clique; as outras pessoas podem ser escolhidas.

![Pessoa já vinculada desabilitada](evidence/c3-linked-person-disabled.jpg)

### CT-12: Vincular sem preencher os campos

1. **O que foi testado:** a validação de dados obrigatórios no vínculo.
2. **Como foi testado:** abrir os envolvidos do relato #2 e clicar em "Adicionar" sem escolher pessoa nem tipo.
3. **Resultado esperado:** o vínculo não é enviado e os campos são destacados.
4. **Resultado obtido:** como esperado. Os dois campos ficam com a borda vermelha, a mensagem "Escolha um tipo." aparece e a tabela não muda. A mensagem "Escolha uma pessoa." fica atrás da lista de pessoas quando ela é aberta, como mostra o print do CT-11.

---

## Não testado pela interface

- **Vínculo duplicado devolvido pela API (409):** a tela impede escolher uma pessoa já vinculada (CT-11), então esse erro não pode ser disparado pela interface. Ainda assim, ele está tratado: a tela mostraria "Esta pessoa já está vinculada a este relato.". O comportamento da API foi confirmado antes da implementação (ver "Confirmação no ambiente rodando" no design plan).
- **Exclusão de pessoas e de envolvimentos:** fora do escopo (ver o risco R1 no design plan).

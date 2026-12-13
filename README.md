# Agenda Escolar

App de exemplo com escolas, primeiro login por CPF e login, responsivo do celular ao monitor,
salvando os dados no próprio navegador.

## Como abrir

Dê **duplo clique no `index.html`**. Só isso — não precisa instalar nem
rodar nada.

## Estrutura de pastas

```
agenda-escolar/
├── index.html            # abra este arquivo
├── README.md
├── css/
│   └── style.css          # todo o visual (mobile-first)
├── js/
│   ├── pages.js           # cria o objeto onde as telas se registram
│   ├── storage.js         # salva e lê os dados no navegador
│   ├── router.js          # troca as telas sem recarregar a página
│   ├── brasil.js          # estados e cidades (cidades via API do IBGE)
│   ├── escola.js          # regras: escolas, CPFs, turmas, eleição, chats, comunicados
│   ├── telas-escola.js    # telas de chat, comunicados, eleição e gestão de turmas
│   ├── telas-acesso.js    # telas de cadastro/login da escola, primeiro login e painel
│   └── app.js             # lógica das telas (login, painel, área do estudante)
└── pages/                 # uma tela por arquivo
    ├── welcome.js          # boas-vindas
    ├── role.js             # escolha de perfil
    ├── login.js            # login
    ├── escola/             # cadastro, login e painel da escola
    ├── dashboard.js        # painel com os dados
    │
    │                       # --- área do estudante ---
    ├── estudante.js        # menu principal do aluno
    ├── pagina-pessoal.js   # boletim / anotações / informações
    ├── boletim.js          # tabela de notas e faltas
    ├── anotacoes.js        # caixa de texto livre
    ├── informacoes.js      # caixa de texto livre
    ├── grupos.js           # grupos estudantis
    ├── sala-aluno.js       # menu da turma
    ├── calendario.js       # os 12 meses
    ├── chat-sala.js        # chat da turma
    └── chat-gerencia.js    # chat de superiores (só leitura)
```

### Por que as telas são `.js` e não `.html`?

Para o duplo clique funcionar. Se cada tela fosse um `.html` separado, o
navegador precisaria buscá-la com `fetch()`, e isso é bloqueado em arquivos
abertos localmente. Como `<script>` não sofre esse bloqueio, cada tela
continua no seu próprio arquivo — só que o HTML fica dentro de crases:

```js
PAGES.welcome = `
  <section class="screen">
    ... seu HTML normal aqui ...
  </section>
`;
```

Na prática você edita igual a um `.html`: é só mexer no que está entre as
crases. O único cuidado é não usar o caractere ` (crase) dentro do HTML.

## Como os dados são salvos

Tudo fica no navegador, via `localStorage` (código em `js/storage.js`):

- o cadastro **continua salvo** depois de fechar o navegador;
- marcando *"manter conectado"*, o app reabre direto no painel;
- **"sair"** encerra a sessão mas mantém a conta salva;
- **"apagar dados salvos"**, na tela inicial, limpa tudo.

Para espiar o que está guardado: F12 → aba **Application** → **Local Storage**.

> ⚠️ Por ser um projeto de estudo, a senha é salva em texto puro. Num
> sistema real ela nunca ficaria no navegador — iria para um servidor,
> guardada de forma criptografada.

## Navegação

O app usa o hash da URL (`#welcome`, `#login`, `#dashboard`), então:

- nunca sai da aba nem recarrega ao trocar de tela;
- o botão **voltar do navegador** funciona normalmente;
- os botões **"← voltar"** da tela fazem a mesma coisa.

## Fluxo

1. **Boas-vindas** → "login", "primeiro login", "entrar como escola" ou "cadastrar escola"
2. **Primeiro login** (CPF cadastrado pela escola → criar a senha) ou
   **escolha de perfil** (aluno, professor, gestão ou responsáveis) para quem já tem senha
3. **Login** e **painel** (detalhes na seção "Escolas, CPFs e primeiro login", mais abaixo)
5. Vai para o **login** do perfil, com o CPF já preenchido
6. Entrando, o **painel** mostra todos os dados salvos

## Área do estudante

Depois de entrar, o painel tem o botão **"entrar na área do estudante"**,
que abre as telas feitas a partir do protótipo do Figma:

```
área do estudante
├── página escolar      (botão criado, tela ainda não existe)
├── sala do aluno
│   ├── calendário da turma → calendário de atividades
│   ├── chat da sala        → você escreve e as mensagens ficam salvas
│   ├── chat de superiores  → chat da gerência, só leitura
│   ├── atividades          (botão criado, tela ainda não existe)
│   └── reforço             (botão criado, tela ainda não existe)
├── página pessoal
│   ├── boletim
│   ├── anotações
│   └── informações
├── grupos estudantis
│   └── procurar por grupos (botão criado, tela ainda não existe)
└── biblioteca          (botão criado, tela ainda não existe)
```

Os botões sem tela avisam na própria página que ela ainda não foi feita.
Para criar uma delas depois: copie um arquivo parecido da pasta `pages/`,
registre o `<script>` no `index.html`, tire o `data-em-breve="1"` do botão
e acrescente o `case` no `js/app.js`.

O que é digitado em **anotações**, **informações** e no **chat da sala**
fica salvo no navegador, separado por conta.


---

## Comunicados, representante de sala e chats (novo)

**Arquivos novos:** `js/escola.js` (regras e dados), `js/telas-escola.js` (telas),
`pages/comunicados.js`, `pages/alunos/eleicao.js`,
`pages/gestao/representantes-gestao.js`, `pages/gestao/alunos-turmas.js`.

- **Turma do aluno:** definida pela escola no cadastro do CPF (veja a 3ª rodada, abaixo).
  A gestão corrige em *alunos e turmas*. Trocar de turma tira o aluno de chapas/votos da turma antiga.
- **Comunicados:** gestão e professores publicam para a escola toda ou para uma turma;
  o representante publica só para a própria turma. Texto + até 3 anexos de 1 MB.
- **Representante:** inscrições (candidato + vice) → votação (1 voto por aluno) → encerrada.
  A gestão abre/encerra as fases em *representantes de sala*. Empate não encerra.
- **Chat da sala:** mensagens reais por turma, começa vazio. **Chat de superiores:** leitura
  dos comunicados de gestão/professores para a turma.
- Tudo fica no `localStorage`; contas diferentes no mesmo navegador compartilham os dados
  (abas abertas se atualizam sozinhas).

### Ajustes (2ª rodada)
- **Vice publica:** o vice-representante também publica comunicados para a turma (aparece com a etiqueta "vice-representante").
- **Prazo da votação:** ao abrir a votação, a gestão pode definir data e hora. Passado o prazo, a votação encerra e apura sozinha. Em caso de empate ou sem votos ela continua aberta e a gestão é avisada, podendo definir novo prazo, remover o prazo ou pedir novo voto.
- **Comunicados novos:** cada conta vê a etiqueta "novo" no que chegou desde a última visita, e uma bolinha com a contagem no botão do menu.


---

## Escolas, CPFs e primeiro login (3ª rodada)

**Fluxo:** a escola se cadastra → o sistema gera login e senha da escola → a escola cria as
turmas e cadastra os CPFs (alunos, professores, gestão e responsáveis) → cada pessoa usa o
**primeiro login** (CPF) para criar a senha → depois entra pelo login normal.

- **Cadastrar escola:** nome + estado + cidade. O login (`esc12345`) e a senha são gerados e
  mostrados uma vez. Quem estiver logado como escola pode gerar uma senha nova.
- **Estados e cidades:** os 27 estados estão em `js/brasil.js`. As cidades vêm da API pública do
  IBGE ao escolher o estado e ficam guardadas no navegador. Sem internet e sem lista guardada, o
  campo vira uma caixa de texto.
- **Painel da escola:** turmas (cria uma a uma ou "turmas prontas" A/B por nível) e pessoas
  (uma a uma ou colando uma lista `CPF; nome; turma`). Mostra quem já entrou e quem aguarda o 1º login.
- **Turma do aluno:** definida pela escola (em *pessoas e CPFs*) e também pela gestão (em
  *alunos e turmas*). A mudança vale na hora, mesmo antes do aluno fazer o 1º login.
- **Gestão:** nova tela *minha escola* (dados, turmas e quantidades).
- **CPF:** validado com os dígitos verificadores. Para aceitar qualquer número de 11 dígitos
  em testes, mude `VALIDAR_CPF` para `false` em `js/escola.js`.
- Mesmo CPF e perfil só pode ficar em uma escola. Remover uma pessoa apaga o acesso dela.
- O cadastro livre antigo (usuário + escolha de escola) foi removido: as contas só nascem do
  cadastro da escola. Contas antigas continuam entrando pelo login.
- Arquivos novos: `js/brasil.js`, `js/telas-acesso.js`, `pages/escola/*`, `pages/gestao/gestao-escola.js`.


### Limpeza e correções (4ª rodada)
- Removidas a tela `biblioteca-gestao` (ninguém abria e o código dava erro, estava duplicada) e
  `pag-escolar-professor.js` (tela órfã com HTML quebrado).
- Removidas funções que ninguém chamava e CSS sem uso.
- Telas de professor e de gestão agora só abrem para o próprio perfil (antes, quem digitasse o
  endereço da tela, como `#alunos-turmas`, conseguia abri-la logado como aluno).
- A pasta `paginas em desenvolvimento/` não é carregada pelo app (são rascunhos em HTML) e foi mantida.


---

## Horário escolar automático e consulta de CPF (5ª rodada)

**Quem faz o quê**
- **Escola** (login da escola) → *dias e matérias*: dias de aula (segunda a sexta já vêm marcados; marque
  sábado e/ou domingo se a escola tiver aula) e a lista de matérias da escola.
  Em *turmas*, o botão **aulas e matérias** de cada turma define:
  - as aulas do dia (início e fim de cada uma, com intervalos; dá para preencher automático);
  - as matérias da turma, as aulas por semana de cada uma e, se quiser, o professor fixo.
- **Professor** → *matérias e horários*: marca as matérias que ensina (a lista vem da escola) e as faixas
  de horário em que está disponível em cada dia de aula. *meu horário* mostra as aulas dele depois de salvo.
- **Gestão** → *horário escolar*: vê avisos da configuração, clica em **gerar horário automático**, confere
  a prévia (o que não coube e o motivo) e **salva**. Pode ajustar as aulas e matérias da turma por ali também.
- **Aluno** → *quadro de horários* (na página escolar): horário da turma dia a dia.

**Como o gerador decide** (`js/horario.js`, função `gerar`): monta todas as turmas juntas; só usa dias de aula,
aulas (não intervalos) da turma, professor que ensina a matéria e está disponível; nunca põe o mesmo professor em
duas turmas ao mesmo tempo; prefere espalhar a matéria em dias diferentes e evitar aulas seguidas da mesma matéria;
quando uma aula não cabe, tenta mover outra para abrir espaço; faz várias tentativas e fica com a melhor.
O horário não é editado célula a célula: se algo ficou ruim, ajuste a configuração e gere de novo.

**Consulta de CPF (nome e data de nascimento)** — `config.js` e `js/cpf-api.js`
- Vem **desligada**. Não existe API pública e gratuita que devolva nome e nascimento a partir do CPF: são dados
  pessoais (LGPD) e serviços como o Consulta CPF do Serpro exigem contrato e credenciais.
- Para ligar, aponte `url` para o **seu servidor** (que guarda a chave do serviço), com `{cpf}` no lugar do número,
  e mude `ativa` para `true`. A chave não deve ficar no navegador.
- Ligada: ao digitar o CPF no cadastro de pessoas, nome e nascimento são preenchidos sozinhos; no cadastro em
  lote o nome pode ficar em branco; no primeiro login a data de nascimento já vem preenchida.
- Desligada ou com erro: tudo funciona, a escola digita o nome.


---

## Página de teste (6ª rodada)

Abra **`teste.html`** (em vez do `index.html`) para experimentar o app sem cadastrar nada.

- Toda vez que a página abre, ela **apaga e recria** uma escola completa: 12 turmas (6º ao 9º ano A/B e
  1ª e 2ª série A/B), 30 alunos por turma (360), 15 professores com matérias e disponibilidade, 1 pessoa na
  gestão e 1 responsável. Dias de aula, matérias, aulas do dia e matérias de cada turma já vêm configurados.
- A tela inicial só tem a opção de entrar: um clique em qualquer conta (escola, gestão, responsável,
  professores ou alunos por turma) e você já está dentro, sem senha. A senha de todas é `1234`.
  O botão "gerar e salvar o horário agora" gera o horário automático da escola inteira.
- Recarregar a página recria tudo do zero (mensagens, votos, horários e comunicados de teste somem).
- Os dados de teste ficam guardados com o prefixo `agenda_teste:` e **não mexem** nos dados do `index.html`.
- Nomes e CPFs (válidos) são sempre os mesmos a cada abertura.
- Arquivos: `teste.html`, `js/teste.js` e `js/perfis.js` (os 4 perfis, separados do `app.js` para o teste
  poder usar). O `storage.js` agora aceita um prefixo configurável (`window.AGENDA_PREFIXO`).


---

## Notas, boletim e vídeo-aulas de reforço (7ª rodada)

**Notas** (`js/notas.js`, telas em `js/telas-notas.js`)
- **Escola** → *notas e aprovação*: escolhe **4 bimestres** ou **3 trimestres** e a **média mínima** (0 a 10) para
  aprovação no ano. Depois que existem notas lançadas, não dá mais para trocar bimestre/trimestre (as notas ficariam
  sem lugar), mas a média mínima pode mudar.
- **Professor** → *lançar notas*: escolhe a turma e matéria que leciona e o período; digita a nota de cada aluno
  (0 a 10, aceita vírgula) e salva. Quem pode lançar: o professor fixo da matéria na turma; sem fixo, quem aparece no
  horário salvo; sem horário, quem marcou a matéria como sua.
- **Aluno** → *boletim*: notas por período, média, situação (aprovado, reprovado, em andamento) e, enquanto faltam
  períodos, **quanto precisa tirar** na média dos que faltam para ser aprovado.
- **Gestão** → *notas das turmas*: médias de cada aluno em cada matéria (só leitura).
- Média do ano = média das notas lançadas, com uma casa decimal. Aprovado se a média arredondada for >= à mínima.
- As notas ficam ligadas ao aluno e à matéria, então acompanham o aluno se ele trocar de turma. Apagar a matéria
  da escola ou remover o aluno apaga as notas correspondentes.

**Reforço com vídeo-aulas do YouTube** (`js/videos.js`)
- **Professor** → *vídeo-aulas de reforço*: cola o link, escolhe a matéria (entre as que ele ensina) e se o vídeo é
  para todas as turmas ou só uma. A capa e o título aparecem assim que o link é reconhecido.
- Aceita `youtube.com/watch?v=`, `youtu.be/`, `/embed/`, `/shorts/` e `/live/`. Outros sites e listas de reprodução
  são recusados.
- A **capa** vem do próprio YouTube (`img.youtube.com/vi/ID/hqdefault.jpg`), sem chave de API. O título é buscado pelo
  oEmbed do YouTube; se falhar (sem internet), o professor digita. Sem internet as capas viram "sem capa".
- **Aluno** → *reforço* (na sala do aluno): vídeos separados por matéria, com capa; tocar abre o vídeo no YouTube,
  em outra aba. Cada aluno vê só os vídeos da própria turma ou de "todas as turmas".
- Só quem publicou apaga o próprio vídeo.
- A `teste.html` já vem com notas de exemplo do 1º e 2º bimestre (média mínima 6,0).


---

## Área da gestão: horário automático completo (8ª rodada)

No menu da gestão, **criar horário automático** abre uma tela em 3 passos. A gestão consegue fazer tudo por ali,
sem depender da escola nem dos professores:

1. **Preparar** (cada item mostra "pronto" ou "falta algo"):
   - *dias de aula e matérias*: marca sábado/domingo se houver aula e cadastra matérias (`letivo-gestao`);
   - *turmas*: define as aulas do dia e as matérias de cada turma, com a conta de quantas aulas cabem (`turma-grade-gestao`);
   - *professores*: preenche as matérias e a disponibilidade de um professor no lugar dele (`disponibilidade-gestao`).
2. **Gerar**: monta o horário de todas as turmas, mostra a prévia e o que não coube (com o motivo). Avisa, por
   exemplo, quando nenhum professor está disponível em um dia de aula.
3. **Salvar** e **ver** o horário de cada turma em tabela. Dá para apagar o horário salvo e gerar outro.

As telas de dias/matérias e de disponibilidade são as mesmas que a escola e o professor usam; só a cor da barra muda.


### Nome de pasta sem acento (9ª rodada)
A pasta `pages/gestão` virou `pages/gestao`. Alguns programas do Windows extraem nomes com acento de forma errada,
e aí a tela da gestão não carregava ("Tela gestao não encontrada"). Agora nenhum arquivo ou pasta do app tem acento.
Além disso, se qualquer arquivo do app deixar de carregar, uma faixa vermelha no rodapé lista quais foram.
Dica: extraia o .zip inteiro em uma pasta **nova** (não por cima de uma versão antiga) e abra o `index.html`/`teste.html` de dentro dela.

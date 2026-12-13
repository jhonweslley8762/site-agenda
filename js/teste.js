/* =========================================================
   TESTE.JS  (usado só pela página teste.html)
   ---------------------------------------------------------
   Toda vez que a página abre, ela APAGA os dados de teste e
   cria de novo uma escola completa:

     - 12 turmas (6º ao 9º ano A/B e 1ª e 2ª série A/B)
     - 30 alunos por turma (360 alunos)
     - 15 professores, com matérias e disponibilidade
     - 1 pessoa na gestão e 1 responsável
     - dias de aula (seg–sex), matérias, aulas do dia e as
       matérias de cada turma já configuradas
     - notas de exemplo do 1º e 2º bimestre (média mínima 6,0)

   Todas as contas já estão ativas (senha 1234) e a tela inicial
   permite entrar em qualquer uma com um clique.

   Os dados de teste ficam guardados com outro prefixo
   ("agenda_teste:"), então NÃO mexem nos dados do index.html.

   Os nomes e CPFs são sempre os mesmos a cada abertura (CPFs
   válidos), para você conseguir repetir um teste.
   ========================================================= */

(function criarEscolaDeTeste() {
  const SENHA = "1234";
  const ESCOLA = { id: "esc_teste", nome: "Escola Modelo de Teste", estado: "PE", cidade: "Recife",
                   login: "esc00001", senha: "teste123" };

  /* ---------- nomes e CPFs (sempre os mesmos) ---------- */
  const PRIMEIROS = ["Ana", "Bruno", "Carla", "Daniel", "Eduarda", "Felipe", "Gabriela", "Heitor", "Isabela",
    "João", "Karina", "Lucas", "Mariana", "Nicolas", "Olívia", "Pedro", "Quésia", "Rafael", "Sofia", "Thiago",
    "Valentina", "Wesley", "Yasmin", "Arthur", "Beatriz", "Caio", "Débora", "Enzo", "Fernanda", "Guilherme",
    "Helena", "Igor", "Júlia", "Kauã", "Larissa", "Miguel", "Natália", "Otávio", "Paula", "Renan", "Sara",
    "Tiago", "Vitória", "Davi", "Alice", "Bernardo", "Clara", "Diego", "Elisa", "Fábio", "Giovana", "Henrique",
    "Letícia", "Matheus", "Nathalia", "Pietro", "Rebeca", "Samuel", "Luana", "Vinícius"];
  const SOBRENOMES = ["Silva", "Santos", "Oliveira", "Souza", "Lima", "Pereira", "Costa", "Ferreira", "Rodrigues",
    "Almeida", "Nascimento", "Carvalho", "Araújo", "Ribeiro", "Gomes", "Martins", "Barbosa", "Rocha", "Dias",
    "Moreira", "Cardoso", "Teixeira", "Correia", "Cavalcanti", "Monteiro", "Mendes", "Freitas", "Pinto", "Nunes",
    "Moura", "Lopes", "Vieira", "Batista", "Campos", "Duarte", "Andrade", "Farias", "Melo", "Barros", "Tavares"];

  /**
   * Nome completo único para o número i. Cada par (1º nome, 1º sobrenome)
   * só aparece uma vez (60 × 40 = 2400 combinações), e o passo 37 embaralha
   * a ordem para os nomes não saírem em sequência.
   */
  function nomeUnico(i) {
    const k = (i * 37) % (PRIMEIROS.length * SOBRENOMES.length);
    const primeiro = PRIMEIROS[k % PRIMEIROS.length];
    const sobrenome1 = SOBRENOMES[Math.floor(k / PRIMEIROS.length) % SOBRENOMES.length];
    const sobrenome2 = SOBRENOMES[(k * 13 + 7) % SOBRENOMES.length];
    return `${primeiro} ${sobrenome1} ${sobrenome2}`;
  }

  /** CPF válido (com dígitos verificadores) a partir de um número de ordem. */
  function cpfNumero(n) {
    const base = String(100000000 + n * 104729).split("").map(Number);
    for (const tamanho of [9, 10]) {
      let soma = 0;
      for (let i = 0; i < tamanho; i++) soma += base[i] * (tamanho + 1 - i);
      const resto = (soma * 10) % 11;
      base.push(resto === 10 ? 0 : resto);
    }
    return base.join("");
  }

  function nascimento(ano, i) {
    const mes = String(1 + ((i * 5) % 12)).padStart(2, "0");
    const dia = String(1 + ((i * 7) % 28)).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  }

  /* ---------- a escola ---------- */
  const TURMAS = [
    ["6º ano A", "Fundamental II", 2014], ["6º ano B", "Fundamental II", 2014],
    ["7º ano A", "Fundamental II", 2013], ["7º ano B", "Fundamental II", 2013],
    ["8º ano A", "Fundamental II", 2012], ["8º ano B", "Fundamental II", 2012],
    ["9º ano A", "Fundamental II", 2011], ["9º ano B", "Fundamental II", 2011],
    ["1ª série A", "Ensino Médio", 2010], ["1ª série B", "Ensino Médio", 2010],
    ["2ª série A", "Ensino Médio", 2009], ["2ª série B", "Ensino Médio", 2009],
  ];

  const MATERIAS = ["Matemática", "Português", "História", "Geografia", "Ciências", "Inglês",
    "Artes", "Educação Física", "Física", "Química", "Biologia"];

  const GRADE_FUNDAMENTAL = [["Matemática", 4], ["Português", 4], ["História", 2], ["Geografia", 2],
    ["Ciências", 3], ["Inglês", 2], ["Artes", 1], ["Educação Física", 2]];
  const GRADE_MEDIO = [["Matemática", 3], ["Português", 3], ["História", 2], ["Geografia", 2],
    ["Física", 3], ["Química", 3], ["Biologia", 3], ["Inglês", 1], ["Educação Física", 1]];

  // 5 aulas de 50 min, com intervalo depois da 3ª
  const AULAS = [
    { inicio: "07:30", fim: "08:20", intervalo: false },
    { inicio: "08:20", fim: "09:10", intervalo: false },
    { inicio: "09:10", fim: "10:00", intervalo: false },
    { inicio: "10:00", fim: "10:20", intervalo: true },
    { inicio: "10:20", fim: "11:10", intervalo: false },
    { inicio: "11:10", fim: "12:00", intervalo: false },
  ];

  // 15 professores: [matérias que ensina, dias, faixa]
  const TODOS_OS_DIAS = [1, 2, 3, 4, 5];
  const PROFESSORES = [
    [["Matemática"], TODOS_OS_DIAS], [["Matemática"], TODOS_OS_DIAS],
    [["Matemática"], [1, 2, 3, 4]],                                  // não vem na sexta
    [["Português"], TODOS_OS_DIAS], [["Português"], TODOS_OS_DIAS], [["Português"], TODOS_OS_DIAS],
    [["História", "Geografia"], TODOS_OS_DIAS], [["História", "Geografia"], TODOS_OS_DIAS],
    [["Geografia", "História"], TODOS_OS_DIAS, { inicio: "07:00", fim: "10:00" }], // só até as 10h
    [["Ciências", "Biologia"], TODOS_OS_DIAS], [["Ciências", "Biologia"], TODOS_OS_DIAS],
    [["Física", "Química"], TODOS_OS_DIAS], [["Química", "Física", "Artes"], TODOS_OS_DIAS],
    [["Inglês"], TODOS_OS_DIAS], [["Educação Física"], TODOS_OS_DIAS],
  ];

  /* ---------- monta tudo na memória e grava uma única vez ---------- */
  Storage.apagarTudo(); // só apaga o prefixo "agenda_teste:"

  const estadoNome = Brasil.nomeDoEstado(ESCOLA.estado);
  const pessoas = [];
  const contas = [];
  let ordem = 0;

  function novaPessoa({ perfil, nome, turma, nivel, nasc, extra }) {
    ordem += 1;
    const cpf = cpfNumero(ordem);
    pessoas.push({ cpf, nome, perfil, turma: turma || "", nascimento: nasc, ...(extra || {}) });
    contas.push({
      role: ROLES[perfil],
      username: nome,
      cpf,
      senha: SENHA,
      nascimento: nasc,
      estado: estadoNome,
      cidade: ESCOLA.cidade,
      escola: ESCOLA.id,
      escolaNome: ESCOLA.nome,
      escolaridade: perfil === "aluno" ? nivel : "",
      ...(perfil === "aluno" ? { turma } : {}),
      criadoEm: new Date().toISOString(),
    });
  }

  // gestão e responsável
  novaPessoa({ perfil: "gestao", nome: "Coordenadora Teste", nasc: "1982-05-14" });
  novaPessoa({ perfil: "responsaveis", nome: "Responsável Teste", nasc: "1985-09-03" });

  // professores
  PROFESSORES.forEach(([materias, dias, faixa], i) => {
    const disponibilidade = {};
    dias.forEach((d) => (disponibilidade[d] = [faixa || { inicio: "07:00", fim: "12:30" }]));
    novaPessoa({
      perfil: "professor",
      nome: nomeUnico(1000 + i),
      nasc: nascimento(1970 + (i % 25), i),
      extra: { materias, disponibilidade },
    });
  });

  // alunos: 30 por turma
  TURMAS.forEach(([turma, nivel, anoBase], t) => {
    for (let a = 0; a < 30; a++) {
      novaPessoa({
        perfil: "aluno",
        nome: nomeUnico(t * 30 + a),
        turma,
        nivel,
        nasc: nascimento(anoBase, t * 30 + a),
      });
    }
  });

  // Notas de exemplo do 1º e do 2º bimestre (sempre as mesmas), para o boletim
  // e o lançamento de notas já terem o que mostrar. Variam de 3,5 a 10.
  const notas = {};
  const alunosPessoas = pessoas.filter((p) => p.perfil === "aluno");
  alunosPessoas.forEach((aluno, i) => {
    const turma = TURMAS.find((t) => t[0] === aluno.turma);
    const grade = turma[1] === "Ensino Médio" ? GRADE_MEDIO : GRADE_FUNDAMENTAL;
    notas[aluno.cpf] = {};
    grade.forEach(([materia], m) => {
      const base = 3.5 + ((i * 7 + m * 13) % 66) / 10;           // 3,5 a 10,0
      const segundo = Math.min(10, Math.max(0, base + (((i + m) % 9) - 4) / 4));
      notas[aluno.cpf][materia] = [
        Math.round(Math.min(10, base) * 10) / 10,
        Math.round(segundo * 10) / 10,
        null,
        null,
      ];
    });
  });

  const escola = {
    id: ESCOLA.id,
    nome: ESCOLA.nome,
    estado: ESCOLA.estado,
    cidade: ESCOLA.cidade,
    login: ESCOLA.login,
    senha: ESCOLA.senha,
    dias: [1, 2, 3, 4, 5],
    periodos: "bimestre",
    mediaMinima: 6,
    notas,
    videos: [],
    materias: MATERIAS,
    turmas: TURMAS.map(([nome, nivel]) => ({
      nome,
      nivel,
      aulas: AULAS.map((a) => ({ ...a })),
      materias: (nivel === "Ensino Médio" ? GRADE_MEDIO : GRADE_FUNDAMENTAL).map(([m, n]) => ({
        nome: m, aulas: n, professor: "",
      })),
    })),
    pessoas,
    criadoEm: new Date().toISOString(),
  };

  Storage.salvarDado("escolas", [escola]);
  Storage.salvarContas(contas);

  window.TESTE = { escola, contas, senha: SENHA, turmas: TURMAS.map((t) => t[0]) };
})();

/* =========================================================
   TELA INICIAL DE TESTE
   Troca a tela de boas-vindas por uma lista de contas.
   ========================================================= */
PAGES.welcome = `
<section class="screen" id="screen-welcome">

  <h1 class="title-lg center">modo de teste</h1>
  <p class="subtitle center" id="teste-resumo"></p>

  <div class="hint hint-info">
    escolha uma conta para entrar direto, sem digitar senha. recarregar esta página apaga
    e recria tudo do zero. os dados de teste ficam separados dos do app normal.
  </div>

  <div class="teste-scroll" id="teste-lista"></div>
</section>
`;

function initWelcomeTeste() {
  // zera qualquer resto de navegação anterior
  state.mode = null;
  state.pendingRole = null;
  state.cadastroDados = null;
  state.credenciais = null;
  state.contaAtual = null;
  state.escolaAtual = null;
  Storage.limparSessao();

  const { escola, contas, senha, turmas } = window.TESTE;
  const alunos = contas.filter((c) => c.role.id === "aluno");
  const professores = contas.filter((c) => c.role.id === "professor");
  const gestao = contas.filter((c) => c.role.id === "gestao");
  const responsaveis = contas.filter((c) => c.role.id === "responsaveis");

  document.getElementById("teste-resumo").innerHTML =
    `<strong>${escaparTexto(escola.nome)}</strong> · ${turmas.length} turmas · ${alunos.length} alunos · ` +
    `${professores.length} professores · ${gestao.length} gestão · ${responsaveis.length} responsável`;

  const cpfBonito = (c) => Escola.formatarCpf(c.cpf);
  const botaoConta = (c, texto, detalhe) =>
    `<button class="nav-btn nav-blue teste-conta" data-entrar="${c.cpf}|${c.role.id}">
       <span class="nav-label">${escaparTexto(texto)}<br><small>${detalhe}</small></span>
       <span class="nav-arrow">›</span>
     </button>`;

  const lista = document.getElementById("teste-lista");

  function desenharAlunos(turma) {
    document.getElementById("teste-alunos").innerHTML = alunos
      .filter((a) => a.turma === turma)
      .map((a, i) => `<button class="btn-ghost teste-aluno" data-entrar="${a.cpf}|aluno">${i + 1}. ${escaparTexto(a.username)}</button>`)
      .join("");
  }

  lista.innerHTML = `
    <p class="et-nivel">escola</p>
    <button class="nav-btn nav-yellow teste-conta" data-escola="${escola.id}">
      <span class="nav-label">painel da escola<br><small>login ${escola.login} · senha ${escola.senha}</small></span>
      <span class="nav-arrow">›</span>
    </button>

    <p class="et-nivel">gestão</p>
    ${gestao.map((c) => botaoConta(c, c.username, cpfBonito(c))).join("")}

    <p class="et-nivel">responsável</p>
    ${responsaveis.map((c) => botaoConta(c, c.username, cpfBonito(c))).join("")}

    <p class="et-nivel">professores (${professores.length})</p>
    ${professores
      .map((c) => {
        const pessoa = escola.pessoas.find((p) => p.cpf === c.cpf && p.perfil === "professor");
        return botaoConta(c, c.username, escaparTexto(pessoa.materias.join(", ")));
      })
      .join("")}

    <p class="et-nivel">alunos</p>
    <div class="select-wrap"><select class="input" id="teste-turma" aria-label="turma">
      ${turmas.map((t) => `<option>${escaparTexto(t)}</option>`).join("")}
    </select></div>
    <div class="teste-alunos" id="teste-alunos"></div>

    <p class="et-nivel">atalhos</p>
    <button class="btn-ghost" id="teste-gerar">gerar e salvar o horário agora</button>
    <p class="muted" id="teste-gerar-info"></p>
    <p class="muted">senha de todas as contas: <strong>${senha}</strong></p>`;

  desenharAlunos(turmas[0]);
  document.getElementById("teste-turma").addEventListener("change", (e) => desenharAlunos(e.target.value));

  lista.addEventListener("click", (e) => {
    const escolaBtn = e.target.closest("[data-escola]");
    if (escolaBtn) {
      state.escolaAtual = escolaBtn.dataset.escola;
      Router.navigate("escola-painel");
      return;
    }
    const entrar = e.target.closest("[data-entrar]");
    if (entrar) {
      const [cpf, perfil] = entrar.dataset.entrar.split("|");
      state.contaAtual = contas.find((c) => c.cpf === cpf && c.role.id === perfil);
      Router.navigate("dashboard");
      return;
    }
    if (e.target.closest("#teste-gerar")) {
      const resultado = Horario.gerar(escola.id);
      Horario.salvarHorario(escola.id, resultado);
      document.getElementById("teste-gerar-info").textContent =
        `horário salvo: ${resultado.colocadas} de ${resultado.total} aulas colocadas.`;
    }
  });
}

window.AGENDA_INIT_WELCOME = initWelcomeTeste;

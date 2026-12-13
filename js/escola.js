/* =========================================================
   ESCOLA.JS
   ---------------------------------------------------------
   Regras e dados compartilhados entre as contas:

     - turmas (lista, alunos de cada turma, troca de turma)
     - eleição de representante de sala (chapa com vice, voto, prazo automático)
     - chat da sala (mensagens reais, uma lista por turma)
     - comunicados da escola (texto + anexos)

   Tudo é salvo no localStorage pelo módulo Storage. Como o
   localStorage é do navegador (e não de cada conta), duas
   contas diferentes no MESMO navegador enxergam os mesmos
   dados — é isso que faz o chat e os comunicados "conversarem"
   entre aluno, professor e gestão neste projeto de estudo.

   Uma turma é identificada por escola + nome da turma, porque
   "6º ano A" existe em várias escolas:

       chaveTurma("Colégio X", "6º ano A") → "Colégio X|6º ano A"
   ========================================================= */

const Escola = (() => {
  /* -------------------------------------------------------
     TURMAS
     ------------------------------------------------------- */
  const TURMAS_POR_NIVEL = {
    "Educação infantil": [
      "Infantil 1 A", "Infantil 1 B", "Infantil 2 A", "Infantil 2 B",
    ],
    "Fundamental I": [
      "1º ano A", "1º ano B", "2º ano A", "2º ano B", "3º ano A",
      "3º ano B", "4º ano A", "4º ano B", "5º ano A", "5º ano B",
    ],
    "Fundamental II": [
      "6º ano A", "6º ano B", "7º ano A", "7º ano B", "8º ano A",
      "8º ano B", "9º ano A", "9º ano B",
    ],
    "Ensino Médio": [
      "1ª série A", "1ª série B", "2ª série A", "2ª série B",
      "3ª série A", "3ª série B",
    ],
  };

  const MAX_ANEXO_BYTES = 1024 * 1024; // 1 MB por arquivo
  const MAX_ANEXOS = 3;

  function chaveTurma(escola, turma) {
    return `${escola}|${turma}`;
  }

  function novoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* -------------------------------------------------------
     ESCOLAS
     ---------------------------------------------------------
     Cada escola cadastrada tem:
       id, nome, estado (UF), cidade,
       login e senha (gerados pelo sistema),
       turmas[]  → { nome, nivel }   (a própria escola define)
       pessoas[] → { cpf, nome, perfil, turma }
                   perfil: aluno | professor | gestao | responsaveis

     A escola cadastra os CPFs. Quando a pessoa digita o CPF no
     "primeiro login", cria a senha e a conta é gerada com os
     dados que a escola informou.

     Nas contas, conta.escola guarda o ID da escola (a chave que
     identifica turmas, eleições e comunicados) e conta.escolaNome
     guarda o nome para exibir.
     ------------------------------------------------------- */
  const CHAVE_ESCOLAS = "escolas";
  const PERFIS = {
    aluno: "aluno",
    professor: "professor",
    gestao: "gestão",
    responsaveis: "responsável",
  };
  const NIVEIS = Object.keys(TURMAS_POR_NIVEL);

  // Mude para false se quiser aceitar qualquer número de 11 dígitos
  // como CPF (útil para testes). Com true, o dígito verificador conta.
  const VALIDAR_CPF = true;

  function soDigitos(texto) {
    return String(texto || "").replace(/\D/g, "");
  }

  function cpfValido(cpf) {
    if (cpf.length !== 11) return false;
    if (!VALIDAR_CPF) return true;
    if (/^(\d)\1{10}$/.test(cpf)) return false;
    for (const tamanho of [9, 10]) {
      let soma = 0;
      for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i);
      let digito = (soma * 10) % 11;
      if (digito === 10) digito = 0;
      if (digito !== Number(cpf[tamanho])) return false;
    }
    return true;
  }

  function formatarCpf(cpf) {
    return cpf.length === 11
      ? `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`
      : cpf;
  }

  function listarEscolas() {
    return Storage.lerDado(CHAVE_ESCOLAS, []);
  }

  function salvarEscolas(lista) {
    return Storage.salvarDado(CHAVE_ESCOLAS, lista);
  }

  function buscarEscola(id) {
    return listarEscolas().find((e) => e.id === id) || null;
  }

  /** Altera uma escola e salva. */
  function atualizarEscola(id, alterar) {
    const lista = listarEscolas();
    const escola = lista.find((e) => e.id === id);
    if (!escola) return false;
    alterar(escola);
    return salvarEscolas(lista);
  }

  /** Nome para mostrar: a chave pode ser o id de uma escola ou (contas antigas) o próprio nome. */
  function nomeDaEscola(chave) {
    const escola = buscarEscola(chave);
    return escola ? escola.nome : chave || "";
  }

  function gerarLogin() {
    const usados = listarEscolas().map((e) => e.login);
    let login;
    do {
      login = "esc" + String(Math.floor(10000 + Math.random() * 90000));
    } while (usados.includes(login));
    return login;
  }

  function gerarSenha() {
    const letras = "abcdefghjkmnpqrstuvwxyz23456789"; // sem 0/O, 1/l/i
    const sorteio = new Uint32Array(8);
    (window.crypto || { getRandomValues: (v) => v.map(() => Math.random() * 4e9) }).getRandomValues(sorteio);
    return Array.from(sorteio, (n) => letras[n % letras.length]).join("");
  }

  function cadastrarEscola({ nome, estado, cidade }) {
    nome = (nome || "").trim();
    cidade = (cidade || "").trim();
    if (nome.length < 3) return { ok: false, erro: "Informe o nome da escola." };
    if (!Brasil.ESTADOS.some((e) => e.uf === estado)) {
      return { ok: false, erro: "Escolha o estado." };
    }
    if (!cidade) return { ok: false, erro: "Escolha ou digite a cidade." };

    const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
    if (listarEscolas().some((e) => igual(e.nome, nome) && e.estado === estado && igual(e.cidade, cidade))) {
      return { ok: false, erro: "Essa escola já está cadastrada nessa cidade." };
    }

    const senha = gerarSenha();
    const escola = {
      id: "esc_" + novoId(),
      nome,
      estado,
      cidade,
      login: gerarLogin(),
      senha,
      turmas: [],
      pessoas: [],
      criadoEm: new Date().toISOString(),
    };
    const lista = listarEscolas();
    lista.push(escola);
    return salvarEscolas(lista)
      ? { ok: true, escola, senha }
      : { ok: false, erro: "Não foi possível salvar neste navegador." };
  }

  /** Login da escola. Devolve a escola ou null. */
  function entrarEscola(login, senha) {
    const alvo = String(login || "").trim().toLowerCase();
    return (
      listarEscolas().find((e) => e.login.toLowerCase() === alvo && e.senha === senha) || null
    );
  }

  function novaSenhaEscola(id) {
    const senha = gerarSenha();
    return atualizarEscola(id, (e) => (e.senha = senha)) ? senha : null;
  }

  function sessaoEscola() {
    return Storage.lerDado("sessao-escola", null);
  }

  function salvarSessaoEscola(id) {
    Storage.salvarDado("sessao-escola", id);
  }

  /* ---------- turmas da escola ---------- */

  /** Turmas definidas pela escola. (Contas antigas, sem escola cadastrada, usam a lista padrão.) */
  function turmasDaEscola(chave) {
    const escola = buscarEscola(chave);
    if (escola) return escola.turmas;
    return Object.entries(TURMAS_POR_NIVEL).flatMap(([nivel, lista]) =>
      lista.map((nome) => ({ nome, nivel }))
    );
  }

  /** [[nivel, [turmas...]], ...] — só os níveis que têm turma. */
  function turmasAgrupadas(chave) {
    const turmas = turmasDaEscola(chave);
    const extras = [...new Set(turmas.map((t) => t.nivel))].filter((n) => !NIVEIS.includes(n));
    return [...NIVEIS, ...extras]
      .map((nivel) => [nivel, turmas.filter((t) => t.nivel === nivel).map((t) => t.nome)])
      .filter(([, lista]) => lista.length > 0);
  }

  function nivelDaTurma(chave, nome) {
    const turma = turmasDaEscola(chave).find((t) => t.nome === nome);
    return turma ? turma.nivel : "";
  }

  function adicionarTurma(id, nivel, nome) {
    nome = (nome || "").trim();
    if (!NIVEIS.includes(nivel)) return { ok: false, erro: "Escolha o nível de ensino." };
    if (nome.length < 1 || nome.length > 40) return { ok: false, erro: "Informe o nome da turma (até 40 letras)." };
    const escola = buscarEscola(id);
    if (!escola) return { ok: false, erro: "Escola não encontrada." };
    if (escola.turmas.some((t) => t.nome.toLowerCase() === nome.toLowerCase())) {
      return { ok: false, erro: "Já existe uma turma com esse nome." };
    }
    atualizarEscola(id, (e) => e.turmas.push({ nome, nivel, aulas: [], materias: [] }));
    return { ok: true };
  }

  /** Adiciona as turmas "A" e "B" padrão de um nível (as que faltarem). */
  function adicionarTurmasPadrao(id, nivel) {
    let adicionadas = 0;
    atualizarEscola(id, (e) => {
      TURMAS_POR_NIVEL[nivel].forEach((nome) => {
        if (!e.turmas.some((t) => t.nome.toLowerCase() === nome.toLowerCase())) {
          e.turmas.push({ nome, nivel, aulas: [], materias: [] });
          adicionadas += 1;
        }
      });
    });
    return adicionadas;
  }

  function removerTurma(id, nome) {
    const ocupantes = alunosDaTurma(id, nome).length;
    if (ocupantes > 0) {
      return {
        ok: false,
        erro: `${ocupantes} aluno(s) ainda estão nessa turma. Mude-os de turma antes de apagar.`,
      };
    }
    atualizarEscola(id, (e) => (e.turmas = e.turmas.filter((t) => t.nome !== nome)));
    return { ok: true };
  }

  /* ---------- pessoas (CPFs cadastrados pela escola) ---------- */

  function pessoasDaEscola(id) {
    const escola = buscarEscola(id);
    return escola ? escola.pessoas : [];
  }

  function jaTemConta(cpf, perfil) {
    return Storage.contaExiste(cpf, perfil);
  }

  function adicionarPessoa(id, { cpf, nome, perfil, turma, nascimento }) {
    const lista = listarEscolas();
    const escola = lista.find((e) => e.id === id);
    if (!escola) return { ok: false, erro: "Escola não encontrada." };

    cpf = soDigitos(cpf);
    nome = (nome || "").trim();
    if (!cpfValido(cpf)) return { ok: false, erro: `CPF inválido: ${cpf || "vazio"}.` };
    if (nome.length < 2) return { ok: false, erro: "Informe o nome da pessoa." };
    if (!PERFIS[perfil]) return { ok: false, erro: "Escolha o perfil." };

    if (perfil === "aluno" && turma && !escola.turmas.some((t) => t.nome === turma)) {
      return { ok: false, erro: `A turma "${turma}" não existe nesta escola.` };
    }
    if (escola.pessoas.some((p) => p.cpf === cpf && p.perfil === perfil)) {
      return { ok: false, erro: `${formatarCpf(cpf)} já está cadastrado como ${PERFIS[perfil]}.` };
    }
    const emOutra = lista.some(
      (e) => e.id !== id && e.pessoas.some((p) => p.cpf === cpf && p.perfil === perfil)
    );
    if (emOutra) {
      return { ok: false, erro: `${formatarCpf(cpf)} já está vinculado a outra escola como ${PERFIS[perfil]}.` };
    }
    if (jaTemConta(cpf, perfil)) {
      return { ok: false, erro: `${formatarCpf(cpf)} já possui uma conta de ${PERFIS[perfil]}.` };
    }

    escola.pessoas.push({
      cpf,
      nome,
      perfil,
      turma: perfil === "aluno" ? turma || "" : "",
      ...(nascimento ? { nascimento } : {}),
    });
    return salvarEscolas(lista)
      ? { ok: true }
      : { ok: false, erro: "Não foi possível salvar neste navegador." };
  }

  /**
   * Cadastro em lote. Uma pessoa por linha:  CPF; nome; turma(opcional)
   * (aceita ; , ou tab como separador).
   */
  function adicionarEmLote(id, perfil, texto) {
    const resultado = { adicionadas: 0, erros: [] };
    String(texto || "")
      .split(/\r?\n/)
      .forEach((linha, i) => {
        if (!linha.trim()) return;
        const [cpf, nome, turma, nascimento] = linha.split(/[;\t,]/).map((x) => x.trim());
        const r = adicionarPessoa(id, { cpf, nome, perfil, turma, nascimento });
        if (r.ok) resultado.adicionadas += 1;
        else resultado.erros.push(`linha ${i + 1}: ${r.erro}`);
      });
    return resultado;
  }

  function removerPessoa(id, cpf, perfil) {
    const pessoa = pessoasDaEscola(id).find((p) => p.cpf === cpf && p.perfil === perfil);
    if (!pessoa) return false;
    if (perfil === "aluno" && pessoa.turma) removerAlunoDaEleicao(id, pessoa.turma, cpf);
    atualizarEscola(id, (e) => {
      e.pessoas = e.pessoas.filter((p) => !(p.cpf === cpf && p.perfil === perfil));
      if (perfil === "aluno" && e.notas) delete e.notas[cpf]; // as notas dele saem junto
    });
    if (perfil === "professor") {
      // as matérias das turmas que eram dele voltam para "qualquer professor"
      atualizarEscola(id, (e) =>
        e.turmas.forEach((t) =>
          (t.materias || []).forEach((m) => {
            if (m.professor === cpf) m.professor = "";
          })
        )
      );
    }
    Storage.removerConta(cpf, perfil); // some também o acesso, se já existia
    return true;
  }

  /* ---------- primeiro login ---------- */

  /** Cadastros desse CPF que ainda não criaram senha. */
  function pendenciasPorCpf(cpf) {
    const achados = [];
    listarEscolas().forEach((escola) =>
      escola.pessoas.forEach((pessoa) => {
        if (pessoa.cpf === cpf && !jaTemConta(pessoa.cpf, pessoa.perfil)) {
          achados.push({ escola, pessoa });
        }
      })
    );
    return achados;
  }

  /** O CPF está cadastrado em alguma escola mas já tem senha? */
  function cpfJaAtivado(cpf) {
    return listarEscolas().some((e) =>
      e.pessoas.some((p) => p.cpf === cpf && jaTemConta(p.cpf, p.perfil))
    );
  }

  function concluirPrimeiroLogin({ escolaId, cpf, perfil, senha, nascimento }) {
    const escola = buscarEscola(escolaId);
    const pessoa = escola && escola.pessoas.find((p) => p.cpf === cpf && p.perfil === perfil);
    if (!pessoa) return { ok: false, erro: "Cadastro não encontrado." };
    if (jaTemConta(cpf, perfil)) return { ok: false, erro: "Esse acesso já foi criado. Use o login." };
    if (!senha || senha.length < 4) return { ok: false, erro: "A senha precisa ter pelo menos 4 caracteres." };

    const conta = {
      role: ROLES[perfil],
      username: pessoa.nome,
      cpf,
      senha,
      nascimento: nascimento || pessoa.nascimento || "",
      estado: Brasil.nomeDoEstado(escola.estado),
      cidade: escola.cidade,
      escola: escola.id,
      escolaNome: escola.nome,
      escolaridade: perfil === "aluno" ? nivelDaTurma(escola.id, pessoa.turma) : "",
      ...(perfil === "aluno" ? { turma: pessoa.turma || "" } : {}),
      criadoEm: new Date().toISOString(),
    };
    return Storage.salvarConta(conta)
      ? { ok: true, conta }
      : { ok: false, erro: "Não foi possível salvar neste navegador." };
  }

  /* -------------------------------------------------------
     ALUNOS E TURMAS
     ------------------------------------------------------- */

  /** Alunos da escola (a lista vem dos CPFs cadastrados, tenham entrado ou não). */
  function alunosDaEscola(chave) {
    const escola = buscarEscola(chave);
    if (!escola) {
      // contas antigas, de antes do cadastro de escolas
      return Storage.listarContas().filter((c) => c.role.id === "aluno" && c.escola === chave);
    }
    return escola.pessoas
      .filter((p) => p.perfil === "aluno")
      .map((p) => ({
        cpf: p.cpf,
        username: p.nome,
        role: { id: "aluno" },
        escola: chave,
        turma: p.turma || "",
        escolaridade: nivelDaTurma(chave, p.turma),
        pendente: !jaTemConta(p.cpf, "aluno"),
      }));
  }

  function alunosDaTurma(chave, turma) {
    return alunosDaEscola(chave).filter((a) => a.turma === turma);
  }

  /** Conta atualizada (relê do armazenamento, para pegar mudanças
   *  feitas por outra conta, como a troca de turma). */
  function contaAtualizada(conta) {
    if (!conta) return null;
    return (
      Storage.listarContas().find(
        (c) => c.cpf === conta.cpf && c.role.id === conta.role.id
      ) || conta
    );
  }

  /**
   * Troca a turma de um aluno (usado pela escola e pela gestão).
   * Tira o aluno de chapas e votos da turma antiga, para a
   * eleição de lá não ficar com alguém que já saiu.
   */
  function trocarTurmaDoAluno(chave, cpf, novaTurma) {
    novaTurma = novaTurma || "";
    const escola = buscarEscola(chave);
    let turmaAntiga;

    if (escola) {
      const pessoa = escola.pessoas.find((p) => p.cpf === cpf && p.perfil === "aluno");
      if (!pessoa) return false;
      if (novaTurma && !escola.turmas.some((t) => t.nome === novaTurma)) return false;
      turmaAntiga = pessoa.turma || "";
      if (turmaAntiga === novaTurma) return true;
      if (turmaAntiga) removerAlunoDaEleicao(chave, turmaAntiga, cpf);
      atualizarEscola(chave, (e) => {
        e.pessoas.find((p) => p.cpf === cpf && p.perfil === "aluno").turma = novaTurma;
      });
    }

    // a conta (se o aluno já fez o primeiro login) acompanha
    const contas = Storage.listarContas();
    const conta = contas.find((c) => c.cpf === cpf && c.role.id === "aluno");
    if (conta) {
      if (!escola) {
        turmaAntiga = conta.turma || "";
        if (turmaAntiga === novaTurma) return true;
        if (turmaAntiga) removerAlunoDaEleicao(conta.escola, turmaAntiga, cpf);
      }
      conta.turma = novaTurma;
      conta.escolaridade = nivelDaTurma(conta.escola, novaTurma) || conta.escolaridade;
      return Storage.salvarConta(conta);
    }
    return Boolean(escola);
  }

  /* -------------------------------------------------------
     ELEIÇÃO DE REPRESENTANTE
     ---------------------------------------------------------
     status:
       "inscricao"  → alunos montam chapas (candidato + vice)
       "votacao"    → alunos votam (1 voto por aluno)
       "encerrada"  → o mais votado é o representante

     Quem muda de fase é a gestão. Enquanto a gestão não mexer,
     a turma fica em "inscricao".
     ------------------------------------------------------- */
  function eleicaoVazia() {
    return { status: "inscricao", chapas: [], votos: {}, vencedor: null };
  }

  /** Lê do armazenamento, sem aplicar o prazo. */
  function lerBruta(escola, turma) {
    const chave = `eleicao:${chaveTurma(escola, turma)}`;
    return Storage.lerDado(chave, null) || eleicaoVazia();
  }

  function prazoVenceu(eleicao) {
    return Boolean(
      eleicao.status === "votacao" &&
        eleicao.prazo &&
        Date.now() >= new Date(eleicao.prazo).getTime()
    );
  }

  /**
   * Lê a eleição. Se a votação tem prazo e ele já passou, tenta
   * encerrar e apurar sozinha. Se houver empate ou ninguém votou,
   * continua aberta (a tela avisa a gestão com prazoVenceu).
   */
  function lerEleicao(escola, turma) {
    let eleicao = lerBruta(escola, turma);
    if (prazoVenceu(eleicao)) {
      encerrarVotacao(escola, turma);
      eleicao = lerBruta(escola, turma);
    }
    return eleicao;
  }

  function salvarEleicao(escola, turma, eleicao) {
    const chave = `eleicao:${chaveTurma(escola, turma)}`;
    return Storage.salvarDado(chave, eleicao);
  }

  function chapaDoAluno(eleicao, cpf) {
    return (
      eleicao.chapas.find((c) => c.candCpf === cpf || c.viceCpf === cpf) ||
      null
    );
  }

  function contarVotos(eleicao) {
    const total = {};
    eleicao.chapas.forEach((c) => (total[c.id] = 0));
    Object.values(eleicao.votos).forEach((id) => {
      if (id in total) total[id] += 1;
    });
    return total;
  }

  /** Candidato e vice precisam ser alunos da turma. */
  function inscreverChapa(escola, turma, candidato, vice) {
    if (!vice) return { ok: false, erro: "Escolha o seu vice." };

    const eleicao = lerEleicao(escola, turma);
    if (eleicao.status !== "inscricao") {
      return { ok: false, erro: "As inscrições desta turma não estão abertas." };
    }
    if (candidato.cpf === vice.cpf) {
      return { ok: false, erro: "O vice precisa ser outro aluno." };
    }

    const colegas = alunosDaTurma(escola, turma).map((a) => a.cpf);
    if (!colegas.includes(candidato.cpf) || !colegas.includes(vice.cpf)) {
      return { ok: false, erro: "Candidato e vice precisam ser da mesma turma." };
    }
    if (chapaDoAluno(eleicao, candidato.cpf)) {
      return { ok: false, erro: "Você já faz parte de uma chapa." };
    }
    if (chapaDoAluno(eleicao, vice.cpf)) {
      return { ok: false, erro: `${vice.username} já faz parte de outra chapa.` };
    }

    eleicao.chapas.push({
      id: novoId(),
      candCpf: candidato.cpf,
      candNome: candidato.username,
      viceCpf: vice.cpf,
      viceNome: vice.username,
    });
    return salvarEleicao(escola, turma, eleicao)
      ? { ok: true }
      : { ok: false, erro: "Não foi possível salvar." };
  }

  function cancelarChapa(escola, turma, chapaId) {
    const eleicao = lerEleicao(escola, turma);
    eleicao.chapas = eleicao.chapas.filter((c) => c.id !== chapaId);
    Object.keys(eleicao.votos).forEach((cpf) => {
      if (eleicao.votos[cpf] === chapaId) delete eleicao.votos[cpf];
    });
    if (eleicao.vencedor === chapaId) {
      eleicao.vencedor = null;
      eleicao.status = eleicao.chapas.length ? "votacao" : "inscricao";
    }
    return salvarEleicao(escola, turma, eleicao);
  }

  function votar(escola, turma, eleitorCpf, chapaId) {
    const eleicao = lerEleicao(escola, turma);
    if (eleicao.status !== "votacao") {
      return { ok: false, erro: "A votação não está aberta." };
    }
    const ehDaTurma = alunosDaTurma(escola, turma).some((a) => a.cpf === eleitorCpf);
    if (!ehDaTurma) {
      return { ok: false, erro: "Só alunos da turma podem votar." };
    }
    if (!eleicao.chapas.some((c) => c.id === chapaId)) {
      return { ok: false, erro: "Chapa não encontrada." };
    }
    eleicao.votos[eleitorCpf] = chapaId; // votar de novo troca o voto
    return salvarEleicao(escola, turma, eleicao)
      ? { ok: true }
      : { ok: false, erro: "Não foi possível salvar o voto." };
  }

  /** Gestão: abre a votação. */
  function abrirVotacao(escola, turma, prazoIso) {
    const eleicao = lerEleicao(escola, turma);
    if (eleicao.status !== "inscricao") {
      return { ok: false, erro: "A votação já foi aberta." };
    }
    if (eleicao.chapas.length === 0) {
      return { ok: false, erro: "Ainda não há nenhuma chapa inscrita." };
    }
    if (prazoIso && new Date(prazoIso).getTime() <= Date.now()) {
      return { ok: false, erro: "O prazo precisa ser uma data futura." };
    }
    eleicao.status = "votacao";
    eleicao.votos = {};
    eleicao.prazo = prazoIso || null;
    salvarEleicao(escola, turma, eleicao);
    return { ok: true };
  }

  /** Gestão: define, troca ou remove (iso vazio) o prazo da votação. */
  function definirPrazo(escola, turma, prazoIso) {
    const eleicao = lerBruta(escola, turma);
    if (eleicao.status !== "votacao") {
      return { ok: false, erro: "A votação não está aberta." };
    }
    if (prazoIso && new Date(prazoIso).getTime() <= Date.now()) {
      return { ok: false, erro: "O prazo precisa ser uma data futura." };
    }
    eleicao.prazo = prazoIso || null;
    salvarEleicao(escola, turma, eleicao);
    return { ok: true };
  }

  /** Gestão: volta para as inscrições (zera os votos). */
  function reabrirInscricoes(escola, turma) {
    const eleicao = lerEleicao(escola, turma);
    if (eleicao.status !== "votacao") return { ok: false, erro: "Nada para reabrir." };
    eleicao.status = "inscricao";
    eleicao.votos = {};
    eleicao.prazo = null;
    salvarEleicao(escola, turma, eleicao);
    return { ok: true };
  }

  /** Gestão: encerra e apura. Empate ou zero votos não encerra. */
  function encerrarVotacao(escola, turma) {
    const eleicao = lerBruta(escola, turma);
    if (eleicao.status !== "votacao") {
      return { ok: false, erro: "A votação não está aberta." };
    }
    const total = contarVotos(eleicao);
    const maior = Math.max(0, ...Object.values(total));
    if (maior === 0) {
      return { ok: false, erro: "Ninguém votou ainda." };
    }
    const lideres = eleicao.chapas.filter((c) => total[c.id] === maior);
    if (lideres.length > 1) {
      const nomes = lideres.map((c) => c.candNome).join(" e ");
      return {
        ok: false,
        erro: `Empate entre ${nomes} (${maior} voto(s) cada). Peça para a turma votar de novo.`,
      };
    }
    eleicao.status = "encerrada";
    eleicao.prazo = null;
    eleicao.vencedor = lideres[0].id;
    salvarEleicao(escola, turma, eleicao);
    return { ok: true };
  }

  /** Gestão: apaga tudo e começa uma eleição nova. */
  function reiniciarEleicao(escola, turma) {
    return salvarEleicao(escola, turma, eleicaoVazia());
  }

  /**
   * Tira um aluno de uma eleição (mudou de turma): remove o voto
   * dele e as chapas em que ele estava. Se era a chapa vencedora,
   * o cargo fica vago e a votação reabre entre as chapas que sobraram.
   */
  function removerAlunoDaEleicao(escola, turma, cpf) {
    const eleicao = lerEleicao(escola, turma);
    delete eleicao.votos[cpf];

    const afetadas = eleicao.chapas.filter(
      (c) => c.candCpf === cpf || c.viceCpf === cpf
    );
    afetadas.forEach((c) => {
      eleicao.chapas = eleicao.chapas.filter((x) => x.id !== c.id);
      Object.keys(eleicao.votos).forEach((v) => {
        if (eleicao.votos[v] === c.id) delete eleicao.votos[v];
      });
      if (eleicao.vencedor === c.id) {
        eleicao.vencedor = null;
        eleicao.status = eleicao.chapas.length ? "votacao" : "inscricao";
      }
    });
    salvarEleicao(escola, turma, eleicao);
  }

  /** { representante, vice } da turma, ou null se ainda não há. */
  function representanteDaTurma(escola, turma) {
    if (!escola || !turma) return null;
    const eleicao = lerEleicao(escola, turma);
    if (eleicao.status !== "encerrada" || !eleicao.vencedor) return null;
    const chapa = eleicao.chapas.find((c) => c.id === eleicao.vencedor);
    if (!chapa) return null;
    return {
      representante: { cpf: chapa.candCpf, nome: chapa.candNome },
      vice: { cpf: chapa.viceCpf, nome: chapa.viceNome },
    };
  }

  /** "representante", "vice" ou null — o cargo do aluno na sala. */
  function cargoNaSala(conta) {
    if (!conta || conta.role.id !== "aluno" || !conta.turma) return null;
    const rep = representanteDaTurma(conta.escola, conta.turma);
    if (!rep) return null;
    if (rep.representante.cpf === conta.cpf) return "representante";
    if (rep.vice.cpf === conta.cpf) return "vice";
    return null;
  }

  /* -------------------------------------------------------
     CHAT DA SALA
     Uma lista de mensagens por turma, compartilhada entre
     todos os alunos dela. Começa VAZIA (sem mensagens de exemplo).
     ------------------------------------------------------- */
  function chaveChat(conta) {
    return `chat-sala:${chaveTurma(conta.escola, conta.turma)}`;
  }

  function lerChatSala(conta) {
    return Storage.lerDado(chaveChat(conta), []);
  }

  function enviarChatSala(conta, texto) {
    const lista = lerChatSala(conta);
    lista.push({
      id: novoId(),
      cpf: conta.cpf,
      nome: conta.username,
      texto,
      em: new Date().toISOString(),
    });
    // guarda só as últimas 300 para não encher o armazenamento
    return Storage.salvarDado(chaveChat(conta), lista.slice(-300));
  }

  /* -------------------------------------------------------
     COMUNICADOS DA ESCOLA
     ---------------------------------------------------------
     { id, alvo, texto, anexos[], autor{cpf,nome,perfil,turma}, em }
       alvo = "todas"  → a escola inteira
       alvo = "6º ano A" → só aquela turma
     Quem pode publicar:
       gestão e professor → escola toda ou qualquer turma
       representante      → só a própria turma
     ------------------------------------------------------- */
  function chaveComunicados(escola) {
    return `comunicados:${escola}`;
  }

  function podePublicarComunicado(conta) {
    if (!conta) return false;
    if (conta.role.id === "gestao" || conta.role.id === "professor") return true;
    return cargoNaSala(conta) !== null; // representante ou vice
  }

  /** Comunicados que a conta enxerga (mais novos por último). */
  function listarComunicados(conta) {
    const todos = Storage.lerDado(chaveComunicados(conta.escola), []);
    if (conta.role.id === "aluno") {
      return todos.filter((c) => c.alvo === "todas" || c.alvo === conta.turma);
    }
    return todos; // professor e gestão veem tudo da escola
  }

  /* "Novo": desde a última vez que a conta abriu a tela de comunicados. */
  function chaveLidos(conta) {
    return `lidos-comunicados:${conta.role.id}:${conta.cpf}`;
  }

  function ultimaVisitaComunicados(conta) {
    return Storage.lerDado(chaveLidos(conta), 0);
  }

  function marcarComunicadosLidos(conta) {
    Storage.salvarDado(chaveLidos(conta), Date.now());
  }

  /** Quantos comunicados de outras pessoas chegaram depois da última visita. */
  function contarComunicadosNovos(conta) {
    const desde = ultimaVisitaComunicados(conta);
    return listarComunicados(conta).filter(
      (c) => c.autor.cpf !== conta.cpf && new Date(c.em).getTime() > desde
    ).length;
  }

  /** Só o que veio de gestão e professores (usado no chat de superiores). */
  function listarDosSuperiores(conta) {
    return listarComunicados(conta).filter(
      (c) => c.autor.perfil === "gestao" || c.autor.perfil === "professor"
    );
  }

  function publicarComunicado(conta, { alvo, texto, anexos }) {
    if (!podePublicarComunicado(conta)) {
      return { ok: false, erro: "Você não tem permissão para publicar comunicados." };
    }
    texto = (texto || "").trim();
    anexos = anexos || [];
    if (!texto && anexos.length === 0) {
      return { ok: false, erro: "Escreva uma mensagem ou anexe um arquivo." };
    }

    // Representante e vice só falam com a própria turma
    const ehRep = conta.role.id === "aluno";
    if (ehRep) alvo = conta.turma;
    if (!alvo) alvo = "todas";

    const lista = Storage.lerDado(chaveComunicados(conta.escola), []);
    lista.push({
      id: novoId(),
      alvo,
      texto,
      anexos,
      autor: {
        cpf: conta.cpf,
        nome: conta.username,
        perfil: ehRep ? cargoNaSala(conta) : conta.role.id,
        turma: ehRep ? conta.turma : "",
      },
      em: new Date().toISOString(),
    });

    return Storage.salvarDado(chaveComunicados(conta.escola), lista)
      ? { ok: true }
      : {
          ok: false,
          erro: "O navegador não tem mais espaço. Tente anexos menores ou apague comunicados antigos.",
        };
  }

  /** Autor apaga o próprio comunicado; a gestão apaga qualquer um. */
  function apagarComunicado(conta, id) {
    const lista = Storage.lerDado(chaveComunicados(conta.escola), []);
    const alvo = lista.find((c) => c.id === id);
    if (!alvo) return false;
    const ehAutor = alvo.autor.cpf === conta.cpf;
    if (!ehAutor && conta.role.id !== "gestao") return false;
    return Storage.salvarDado(
      chaveComunicados(conta.escola),
      lista.filter((c) => c.id !== id)
    );
  }

  /** Lê um arquivo escolhido pelo usuário e devolve {nome,tipo,tamanho,dados}. */
  function lerAnexo(arquivo) {
    return new Promise((resolve, reject) => {
      if (arquivo.size > MAX_ANEXO_BYTES) {
        reject(new Error(`"${arquivo.name}" passa de 1 MB.`));
        return;
      }
      const leitor = new FileReader();
      leitor.onload = () =>
        resolve({
          nome: arquivo.name,
          tipo: arquivo.type || "application/octet-stream",
          tamanho: arquivo.size,
          dados: leitor.result, // data URL
        });
      leitor.onerror = () => reject(new Error(`Não consegui ler "${arquivo.name}".`));
      leitor.readAsDataURL(arquivo);
    });
  }

  return {
    MAX_ANEXOS,
    NIVEIS,
    PERFIS,
    soDigitos,
    cpfValido,
    formatarCpf,
    listarEscolas,
    buscarEscola,
    atualizarEscola,
    nomeDaEscola,
    cadastrarEscola,
    entrarEscola,
    novaSenhaEscola,
    sessaoEscola,
    salvarSessaoEscola,
    turmasDaEscola,
    turmasAgrupadas,
    adicionarTurma,
    adicionarTurmasPadrao,
    removerTurma,
    pessoasDaEscola,
    jaTemConta,
    adicionarPessoa,
    adicionarEmLote,
    removerPessoa,
    pendenciasPorCpf,
    cpfJaAtivado,
    concluirPrimeiroLogin,
    alunosDaEscola,
    alunosDaTurma,
    contaAtualizada,
    trocarTurmaDoAluno,
    lerEleicao,
    chapaDoAluno,
    contarVotos,
    inscreverChapa,
    cancelarChapa,
    votar,
    abrirVotacao,
    reabrirInscricoes,
    encerrarVotacao,
    reiniciarEleicao,
    representanteDaTurma,
    cargoNaSala,
    prazoVenceu,
    definirPrazo,
    ultimaVisitaComunicados,
    marcarComunicadosLidos,
    contarComunicadosNovos,
    lerChatSala,
    enviarChatSala,
    podePublicarComunicado,
    listarComunicados,
    listarDosSuperiores,
    publicarComunicado,
    apagarComunicado,
    lerAnexo,
  };
})();

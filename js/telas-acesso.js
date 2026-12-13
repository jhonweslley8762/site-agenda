/* =========================================================
   TELAS-ACESSO.JS
   ---------------------------------------------------------
   Lógica das telas ligadas a escolas e ao primeiro acesso:

     escola-cadastro / escola-credenciais / escola-login
     primeiro-login
     escola-painel / escola-turmas / escola-pessoas
     gestao-escola

   As regras (cadastro, CPFs, turmas) ficam em js/escola.js e a
   lista de estados/cidades em js/brasil.js.
   ========================================================= */

/** Escola logada (sessão em memória ou "manter conectado"). */
function escolaDaSessao() {
  const id = state.escolaAtual || Escola.sessaoEscola();
  return id ? Escola.buscarEscola(id) : null;
}

/** Copia o texto de um elemento (os botões com data-copiar="id"). */
function ligarBotoesCopiar() {
  document.querySelectorAll("[data-copiar]").forEach((botao) => {
    botao.addEventListener("click", async () => {
      const texto = document.getElementById(botao.dataset.copiar).textContent;
      const original = botao.textContent;
      try {
        await navigator.clipboard.writeText(texto);
        botao.textContent = "copiado!";
      } catch (erro) {
        // sem permissão de área de transferência: seleciona o texto
        const alvo = document.getElementById(botao.dataset.copiar);
        const faixa = document.createRange();
        faixa.selectNodeContents(alvo);
        const selecao = window.getSelection();
        selecao.removeAllRanges();
        selecao.addRange(faixa);
        botao.textContent = "selecionado";
      }
      setTimeout(() => (botao.textContent = original), 1500);
    });
  });
}

/* =========================================================
   CADASTRAR ESCOLA
   ========================================================= */
function initEscolaCadastro() {
  document.getElementById("btn-ec-back").addEventListener("click", () => Router.back());

  const lerCidade = Brasil.ligarEstadoCidade(
    document.getElementById("ec-estado"),
    document.getElementById("ec-cidade"),
    document.getElementById("ec-cidade-texto"),
    document.getElementById("ec-aviso")
  );
  const erroEl = document.getElementById("ec-erro");

  document.getElementById("btn-ec-cadastrar").addEventListener("click", () => {
    const resposta = Escola.cadastrarEscola({
      nome: document.getElementById("ec-nome").value,
      estado: document.getElementById("ec-estado").value,
      cidade: lerCidade(),
    });
    if (!resposta.ok) {
      showError(erroEl, resposta.erro);
      return;
    }
    erroEl.hidden = true;
    state.credenciais = { escola: resposta.escola, senha: resposta.senha };
    Router.navigate("escola-credenciais");
  });
}

function initEscolaCredenciais() {
  const { escola, senha } = state.credenciais;
  document.getElementById("cred-nome").textContent =
    `${escola.nome} — ${escola.cidade}/${escola.estado}`;
  document.getElementById("cred-login").textContent = escola.login;
  document.getElementById("cred-senha").textContent = senha;
  ligarBotoesCopiar();

  document.getElementById("btn-cred-entrar").addEventListener("click", () => {
    state.escolaAtual = escola.id;
    state.credenciais = null; // a senha não fica mais na memória
    Router.navigate("escola-painel");
  });
}

/* =========================================================
   LOGIN DA ESCOLA
   ========================================================= */
function initEscolaLogin() {
  document.getElementById("btn-el-back").addEventListener("click", () => Router.back());

  const erroEl = document.getElementById("el-erro");

  function entrar() {
    const login = document.getElementById("el-login").value;
    const senha = document.getElementById("el-senha").value;
    if (!login.trim() || !senha) {
      showError(erroEl, "Preencha o login e a senha da escola.");
      return;
    }
    const escola = Escola.entrarEscola(login, senha);
    if (!escola) {
      showError(erroEl, "Login ou senha da escola incorretos.");
      return;
    }
    erroEl.hidden = true;
    Escola.salvarSessaoEscola(document.getElementById("el-lembrar").checked ? escola.id : null);
    state.escolaAtual = escola.id;
    Router.navigate("escola-painel");
  }

  document.getElementById("btn-el-entrar").addEventListener("click", entrar);
  document.querySelectorAll("#el-box .input").forEach((campo) =>
    campo.addEventListener("keydown", (e) => e.key === "Enter" && entrar())
  );
}

/* =========================================================
   PRIMEIRO LOGIN (CPF → criar senha)
   ========================================================= */
function initPrimeiroLogin() {
  document.getElementById("btn-pl-back").addEventListener("click", () => Router.back());

  const passos = {
    cpf: document.getElementById("pl-passo-cpf"),
    escolha: document.getElementById("pl-passo-escolha"),
    senha: document.getElementById("pl-passo-senha"),
  };
  function mostrar(qual) {
    Object.entries(passos).forEach(([nome, el]) => (el.hidden = nome !== qual));
  }

  let cpf = "";
  let alvo = null; // { escola, pessoa }

  function abrirPassoSenha(escolhido) {
    alvo = escolhido;
    const { escola, pessoa } = alvo;
    document.getElementById("pl-nome").textContent = pessoa.nome;
    document.getElementById("pl-nascimento").value = pessoa.nascimento || "";
    document.getElementById("pl-detalhe").textContent =
      `${Escola.PERFIS[pessoa.perfil]} · ${escola.nome}` +
      (pessoa.turma ? ` · ${pessoa.turma}` : "");
    mostrar("senha");
  }

  // ---- passo 1: CPF ----
  const erroCpf = document.getElementById("pl-erro-cpf");
  function continuarCpf() {
    cpf = Escola.soDigitos(document.getElementById("pl-cpf").value);
    if (!Escola.cpfValido(cpf)) {
      showError(erroCpf, "CPF inválido. Confira os 11 números.");
      return;
    }
    const pendencias = Escola.pendenciasPorCpf(cpf);
    if (pendencias.length === 0) {
      showError(
        erroCpf,
        Escola.cpfJaAtivado(cpf)
          ? "Esse CPF já criou a senha. Use o login com usuário e senha."
          : "CPF não encontrado. Peça para a escola cadastrar o seu CPF."
      );
      return;
    }
    erroCpf.hidden = true;

    if (pendencias.length === 1) {
      abrirPassoSenha(pendencias[0]);
      return;
    }
    document.getElementById("pl-opcoes").innerHTML = pendencias
      .map(
        (p, i) =>
          `<button class="btn btn-blue" data-opcao="${i}">${Escola.PERFIS[p.pessoa.perfil]} · ${escaparTexto(p.escola.nome)}</button>`
      )
      .join("");
    document.getElementById("pl-opcoes").onclick = (e) => {
      const botao = e.target.closest("[data-opcao]");
      if (botao) abrirPassoSenha(pendencias[Number(botao.dataset.opcao)]);
    };
    mostrar("escolha");
  }
  document.getElementById("btn-pl-cpf").addEventListener("click", continuarCpf);
  document.getElementById("pl-cpf").addEventListener("keydown", (e) => e.key === "Enter" && continuarCpf());

  // ---- passo 2: senha ----
  const erroSenha = document.getElementById("pl-erro-senha");
  document.getElementById("btn-pl-criar").addEventListener("click", () => {
    const senha = document.getElementById("pl-senha").value;
    const confirmar = document.getElementById("pl-confirmar").value;
    if (senha !== confirmar) {
      showError(erroSenha, "As senhas não coincidem.");
      return;
    }
    const resposta = Escola.concluirPrimeiroLogin({
      escolaId: alvo.escola.id,
      cpf,
      perfil: alvo.pessoa.perfil,
      senha,
      nascimento: document.getElementById("pl-nascimento").value,
    });
    if (!resposta.ok) {
      showError(erroSenha, resposta.erro);
      return;
    }
    erroSenha.hidden = true;

    // vai para o login do perfil, com o CPF já preenchido
    state.pendingRole = ROLES[alvo.pessoa.perfil];
    state.cadastroDados = { cpf };
    state.justCreated = true;
    Router.navigate("login");
  });
}

/* =========================================================
   PAINEL DA ESCOLA
   ========================================================= */
function initEscolaPainel() {
  ligarMenu("ep-menu", "ep-aviso-inexistente");
  ligarBotoesCopiar();

  function desenhar() {
    const escola = escolaDaSessao();
    document.getElementById("ep-nome").textContent = escola.nome;
    document.getElementById("ep-local").textContent = `${escola.cidade} · ${escola.estado}`;
    document.getElementById("ep-login").textContent = escola.login;

    const contar = (perfil) => escola.pessoas.filter((p) => p.perfil === perfil).length;
    const pendentes = escola.pessoas.filter((p) => !Escola.jaTemConta(p.cpf, p.perfil)).length;
    const cartoes = [
      ["turmas", escola.turmas.length],
      ["alunos", contar("aluno")],
      ["professores", contar("professor")],
      ["gestão", contar("gestao")],
      ["responsáveis", contar("responsaveis")],
      ["aguardando 1º login", pendentes],
    ];
    document.getElementById("ep-resumo").innerHTML = cartoes
      .map(([rotulo, n]) => `<div class="data-card"><p class="data-label">${rotulo}</p><p class="data-value">${n}</p></div>`)
      .join("");
  }
  desenhar();
  state.refresh = desenhar;

  document.getElementById("ep-nova-senha").addEventListener("click", () => {
    if (!confirm("Gerar uma nova senha? A senha atual deixa de valer.")) return;
    const senha = Escola.novaSenhaEscola(escolaDaSessao().id);
    const aviso = document.getElementById("ep-senha-nova");
    aviso.textContent = `nova senha: ${senha} — anote agora, ela não aparece de novo.`;
    aviso.hidden = false;
  });

  document.getElementById("ep-sair").addEventListener("click", () => {
    Escola.salvarSessaoEscola(null);
    state.escolaAtual = null;
    Router.navigate("welcome");
  });
}

/* =========================================================
   TURMAS DA ESCOLA
   ========================================================= */
function initEscolaTurmas() {
  ligarNavegacao();

  const escolaId = escolaDaSessao().id;
  const erroEl = document.getElementById("et-erro");
  const nivelEl = document.getElementById("et-nivel");

  document.getElementById("et-escola").textContent = escolaDaSessao().nome;

  nivelEl.innerHTML =
    `<option value="" disabled selected>nível de ensino</option>` +
    Escola.NIVEIS.map((n) => `<option>${n}</option>`).join("");

  document.getElementById("et-padrao").innerHTML = Escola.NIVEIS.map(
    (n) => `<button class="ele-btn ele-btn-sec" data-padrao="${n}">+ ${n}</button>`
  ).join("");

  function desenhar() {
    const grupos = Escola.turmasAgrupadas(escolaId);
    const listaEl = document.getElementById("et-lista");

    if (grupos.length === 0) {
      listaEl.innerHTML = `<p class="lista-vazia">nenhuma turma cadastrada ainda.<br>adicione abaixo.</p>`;
      return;
    }
    listaEl.innerHTML = grupos
      .map(
        ([nivel, turmas]) => `
        <p class="et-nivel">${escaparTexto(nivel)}</p>
        ${turmas
          .map((t) => {
            const n = Escola.alunosDaTurma(escolaId, t).length;
            return `
            <div class="at-aluno">
              <div class="at-info"><strong>${escaparTexto(t)}</strong>
                <small>${n} aluno${n === 1 ? "" : "s"}</small></div>
              <button class="ele-btn" data-config="${escaparTexto(t)}">aulas e matérias</button>
              <button class="ele-btn ele-btn-sec" data-remover="${escaparTexto(t)}">apagar</button>
            </div>`;
          })
          .join("")}`
      )
      .join("");
  }

  document.getElementById("et-add").addEventListener("click", () => {
    const resposta = Escola.adicionarTurma(
      escolaId,
      nivelEl.value,
      document.getElementById("et-nome").value
    );
    if (!resposta.ok) {
      showError(erroEl, resposta.erro);
      return;
    }
    erroEl.hidden = true;
    document.getElementById("et-nome").value = "";
    desenhar();
  });

  document.getElementById("et-padrao").addEventListener("click", (e) => {
    const botao = e.target.closest("[data-padrao]");
    if (!botao) return;
    Escola.adicionarTurmasPadrao(escolaId, botao.dataset.padrao);
    erroEl.hidden = true;
    desenhar();
  });

  document.getElementById("et-lista").addEventListener("click", (e) => {
    const config = e.target.closest("[data-config]");
    if (config) {
      state.turmaEditando = config.dataset.config;
      Router.navigate("turma-grade");
      return;
    }
    const botao = e.target.closest("[data-remover]");
    if (!botao) return;
    if (!confirm(`Apagar a turma "${botao.dataset.remover}"?`)) return;
    const resposta = Escola.removerTurma(escolaId, botao.dataset.remover);
    if (!resposta.ok) showError(erroEl, resposta.erro);
    else erroEl.hidden = true;
    desenhar();
  });

  state.refresh = desenhar;
  desenhar();
}

/* =========================================================
   PESSOAS E CPFs
   ========================================================= */

/** <option>s de turma agrupadas por nível, com a turma atual marcada. */
function opcoesDeTurma(escolaId, turmaAtual) {
  return (
    `<option value="">— sem turma —</option>` +
    Escola.turmasAgrupadas(escolaId)
      .map(
        ([nivel, turmas]) =>
          `<optgroup label="${escaparTexto(nivel)}">${turmas
            .map((t) => `<option value="${escaparTexto(t)}" ${t === turmaAtual ? "selected" : ""}>${escaparTexto(t)}</option>`)
            .join("")}</optgroup>`
      )
      .join("")
  );
}

function initEscolaPessoas() {
  ligarNavegacao();

  const escolaId = escolaDaSessao().id;
  const filtroEl = document.getElementById("pp-filtro");
  const listaEl = document.getElementById("pp-lista");
  const avisoEl = document.getElementById("pp-aviso");
  const perfilEl = document.getElementById("pp-perfil");
  const turmaWrap = document.getElementById("pp-turma-wrap");
  const turmaEl = document.getElementById("pp-turma");

  const opcoesPerfil = Object.entries(Escola.PERFIS)
    .map(([id, rotulo]) => `<option value="${id}">${rotulo}</option>`)
    .join("");
  filtroEl.innerHTML = `<option value="">todos os perfis</option>` + opcoesPerfil;
  perfilEl.innerHTML = opcoesPerfil;
  document.getElementById("pp-lote-perfil").innerHTML = opcoesPerfil;
  turmaEl.innerHTML = opcoesDeTurma(escolaId, "");
  filtroEl.value = state.filtroPessoas || "";

  function atualizarCampoTurma() {
    turmaWrap.hidden = perfilEl.value !== "aluno";
  }
  perfilEl.addEventListener("change", atualizarCampoTurma);
  atualizarCampoTurma();

  function desenhar() {
    const filtro = filtroEl.value;
    const todas = Escola.pessoasDaEscola(escolaId);
    const pessoas = todas
      .filter((p) => !filtro || p.perfil === filtro)
      .sort((a, b) => a.perfil.localeCompare(b.perfil) || a.nome.localeCompare(b.nome, "pt-BR"));

    document.getElementById("pp-contagem").textContent = `${pessoas.length} de ${todas.length}`;

    if (pessoas.length === 0) {
      listaEl.innerHTML = `<p class="lista-vazia">nenhuma pessoa cadastrada${filtro ? " nesse perfil" : ""}.</p>`;
      return;
    }

    listaEl.innerHTML = pessoas
      .map((p) => {
        const ativo = Escola.jaTemConta(p.cpf, p.perfil);
        return `
        <div class="at-aluno at-quebra">
          <div class="at-info">
            <strong>${escaparTexto(p.nome)}</strong>
            <small>${Escola.formatarCpf(p.cpf)} · ${Escola.PERFIS[p.perfil]}
              <span class="st ${ativo ? "st-ok" : "st-pend"}">${ativo ? "já entrou" : "aguardando 1º login"}</span></small>
          </div>
          ${
            p.perfil === "aluno"
              ? `<div class="select-wrap at-select">
                   <select class="input" data-cpf="${p.cpf}" aria-label="turma de ${escaparTexto(p.nome)}">
                     ${opcoesDeTurma(escolaId, p.turma)}
                   </select>
                 </div>`
              : ""
          }
          <button class="ele-btn ele-btn-sec" data-remover="${p.cpf}|${p.perfil}">remover</button>
        </div>`;
      })
      .join("");
  }

  function avisar(texto) {
    avisoEl.textContent = texto;
    avisoEl.hidden = !texto;
  }

  filtroEl.addEventListener("change", () => {
    state.filtroPessoas = filtroEl.value;
    avisar("");
    desenhar();
  });

  // ---- consulta de CPF (nome e nascimento), se estiver ligada em config.js ----
  const cpfEl = document.getElementById("pp-cpf");
  const nomeEl = document.getElementById("pp-nome");
  const notaEl = document.getElementById("pp-cpf-nota");
  let nascimentoConsultado = "";

  if (CpfApi.ativa()) {
    mostrarAviso(notaEl, "ao digitar o CPF, o nome e a data de nascimento são buscados automaticamente.");
  }
  cpfEl.addEventListener("input", async () => {
    nascimentoConsultado = "";
    const cpf = Escola.soDigitos(cpfEl.value);
    if (!CpfApi.ativa() || !Escola.cpfValido(cpf)) return;
    mostrarAviso(notaEl, "buscando dados do CPF...");
    try {
      const dados = await CpfApi.consultar(cpf);
      if (Escola.soDigitos(cpfEl.value) !== cpf) return; // o CPF mudou enquanto buscava
      nomeEl.value = dados.nome;
      nascimentoConsultado = dados.nascimento;
      mostrarAviso(
        notaEl,
        dados.nascimento
          ? `encontrado: ${dados.nome}, nascimento ${dados.nascimento.split("-").reverse().join("/")}.`
          : `encontrado: ${dados.nome}.`
      );
    } catch (erro) {
      mostrarAviso(notaEl, `${erro.message} Digite o nome à mão.`);
    }
  });

  // ---- adicionar uma pessoa ----
  const erroEl = document.getElementById("pp-erro");
  document.getElementById("pp-add").addEventListener("click", () => {
    const perfil = perfilEl.value;
    const resposta = Escola.adicionarPessoa(escolaId, {
      cpf: document.getElementById("pp-cpf").value,
      nome: document.getElementById("pp-nome").value,
      perfil,
      turma: turmaEl.value,
      nascimento: nascimentoConsultado,
    });
    if (!resposta.ok) {
      showError(erroEl, resposta.erro);
      return;
    }
    erroEl.hidden = true;
    cpfEl.value = "";
    nomeEl.value = "";
    nascimentoConsultado = "";
    if (CpfApi.ativa()) mostrarAviso(notaEl, "ao digitar o CPF, o nome e a data de nascimento são buscados automaticamente.");
    else notaEl.hidden = true;
    avisar("pessoa adicionada. ela já pode usar o primeiro login com o CPF.");
    desenhar();
  });

  // ---- adicionar em lote ----
  const erroLote = document.getElementById("pp-lote-erro");
  document.getElementById("pp-lote-add").addEventListener("click", async () => {
    const botao = document.getElementById("pp-lote-add");
    let texto = document.getElementById("pp-lote").value;

    // linhas sem nome: busca na consulta de CPF, se estiver ligada
    if (CpfApi.ativa()) {
      botao.disabled = true;
      botao.textContent = "buscando dados...";
      const linhas = texto.split(/\r?\n/);
      for (let i = 0; i < linhas.length; i++) {
        const partes = linhas[i].split(/[;\t,]/).map((x) => x.trim());
        const cpf = Escola.soDigitos(partes[0]);
        if (!linhas[i].trim() || partes[1] || !Escola.cpfValido(cpf)) continue;
        try {
          const dados = await CpfApi.consultar(cpf);
          linhas[i] = [cpf, dados.nome, partes[2] || "", dados.nascimento].join(";");
        } catch (erro) { /* fica sem nome e aparece como erro abaixo */ }
      }
      texto = linhas.join("\n");
      botao.disabled = false;
      botao.textContent = "adicionar lista";
    }

    const resultado = Escola.adicionarEmLote(
      escolaId,
      document.getElementById("pp-lote-perfil").value,
      texto
    );
    if (resultado.erros.length) {
      showError(erroLote, resultado.erros.slice(0, 6).join("\n"));
      erroLote.style.whiteSpace = "pre-line";
    } else {
      erroLote.hidden = true;
      document.getElementById("pp-lote").value = "";
    }
    avisar(`${resultado.adicionadas} pessoa(s) adicionada(s)` +
      (resultado.erros.length ? `, ${resultado.erros.length} com erro.` : "."));
    desenhar();
  });

  // ---- trocar a turma / remover ----
  listaEl.addEventListener("change", (e) => {
    const select = e.target.closest("select[data-cpf]");
    if (!select) return;
    Escola.trocarTurmaDoAluno(escolaId, select.dataset.cpf, select.value);
    avisar(select.value ? `turma alterada para ${select.value}.` : "aluno ficou sem turma.");
    desenhar();
  });

  listaEl.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-remover]");
    if (!botao) return;
    const [cpf, perfil] = botao.dataset.remover.split("|");
    const pessoa = Escola.pessoasDaEscola(escolaId).find((p) => p.cpf === cpf && p.perfil === perfil);
    const jaEntrou = Escola.jaTemConta(cpf, perfil);
    const aviso = jaEntrou ? "\n\nO acesso dela(e) também será apagado." : "";
    if (!confirm(`Remover ${pessoa.nome} da escola?${aviso}`)) return;
    Escola.removerPessoa(escolaId, cpf, perfil);
    avisar(`${pessoa.nome} foi removido(a).`);
    desenhar();
  });

  state.refresh = desenhar;
  desenhar();
}

/* =========================================================
   GESTÃO: MINHA ESCOLA (só leitura)
   ========================================================= */
function initGestaoEscola() {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = Escola.buscarEscola(conta.escola);

  document.querySelector("[data-ir-direto]").addEventListener("click", (e) =>
    Router.navigate(e.currentTarget.dataset.irDireto)
  );

  if (!escola) {
    document.getElementById("ge-nome").textContent = conta.escolaNome || conta.escola || "escola";
    document.getElementById("ge-turmas").innerHTML =
      `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    return;
  }

  document.getElementById("ge-nome").textContent = escola.nome;
  document.getElementById("ge-local").textContent = `${escola.cidade} · ${escola.estado}`;

  const contar = (perfil) => escola.pessoas.filter((p) => p.perfil === perfil).length;
  document.getElementById("ge-resumo").innerHTML = [
    ["alunos", contar("aluno")],
    ["professores", contar("professor")],
    ["gestão", contar("gestao")],
    ["responsáveis", contar("responsaveis")],
  ]
    .map(([r, n]) => `<div class="data-card"><p class="data-label">${r}</p><p class="data-value">${n}</p></div>`)
    .join("");

  const grupos = Escola.turmasAgrupadas(escola.id);
  document.getElementById("ge-turmas").innerHTML = grupos.length
    ? grupos
        .map(
          ([nivel, turmas]) => `
          <p class="et-nivel">${escaparTexto(nivel)}</p>
          ${turmas
            .map((t) => {
              const n = Escola.alunosDaTurma(escola.id, t).length;
              return `<div class="at-aluno"><div class="at-info"><strong>${escaparTexto(t)}</strong>
                <small>${n} aluno${n === 1 ? "" : "s"}</small></div></div>`;
            })
            .join("")}`
        )
        .join("")
    : `<p class="lista-vazia">a escola ainda não cadastrou turmas.</p>`;
}

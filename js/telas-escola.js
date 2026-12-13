/* =========================================================
   TELAS-ESCOLA.JS
   ---------------------------------------------------------
   Lógica das telas ligadas à vida da turma e da escola:

     chat-sala               → chat real da turma
     chat-gerencia           → avisos de coordenação/professores (leitura)
     comunicados-*           → comunicados (aluno, professor, gestão)
     eleicao-sala            → eleição do representante (aluno)
     representantes-gestao   → gestão controla as eleições
     alunos-turmas           → gestão corrige a turma dos alunos

   As regras e os dados ficam em js/escola.js; aqui só tem o
   que desenha na tela e liga os botões.

   Atualização automática: quando OUTRA aba do navegador grava
   algo (ex.: um colega mandou mensagem), o evento "storage"
   dispara e a tela aberta se redesenha sozinha, via state.refresh.
   ========================================================= */

window.addEventListener("storage", (evento) => {
  const nossa = !evento.key || evento.key.startsWith(Storage.PREFIXO);
  if (nossa && typeof state.refresh === "function") state.refresh();
});

// A cada 15 s, as telas de eleição conferem se o prazo da votação
// terminou (state.tick). Só redesenham se a fase mudou.
setInterval(() => {
  if (typeof state.tick === "function") state.tick();
}, 15000);

/* ---------- ajudantes ---------- */

function formatarPrazo(iso) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

/** Conta de quem está logado, sempre relida (pega troca de turma). */
function contaAgora() {
  return Escola.contaAtualizada(state.contaAtual || Storage.contaLogada());
}

function formatarQuando(iso) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

function formatarTamanho(bytes) {
  return bytes < 1024 * 100
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const ROTULO_AUTOR = {
  gestao: "coordenação",
  professor: "professor(a)",
  representante: "representante",
  vice: "vice-representante",
};

function htmlAnexos(anexos) {
  if (!anexos || anexos.length === 0) return "";
  return `<div class="com-anexos">${anexos
    .map((a) => {
      const nome = escaparTexto(a.nome);
      const ehImagem = a.tipo.startsWith("image/");
      return ehImagem
        ? `<a class="com-anexo-img" href="${a.dados}" download="${nome}" title="baixar ${nome}">
             <img src="${a.dados}" alt="${nome}" />
           </a>`
        : `<a class="com-anexo" href="${a.dados}" download="${nome}">
             📄 <span>${nome}</span> <small>${formatarTamanho(a.tamanho)}</small>
           </a>`;
    })
    .join("")}</div>`;
}

/** Põe uma bolinha com a quantidade de comunicados novos no botão do menu. */
function marcarNovosNosMenus() {
  const botoes = document.querySelectorAll(
    '[data-ir="comunicados-escola"], [data-ir="comunicados-escola-prof"], [data-ir="comunicados-gestao"]'
  );
  if (botoes.length === 0) return;
  const conta = contaAgora();
  if (!conta) return;
  const novos = Escola.contarComunicadosNovos(conta);
  if (novos === 0) return;
  botoes.forEach((botao) => {
    if (botao.querySelector(".badge-contagem")) return;
    const bolinha = document.createElement("span");
    bolinha.className = "badge-contagem";
    bolinha.textContent = novos > 9 ? "9+" : String(novos);
    bolinha.setAttribute("aria-label", `${novos} comunicado(s) novo(s)`);
    botao.appendChild(bolinha);
  });
}

function avisoDeSemTurma() {
  return `<p class="lista-vazia">você ainda não está em nenhuma turma.<br>
    peça para a coordenação colocar você em uma.</p>`;
}

/* =========================================================
   CHAT DA SALA
   ========================================================= */
function initChatSala() {
  ligarNavegacao();

  const listaEl = document.getElementById("chat-sala-lista");
  const campo = document.getElementById("chat-sala-campo");
  const botao = document.getElementById("chat-sala-enviar");
  const conta = contaAgora();

  if (conta.role.id !== "aluno" || !conta.turma) {
    listaEl.innerHTML = avisoDeSemTurma();
    campo.disabled = true;
    botao.disabled = true;
    return;
  }

  document.getElementById("chat-sala-turma").textContent = conta.turma;

  function desenhar() {
    const mensagens = Escola.lerChatSala(conta);
    if (mensagens.length === 0) {
      listaEl.innerHTML = `<p class="lista-vazia">ninguém escreveu ainda.<br>comece a conversa da turma!</p>`;
      return;
    }
    listaEl.innerHTML = mensagens
      .map((m) => {
        const minha = m.cpf === conta.cpf;
        return `
        <div class="chat-row ${minha ? "eu" : ""}">
          <span class="chat-avatar">👤</span>
          <div class="chat-col">
            <span class="chat-nome">${minha ? "você" : escaparTexto(m.nome)} · ${formatarQuando(m.em)}</span>
            <div class="chat-bubble ${minha ? "chat-verde" : "chat-azul"}">${escaparTexto(m.texto)}</div>
          </div>
        </div>`;
      })
      .join("");
    listaEl.scrollTop = listaEl.scrollHeight;
  }

  function enviar() {
    const texto = campo.value.trim();
    if (!texto) return;
    if (!Escola.enviarChatSala(conta, texto)) {
      alert("Não foi possível salvar a mensagem neste navegador.");
      return;
    }
    campo.value = "";
    desenhar();
  }

  botao.addEventListener("click", enviar);
  campo.addEventListener("keydown", (e) => {
    if (e.key === "Enter") enviar();
  });

  state.refresh = desenhar;
  desenhar();
}

/* =========================================================
   CHAT DE SUPERIORES (só leitura)
   Mostra o que gestão e professores publicaram para a turma
   ou para a escola toda.
   ========================================================= */
function initChatGerencia() {
  ligarNavegacao();

  const listaEl = document.getElementById("chat-gerencia-lista");
  const conta = contaAgora();

  document.getElementById("chat-gerencia-turma").textContent = conta.turma || "";

  function desenhar() {
    const itens = Escola.listarDosSuperiores(conta);
    if (itens.length === 0) {
      listaEl.innerHTML = `<p class="lista-vazia">nenhum aviso da coordenação ou dos professores ainda.</p>`;
      return;
    }
    listaEl.innerHTML = itens
      .map(
        (c) => `
        <div class="chat-row">
          <span class="chat-avatar">👤</span>
          <div class="chat-col">
            <span class="chat-nome">${escaparTexto(c.autor.nome)} · ${ROTULO_AUTOR[c.autor.perfil]} · ${formatarQuando(c.em)}</span>
            <div class="chat-bubble chat-azul">
              ${c.texto ? escaparTexto(c.texto) : ""}
              ${htmlAnexos(c.anexos)}
            </div>
          </div>
        </div>`
      )
      .join("");
    listaEl.scrollTop = listaEl.scrollHeight;
  }

  state.refresh = desenhar;
  desenhar();
}

/* =========================================================
   COMUNICADOS DA ESCOLA (aluno, professor e gestão)
   ========================================================= */
function iniciarComunicados() {
  ligarNavegacao();

  const conta = contaAgora();
  const ehAluno = conta.role.id === "aluno";
  const ehGestao = conta.role.id === "gestao";

  const listaEl = document.getElementById("com-lista");
  const composeEl = document.getElementById("com-compose");
  const leituraEl = document.getElementById("com-leitura");
  const destinoWrap = document.getElementById("com-destino-wrap");
  const destinoEl = document.getElementById("com-destino");
  const textoEl = document.getElementById("com-texto");
  const anexosSelEl = document.getElementById("com-anexos-sel");
  const erroEl = document.getElementById("com-erro");
  const arquivoEl = document.getElementById("com-arquivo");
  const contextoEl = document.getElementById("com-contexto");

  let anexos = [];

  // ---- quem vê o quê ----
  contextoEl.textContent = ehAluno ? conta.turma || "sem turma" : Escola.nomeDaEscola(conta.escola);

  // Marca como "novo" o que chegou depois da última visita. O horário
  // é guardado já, e a lista usa o valor de antes ao se redesenhar.
  const visitaAnterior = Escola.ultimaVisitaComunicados(conta);
  Escola.marcarComunicadosLidos(conta);

  const podePublicar = Escola.podePublicarComunicado(conta);
  composeEl.hidden = !podePublicar;

  if (!podePublicar) {
    leituraEl.hidden = false;
    leituraEl.textContent = !conta.turma
      ? "Você ainda não está em uma turma. Peça para a coordenação colocar você em uma."
      : "Aqui publicam a coordenação, os professores e o representante da sua turma.";
  }

  if (podePublicar && !ehAluno) {
    // professor e gestão escolhem o destino
    destinoWrap.hidden = false;
    destinoEl.innerHTML =
      `<option value="todas">para toda a escola</option>` +
      Escola.turmasAgrupadas(conta.escola)
        .map(
          ([nivel, turmas]) =>
            `<optgroup label="${escaparTexto(nivel)}">${turmas
              .map((t) => `<option value="${escaparTexto(t)}">só para ${escaparTexto(t)}</option>`)
              .join("")}</optgroup>`
        )
        .join("");
  }
  if (podePublicar && ehAluno) {
    leituraEl.hidden = false;
    const cargo = Escola.cargoNaSala(conta) === "vice" ? "vice-representante" : "representante";
    leituraEl.textContent = `Você é ${cargo} da ${conta.turma}: seus comunicados vão só para a turma.`;
  }

  // ---- lista ----
  function nomeDoDestino(alvo) {
    return alvo === "todas" ? "toda a escola" : alvo;
  }

  function desenhar() {
    const itens = Escola.listarComunicados(conta).slice().reverse(); // mais novo primeiro

    if (itens.length === 0) {
      listaEl.innerHTML = `<p class="lista-vazia">nenhum comunicado por enquanto.</p>`;
      return;
    }

    listaEl.innerHTML = itens
      .map((c) => {
        const podeApagar = c.autor.cpf === conta.cpf || ehGestao;
        const papel = ROTULO_AUTOR[c.autor.perfil];
        const ehNovo = c.autor.cpf !== conta.cpf && new Date(c.em).getTime() > visitaAnterior;
        const detalhe =
          (c.autor.perfil === "representante" || c.autor.perfil === "vice") && c.autor.turma ? ` · ${escaparTexto(c.autor.turma)}` : "";
        return `
        <article class="com-card ${ehNovo ? "com-card-novo" : ""}">
          <div class="com-topo">
            ${ehNovo ? `<span class="badge-novo">novo</span>` : ""}
            <span class="com-autor">${escaparTexto(c.autor.nome)}</span>
            <span class="com-papel com-papel-${c.autor.perfil}">${papel}${detalhe}</span>
          </div>
          <div class="com-meta">para ${escaparTexto(nomeDoDestino(c.alvo))} · ${formatarQuando(c.em)}</div>
          ${c.texto ? `<p class="com-msg">${escaparTexto(c.texto)}</p>` : ""}
          ${htmlAnexos(c.anexos)}
          ${podeApagar ? `<button class="com-apagar" data-apagar="${c.id}">apagar</button>` : ""}
        </article>`;
      })
      .join("");
  }

  listaEl.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-apagar]");
    if (!botao) return;
    if (!confirm("Apagar este comunicado para todos?")) return;
    Escola.apagarComunicado(conta, botao.dataset.apagar);
    desenhar();
  });

  // ---- anexos ----
  function desenharAnexosSelecionados() {
    anexosSelEl.innerHTML = anexos
      .map(
        (a, i) =>
          `<span class="com-chip">📎 ${escaparTexto(a.nome)} <small>${formatarTamanho(a.tamanho)}</small>
             <button data-tirar="${i}" aria-label="remover anexo">×</button></span>`
      )
      .join("");
  }

  anexosSelEl.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-tirar]");
    if (!botao) return;
    anexos.splice(Number(botao.dataset.tirar), 1);
    desenharAnexosSelecionados();
  });

  arquivoEl.addEventListener("change", async () => {
    erroEl.hidden = true;
    for (const arquivo of Array.from(arquivoEl.files)) {
      if (anexos.length >= Escola.MAX_ANEXOS) {
        showError(erroEl, `No máximo ${Escola.MAX_ANEXOS} anexos por comunicado.`);
        break;
      }
      try {
        anexos.push(await Escola.lerAnexo(arquivo));
      } catch (erro) {
        showError(erroEl, erro.message);
      }
    }
    arquivoEl.value = ""; // permite escolher o mesmo arquivo de novo
    desenharAnexosSelecionados();
  });

  // ---- publicar ----
  document.getElementById("com-enviar").addEventListener("click", () => {
    const resposta = Escola.publicarComunicado(conta, {
      alvo: destinoEl.value || "todas",
      texto: textoEl.value,
      anexos,
    });
    if (!resposta.ok) {
      showError(erroEl, resposta.erro);
      return;
    }
    erroEl.hidden = true;
    textoEl.value = "";
    anexos = [];
    desenharAnexosSelecionados();
    desenhar();
    listaEl.scrollTop = 0;
  });

  state.refresh = desenhar;
  desenhar();
}

/* =========================================================
   ELEIÇÃO DO REPRESENTANTE (aluno)
   ========================================================= */
function initEleicaoSala() {
  ligarNavegacao();

  const box = document.getElementById("ele-conteudo");
  const tag = document.getElementById("ele-turma");
  let mensagem = "";
  let ultimaFase = null;

  const FASES = {
    inscricao: ["inscrições abertas", "fase-inscricao"],
    votacao: ["votação aberta", "fase-votacao"],
    encerrada: ["eleição encerrada", "fase-encerrada"],
  };

  function desenhar() {
    const conta = contaAgora();
    if (conta.role.id !== "aluno" || !conta.turma) {
      tag.textContent = "";
      box.innerHTML = avisoDeSemTurma();
      return;
    }
    tag.textContent = conta.turma;

    const { escola, turma, cpf } = conta;
    const eleicao = Escola.lerEleicao(escola, turma);
    ultimaFase = eleicao.status;
    const votos = Escola.contarVotos(eleicao);
    const minhaChapa = Escola.chapaDoAluno(eleicao, cpf);
    const meuVoto = eleicao.votos[cpf];

    let html = mensagem ? `<p class="error">${escaparTexto(mensagem)}</p>` : "";
    mensagem = "";

    html += `<span class="fase ${FASES[eleicao.status][1]}">${FASES[eleicao.status][0]}</span>`;

    // ----- encerrada: mostra quem ganhou -----
    if (eleicao.status === "encerrada") {
      const rep = Escola.representanteDaTurma(escola, turma);
      if (rep) {
        html += `
          <div class="ele-vencedor">
            <p>🏆 representante da turma</p>
            <strong>${escaparTexto(rep.representante.nome)}</strong>
            <p>vice: ${escaparTexto(rep.vice.nome)}</p>
            ${rep.representante.cpf === cpf ? `<p class="ele-voce">você é o representante! agora pode publicar comunicados para a turma.</p>` : ""}
            ${rep.vice.cpf === cpf ? `<p class="ele-voce">você é o vice! também pode publicar comunicados para a turma.</p>` : ""}
          </div>`;
      }
    }

    // ----- lista de chapas -----
    if (eleicao.chapas.length === 0) {
      html += `<p class="lista-vazia">nenhuma chapa inscrita ainda.</p>`;
    } else {
      html += `<div class="ele-chapas">` +
        eleicao.chapas
          .map((c) => {
            const meu = c.candCpf === cpf;
            const ganhou = eleicao.status === "encerrada" && eleicao.vencedor === c.id;
            let acao = "";
            if (eleicao.status === "inscricao" && meu) {
              acao = `<button class="ele-btn ele-btn-sec" data-cancelar="${c.id}">cancelar minha chapa</button>`;
            }
            if (eleicao.status === "votacao") {
              acao = meuVoto === c.id
                ? `<span class="ele-seu-voto">✔ seu voto</span>`
                : `<button class="ele-btn" data-votar="${c.id}">${meuVoto ? "trocar voto para esta" : "votar"}</button>`;
            }
            const placar = eleicao.status === "encerrada" ? `<span class="ele-placar">${votos[c.id]} voto(s)</span>` : "";
            return `
              <div class="ele-chapa ${ganhou ? "ganhou" : ""}">
                <div>
                  <strong>${escaparTexto(c.candNome)}</strong>
                  <small>vice: ${escaparTexto(c.viceNome)}</small>
                </div>
                ${placar}${acao}
              </div>`;
          })
          .join("") + `</div>`;
    }

    // ----- inscrição -----
    if (eleicao.status === "inscricao") {
      if (minhaChapa && minhaChapa.viceCpf === cpf) {
        html += `<p class="hint hint-info">você foi inscrito como vice de ${escaparTexto(minhaChapa.candNome)}.</p>`;
      } else if (!minhaChapa) {
        const livres = Escola.alunosDaTurma(escola, turma).filter(
          (a) => a.cpf !== cpf && !Escola.chapaDoAluno(eleicao, a.cpf)
        );
        html += livres.length === 0
          ? `<p class="hint hint-info">para se candidatar é preciso ter um colega da turma, já cadastrado, para ser seu vice.</p>`
          : `<div class="ele-form">
               <p class="ele-form-titulo">quero ser o representante</p>
               <div class="select-wrap">
                 <select class="input" id="ele-vice">
                   <option value="" disabled selected>escolha o seu vice</option>
                   ${livres.map((a) => `<option value="${a.cpf}">${escaparTexto(a.username)}</option>`).join("")}
                 </select>
               </div>
               <button class="btn btn-blue btn-inline" id="ele-inscrever">inscrever chapa</button>
             </div>`;
      }
    }

    if (eleicao.status === "votacao" && eleicao.prazo) {
      html += Escola.prazoVenceu(eleicao)
        ? `<p class="ele-rodape">o prazo terminou, mas ainda não foi possível apurar (empate ou sem votos). a coordenação vai decidir os próximos passos.</p>`
        : `<p class="ele-rodape">a votação termina em ${formatarPrazo(eleicao.prazo)}.</p>`;
    }
    if (eleicao.status === "votacao" && !meuVoto) {
      html += `<p class="hint hint-info">escolha uma chapa e toque em votar. o resultado aparece quando a coordenação encerrar a votação.</p>`;
    }
    if (eleicao.status === "inscricao") {
      html += `<p class="ele-rodape">a coordenação abre a votação quando as inscrições terminarem.</p>`;
    }

    box.innerHTML = html;
  }

  box.addEventListener("click", (evento) => {
    const conta = contaAgora();
    const { escola, turma } = conta;

    if (evento.target.closest("#ele-inscrever")) {
      const cpfVice = document.getElementById("ele-vice").value;
      const vice = Escola.alunosDaTurma(escola, turma).find((a) => a.cpf === cpfVice);
      const resposta = Escola.inscreverChapa(escola, turma, conta, vice);
      if (!resposta.ok) mensagem = resposta.erro;
      desenhar();
      return;
    }

    const botaoVoto = evento.target.closest("[data-votar]");
    if (botaoVoto) {
      const resposta = Escola.votar(escola, turma, conta.cpf, botaoVoto.dataset.votar);
      if (!resposta.ok) mensagem = resposta.erro;
      desenhar();
      return;
    }

    const botaoCancelar = evento.target.closest("[data-cancelar]");
    if (botaoCancelar && confirm("Cancelar a sua chapa?")) {
      Escola.cancelarChapa(escola, turma, botaoCancelar.dataset.cancelar);
      desenhar();
    }
  });

  state.refresh = desenhar;
  state.tick = () => {
    const c = contaAgora();
    if (c.turma && Escola.lerEleicao(c.escola, c.turma).status !== ultimaFase) desenhar();
  };
  desenhar();
}

/* =========================================================
   GESTÃO: REPRESENTANTES DE SALA
   ========================================================= */
function initRepresentantesGestao() {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = conta.escola;
  const seletor = document.getElementById("rep-turma");
  const box = document.getElementById("rep-conteudo");
  let mensagem = "";
  let ultimaFase = null;

  // valor padrão do campo de prazo: 7 dias à frente, no formato do input
  function sugestaoDePrazo() {
    const d = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  seletor.innerHTML =
    `<option value="" disabled>escolha a turma</option>` +
    Escola.turmasAgrupadas(escola)
      .map(
        ([nivel, turmas]) =>
          `<optgroup label="${escaparTexto(nivel)}">${turmas
            .map((t) => {
              const n = Escola.alunosDaTurma(escola, t).length;
              return `<option value="${escaparTexto(t)}">${escaparTexto(t)} (${n} aluno${n === 1 ? "" : "s"})</option>`;
            })
            .join("")}</optgroup>`
      )
      .join("");
  seletor.value = state.repTurma || "";
  if (!seletor.value) seletor.selectedIndex = 0;

  function desenhar() {
    const turma = seletor.value;
    if (Escola.turmasDaEscola(escola).length === 0) {
      box.innerHTML = `<p class="lista-vazia">a escola ainda não cadastrou turmas.<br>peça para o login da escola criá-las.</p>`;
      return;
    }
    if (!turma) {
      box.innerHTML = `<p class="lista-vazia">escolha uma turma para ver a eleição.</p>`;
      return;
    }
    const eleicao = Escola.lerEleicao(escola, turma);
    ultimaFase = eleicao.status;
    const votos = Escola.contarVotos(eleicao);
    const alunos = Escola.alunosDaTurma(escola, turma);
    const votaram = Object.keys(eleicao.votos).length;
    const rotulo = { inscricao: "inscrições abertas", votacao: "votação aberta", encerrada: "eleição encerrada" };

    let html = mensagem ? `<p class="error">${escaparTexto(mensagem)}</p>` : "";
    mensagem = "";

    html += `<span class="fase fase-${eleicao.status === "inscricao" ? "inscricao" : eleicao.status}">${rotulo[eleicao.status]}</span>`;

    if (eleicao.status === "votacao") {
      html += `<p class="ele-rodape">${votaram} de ${alunos.length} aluno(s) já votaram.</p>`;
      if (eleicao.prazo) {
        html += Escola.prazoVenceu(eleicao)
          ? `<p class="error">o prazo terminou (${formatarPrazo(eleicao.prazo)}), mas não foi possível apurar: empate ou ninguém votou. peça novo voto ou defina um novo prazo.</p>`
          : `<p class="ele-rodape">encerra sozinha em ${formatarPrazo(eleicao.prazo)}.</p>`;
      }
    }

    if (eleicao.chapas.length === 0) {
      html += `<p class="lista-vazia">nenhuma chapa inscrita nesta turma.</p>`;
    } else {
      html += `<div class="ele-chapas">` +
        eleicao.chapas
          .map((c) => {
            const ganhou = eleicao.status === "encerrada" && eleicao.vencedor === c.id;
            return `
              <div class="ele-chapa ${ganhou ? "ganhou" : ""}">
                <div>
                  <strong>${ganhou ? "🏆 " : ""}${escaparTexto(c.candNome)}</strong>
                  <small>vice: ${escaparTexto(c.viceNome)}</small>
                </div>
                ${eleicao.status !== "inscricao" ? `<span class="ele-placar">${votos[c.id]} voto(s)</span>` : ""}
                ${eleicao.status !== "encerrada" ? `<button class="ele-btn ele-btn-sec" data-tirar-chapa="${c.id}">remover</button>` : ""}
              </div>`;
          })
          .join("") + `</div>`;
    }

    html += `<div class="ele-acoes">`;
    if (eleicao.status === "inscricao") {
      html += `<label class="ele-prazo-label">encerrar a votação sozinha em (opcional)
                 <input class="input" type="datetime-local" id="rep-prazo" value="${sugestaoDePrazo()}" />
               </label>
               <button class="ele-btn ele-btn-sec ele-btn-largo" data-acao="sem-prazo">sem prazo: limpar data</button>
               <button class="btn btn-green" data-acao="abrir">abrir votação</button>`;
    }
    if (eleicao.status === "votacao") {
      html += `<label class="ele-prazo-label">novo prazo
                 <input class="input" type="datetime-local" id="rep-prazo" value="${sugestaoDePrazo()}" />
               </label>
               <button class="ele-btn ele-btn-largo" data-acao="prazo">salvar prazo</button>
               ${eleicao.prazo ? `<button class="ele-btn ele-btn-sec ele-btn-largo" data-acao="remover-prazo">remover prazo</button>` : ""}
               <button class="btn btn-green" data-acao="encerrar">encerrar e apurar</button>
               <button class="btn btn-blue" data-acao="inscricoes">voltar às inscrições</button>`;
    }
    if (eleicao.status !== "inscricao" || eleicao.chapas.length > 0) {
      html += `<button class="ele-btn ele-btn-sec ele-btn-largo" data-acao="reiniciar">reiniciar eleição desta turma</button>`;
    }
    html += `</div>`;

    box.innerHTML = html;
  }

  seletor.addEventListener("change", () => {
    state.repTurma = seletor.value;
    desenhar();
  });

  box.addEventListener("click", (evento) => {
    const turma = seletor.value;
    if (!turma) return;

    const tirar = evento.target.closest("[data-tirar-chapa]");
    if (tirar) {
      if (confirm("Remover esta chapa?")) {
        Escola.cancelarChapa(escola, turma, tirar.dataset.tirarChapa);
        desenhar();
      }
      return;
    }

    const botao = evento.target.closest("[data-acao]");
    if (!botao) return;

    let resposta = { ok: true };
    switch (botao.dataset.acao) {
      case "sem-prazo": {
        const campo = document.getElementById("rep-prazo");
        if (campo) campo.value = "";
        return;
      }
      case "abrir": {
        const campo = document.getElementById("rep-prazo");
        const iso = campo && campo.value ? new Date(campo.value).toISOString() : null;
        resposta = Escola.abrirVotacao(escola, turma, iso);
        break;
      }
      case "prazo": {
        const campo = document.getElementById("rep-prazo");
        resposta = campo && campo.value
          ? Escola.definirPrazo(escola, turma, new Date(campo.value).toISOString())
          : { ok: false, erro: "Escolha uma data e hora." };
        break;
      }
      case "remover-prazo": resposta = Escola.definirPrazo(escola, turma, null); break;
      case "encerrar": resposta = Escola.encerrarVotacao(escola, turma); break;
      case "inscricoes": resposta = Escola.reabrirInscricoes(escola, turma); break;
      case "reiniciar":
        if (!confirm("Apagar chapas, votos e o resultado desta turma e começar do zero?")) return;
        Escola.reiniciarEleicao(escola, turma);
        break;
    }
    if (!resposta.ok) mensagem = resposta.erro;
    desenhar();
  });

  state.refresh = desenhar;
  state.tick = () => {
    const turma = seletor.value;
    if (turma && Escola.lerEleicao(escola, turma).status !== ultimaFase) desenhar();
  };
  desenhar();
}

/* =========================================================
   GESTÃO: ALUNOS E TURMAS
   ========================================================= */
function initAlunosTurmas() {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = conta.escola;
  const filtroEl = document.getElementById("at-filtro");
  const listaEl = document.getElementById("at-lista");
  const contagemEl = document.getElementById("at-contagem");
  const avisoEl = document.getElementById("at-aviso");

  filtroEl.innerHTML =
    `<option value="__todos">todos os alunos</option>
     <option value="__sem">sem turma</option>` +
    Escola.turmasAgrupadas(escola)
      .map(
        ([nivel, turmas]) =>
          `<optgroup label="${escaparTexto(nivel)}">${turmas
            .map((t) => `<option value="${escaparTexto(t)}">${escaparTexto(t)}</option>`)
            .join("")}</optgroup>`
      )
      .join("");
  filtroEl.value = state.filtroAlunos || "__todos";

  function desenhar() {
    const filtro = filtroEl.value;
    const todos = Escola.alunosDaEscola(escola).sort((a, b) =>
      a.username.localeCompare(b.username, "pt-BR")
    );
    const alunos = todos.filter((a) =>
      filtro === "__todos" ? true : filtro === "__sem" ? !a.turma : a.turma === filtro
    );

    contagemEl.textContent = `${alunos.length} de ${todos.length}`;

    if (Escola.turmasDaEscola(escola).length === 0) {
      listaEl.innerHTML = `<p class="lista-vazia">a escola ainda não cadastrou turmas.<br>peça para o login da escola criá-las.</p>`;
      return;
    }
    if (alunos.length === 0) {
      listaEl.innerHTML = `<p class="lista-vazia">nenhum aluno encontrado.</p>`;
      return;
    }

    listaEl.innerHTML = alunos
      .map(
        (a) => `
        <div class="at-aluno">
          <div class="at-info">
            <strong>${escaparTexto(a.username)}</strong>
            <small>${escaparTexto(a.escolaridade || "sem turma")}${a.pendente ? " · ainda não fez o 1º login" : ""}</small>
          </div>
          <div class="select-wrap at-select">
            <select class="input" data-cpf="${a.cpf}" aria-label="turma de ${escaparTexto(a.username)}">
              ${opcoesDeTurma(escola, a.turma)}
            </select>
          </div>
        </div>`
      )
      .join("");
  }

  filtroEl.addEventListener("change", () => {
    state.filtroAlunos = filtroEl.value;
    avisoEl.hidden = true;
    desenhar();
  });

  listaEl.addEventListener("change", (evento) => {
    const select = evento.target.closest("select[data-cpf]");
    if (!select) return;

    const aluno = Escola.alunosDaEscola(escola).find((a) => a.cpf === select.dataset.cpf);
    if (!aluno) return;

    const cargo = Escola.cargoNaSala(aluno);
    if (cargo &&
        !confirm(`${aluno.username} é ${cargo === "vice" ? "o vice" : "o representante"} da ${aluno.turma}. Trocar de turma tira a chapa dele(a) e reabre a votação entre as chapas que sobrarem. Continuar?`)) {
      desenhar();
      return;
    }

    Escola.trocarTurmaDoAluno(escola, aluno.cpf, select.value);
    avisoEl.textContent = select.value
      ? `${aluno.username} agora está na turma ${select.value}.`
      : `${aluno.username} ficou sem turma.`;
    avisoEl.hidden = false;
    desenhar();
  });

  state.refresh = desenhar;
  desenhar();
}

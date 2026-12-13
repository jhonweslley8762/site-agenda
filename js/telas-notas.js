/* =========================================================
   TELAS-NOTAS.JS
   ---------------------------------------------------------
   Lógica das telas de notas e de reforço:

     escola-notas     → bimestre/trimestre e média mínima
     professor-notas  → lançar notas
     boletim          → o aluno vê notas, média e situação
     notas-gestao     → a gestão vê as médias da turma
     professor-videos → professor publica vídeo-aulas do YouTube
     reforco          → o aluno vê os vídeos, separados por matéria

   As regras ficam em js/notas.js e js/videos.js.
   ========================================================= */

/* ---------- ajudantes ---------- */

const ROTULO_SITUACAO = {
  aprovado: ["aprovado", "st-ok"],
  reprovado: ["reprovado", "st-no"],
  andamento: ["em andamento", "st-pend"],
  semnotas: ["sem notas", "st-vazio"],
};

/** Texto e cor da situação de uma matéria. */
function situacaoDaLinha(linha) {
  const semNotas = linha.notas.every((n) => n === null);
  return ROTULO_SITUACAO[semNotas ? "semnotas" : linha.situacao];
}

/** O que o aluno precisa fazer nos períodos que faltam. */
function textoDaMeta(escola, linha) {
  const faltam = linha.notas.filter((n) => n === null).length;
  const periodos = faltam === 1 ? "no período que falta" : `na média dos ${faltam} períodos que faltam`;
  if (linha.garantido) return `${linha.materia}: a média do ano já está garantida.`;
  if (linha.impossivel) return `${linha.materia}: mesmo tirando 10 ${periodos}, não chega à média mínima.`;
  return `${linha.materia}: precisa de ${Notas.formatar(linha.precisa)} ${periodos}.`;
}

/* =========================================================
   ESCOLA: BIMESTRE OU TRIMESTRE E MÉDIA MÍNIMA
   ========================================================= */
function initEscolaNotas() {
  ligarNavegacao();

  const escolaId = escolaDaSessao().id;
  document.getElementById("en-escola").textContent = escolaDaSessao().nome;

  const escola = Escola.buscarEscola(escolaId);
  const radios = document.querySelectorAll("#en-tipo input[type=radio]");
  radios.forEach((r) => (r.checked = r.value === Notas.tipoDePeriodo(escola)));
  document.getElementById("en-media").value = Notas.formatar(Notas.mediaMinima(escola));

  if (Notas.temNotas(escola)) {
    const aviso = document.getElementById("en-aviso-tipo");
    aviso.textContent = "já existem notas lançadas: a divisão do ano não pode mais ser trocada. a média mínima pode.";
    aviso.hidden = false;
  }

  const erroEl = document.getElementById("en-erro");
  const okEl = document.getElementById("en-ok");
  document.getElementById("en-salvar").addEventListener("click", () => {
    const marcado = document.querySelector("#en-tipo input:checked");
    const r = Notas.configurar(escolaId, {
      tipo: marcado ? marcado.value : "",
      mediaMinima: document.getElementById("en-media").value,
    });
    if (!r.ok) {
      showError(erroEl, r.erro);
      mostrarAviso(okEl, "");
      return;
    }
    erroEl.hidden = true;
    const nova = Escola.buscarEscola(escolaId);
    document.getElementById("en-media").value = Notas.formatar(Notas.mediaMinima(nova));
    mostrarAviso(okEl, `salvo: ano em ${Notas.quantidadeDePeriodos(nova)} ${Notas.TIPOS[Notas.tipoDePeriodo(nova)].plural}, média mínima ${Notas.formatar(Notas.mediaMinima(nova))}.`);
  });
}

/* =========================================================
   PROFESSOR: LANÇAR NOTAS
   ========================================================= */
function initProfessorNotas() {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = Escola.buscarEscola(conta.escola);
  const selecaoEl = document.getElementById("pn-turma-materia");
  const periodoEl = document.getElementById("pn-periodo");
  const listaEl = document.getElementById("pn-lista");
  const erroEl = document.getElementById("pn-erro");
  const okEl = document.getElementById("pn-ok");
  const infoEl = document.getElementById("pn-info");
  const salvarEl = document.getElementById("pn-salvar");

  if (!escola) {
    listaEl.innerHTML = `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    salvarEl.hidden = true;
    return;
  }
  document.getElementById("pn-escola").textContent = escola.nome;

  const turmasMaterias = Notas.materiasDoProfessor(escola, conta.cpf);
  if (turmasMaterias.length === 0) {
    selecaoEl.parentElement.hidden = true;
    periodoEl.parentElement.hidden = true;
    salvarEl.hidden = true;
    listaEl.innerHTML = `<p class="lista-vazia">você ainda não tem turma e matéria para lançar notas.<br>
      marque as matérias que você ensina em "matérias e horários" e peça para a escola colocar essas matérias nas turmas.</p>`;
    return;
  }

  selecaoEl.innerHTML = turmasMaterias
    .map((x) => `<option value="${escaparTexto(x.turma)}|${escaparTexto(x.materia)}">${escaparTexto(x.turma)} · ${escaparTexto(x.materia)}</option>`)
    .join("");

  const quantidade = Notas.quantidadeDePeriodos(escola);
  periodoEl.innerHTML = Array.from({ length: quantidade }, (_, i) => `<option value="${i}">${Notas.nomeDoPeriodo(escola, i)}</option>`).join("");
  if (state.periodoNotas !== undefined && state.periodoNotas < quantidade) periodoEl.value = String(state.periodoNotas);

  function escolhido() {
    const [turma, materia] = selecaoEl.value.split("|");
    return { turma, materia, periodo: Number(periodoEl.value) };
  }

  function desenhar() {
    const atual = Escola.buscarEscola(escola.id);
    const { turma, materia, periodo } = escolhido();
    const alunos = Escola.alunosDaTurma(escola.id, turma).sort((a, b) => a.username.localeCompare(b.username, "pt-BR"));

    infoEl.textContent = `${alunos.length} aluno(s) · média mínima ${Notas.formatar(Notas.mediaMinima(atual))} · notas de 0 a 10`;

    listaEl.innerHTML = alunos.length
      ? alunos
          .map((a, i) => {
            const notas = Notas.notasDoAluno(atual, a.cpf, materia);
            const calc = Notas.calcular(atual, notas);
            const valor = notas[periodo];
            return `<div class="pn-linha">
                      <span class="pn-nome">${i + 1}. ${escaparTexto(a.username)}</span>
                      <input class="input pn-nota" type="text" inputmode="decimal" maxlength="4"
                             data-cpf="${a.cpf}" value="${valor === null ? "" : Notas.formatar(valor)}"
                             placeholder="—" aria-label="nota de ${escaparTexto(a.username)}" />
                      <span class="st ${situacaoDaLinha({ ...calc, notas })[1]} pn-media" title="média do ano até agora">média ${Notas.formatar(calc.media)}</span>
                    </div>`;
          })
          .join("")
      : `<p class="lista-vazia">esta turma ainda não tem alunos cadastrados.</p>`;
  }

  selecaoEl.addEventListener("change", () => {
    mostrarAviso(okEl, "");
    erroEl.hidden = true;
    desenhar();
  });
  periodoEl.addEventListener("change", () => {
    state.periodoNotas = Number(periodoEl.value);
    mostrarAviso(okEl, "");
    erroEl.hidden = true;
    desenhar();
  });

  listaEl.addEventListener("input", (e) => e.target.classList.remove("pn-invalida"));

  salvarEl.addEventListener("click", () => {
    const { turma, materia, periodo } = escolhido();
    const valores = {};
    let invalida = null;

    listaEl.querySelectorAll(".pn-nota").forEach((campo) => {
      const r = Notas.interpretarNumero(campo.value);
      if (!r.ok) {
        campo.classList.add("pn-invalida");
        invalida = invalida || campo;
      } else {
        valores[campo.dataset.cpf] = r.valor;
      }
    });
    if (invalida) {
      showError(erroEl, "Há nota inválida (marcada em vermelho). Use números de 0 a 10, como 7,5.");
      mostrarAviso(okEl, "");
      invalida.focus();
      return;
    }

    const r = Notas.lancar(escola.id, conta.cpf, turma, materia, periodo, valores);
    if (!r.ok) {
      showError(erroEl, r.erro);
      mostrarAviso(okEl, "");
      return;
    }
    erroEl.hidden = true;
    const preenchidas = Object.values(valores).filter((v) => v !== null).length;
    desenhar();
    mostrarAviso(okEl, `notas salvas: ${preenchidas} de ${Object.keys(valores).length} alunos com nota no ${Notas.nomeDoPeriodo(escola, periodo)}.`);
  });

  desenhar();
}

/* =========================================================
   ALUNO: BOLETIM
   ========================================================= */
function initBoletim() {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = Escola.buscarEscola(conta.escola);
  const headEl = document.getElementById("boletim-aluno");
  const tabelaEl = document.getElementById("boletim-tabela");

  headEl.textContent = `${conta.username} — ${conta.turma || "sem turma"}${conta.escolaridade ? " · " + conta.escolaridade : ""}`;

  if (!escola) {
    tabelaEl.innerHTML = `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    return;
  }
  if (!conta.turma) {
    tabelaEl.innerHTML = `<p class="lista-vazia">você ainda não está em nenhuma turma.</p>`;
    return;
  }

  const { linhas, geral } = Notas.boletimDoAluno(escola, conta.cpf, conta.turma);
  const quantidade = Notas.quantidadeDePeriodos(escola);
  const minima = Notas.mediaMinima(escola);
  const sigla = Notas.tipoDePeriodo(escola) === "bimestre" ? "bim" : "tri";

  if (linhas.length === 0) {
    tabelaEl.innerHTML = `<p class="lista-vazia">a escola ainda não colocou as matérias da sua turma.</p>`;
  } else {
    const cabecalho = Array.from({ length: quantidade }, (_, i) => `<th>${i + 1}º ${sigla}</th>`).join("");
    const corpo = linhas
      .map((l) => {
        const [rotulo, classe] = situacaoDaLinha(l);
        const celulas = l.notas
          .map((n) => `<td class="${n !== null && n < minima ? "nota-baixa" : ""}">${Notas.formatar(n)}</td>`)
          .join("");
        return `<tr><td>${escaparTexto(l.materia)}</td>${celulas}<td><strong>${Notas.formatar(l.media)}</strong></td><td><span class="st ${classe}">${rotulo}</span></td></tr>`;
      })
      .join("");
    tabelaEl.innerHTML = `<table class="boletim-table"><thead><tr><th>disciplina</th>${cabecalho}<th>média</th><th>situação</th></tr></thead><tbody>${corpo}</tbody></table>`;
  }

  // situação geral
  const reprovadas = linhas.filter((l) => l.situacao === "reprovado").map((l) => l.materia);
  const geralEl = document.getElementById("boletim-geral");
  if (geral === "aprovado") geralEl.innerHTML = `<p class="hint hint-success">situação no ano: aprovado em todas as matérias.</p>`;
  else if (geral === "reprovado") geralEl.innerHTML = `<p class="hint hint-warn">situação no ano: reprovado em ${reprovadas.map(escaparTexto).join(", ")}.</p>`;
  else if (geral === "andamento") geralEl.innerHTML = `<p class="hint hint-info">o ano ainda está em andamento.</p>`;

  // quanto falta tirar
  const metas = linhas.filter((l) => !l.completo);
  document.getElementById("boletim-metas").innerHTML = metas.length
    ? `<p class="et-nivel">para ser aprovado</p><ul class="hg-lista">${metas.map((l) => `<li class="${l.impossivel ? "meta-ruim" : ""}">${escaparTexto(textoDaMeta(escola, l))}</li>`).join("")}</ul>`
    : "";

  document.getElementById("boletim-legenda").textContent =
    `média para aprovação: ${Notas.formatar(minima)} · ano em ${quantidade} ${Notas.TIPOS[Notas.tipoDePeriodo(escola)].plural} · média com uma casa decimal`;
}

/* =========================================================
   GESTÃO: NOTAS DAS TURMAS (só leitura)
   ========================================================= */
function initNotasGestao() {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = Escola.buscarEscola(conta.escola);
  const turmaSel = document.getElementById("ng-turma");
  const tabelaEl = document.getElementById("ng-tabela");
  const infoEl = document.getElementById("ng-info");

  if (!escola) {
    tabelaEl.innerHTML = `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    return;
  }
  document.getElementById("ng-escola").textContent = escola.nome;

  turmaSel.innerHTML = escola.turmas.length
    ? escola.turmas.map((t) => `<option value="${escaparTexto(t.nome)}">${escaparTexto(t.nome)}</option>`).join("")
    : `<option value="">nenhuma turma</option>`;
  if (state.turmaEditando && escola.turmas.some((t) => t.nome === state.turmaEditando)) turmaSel.value = state.turmaEditando;

  function desenhar() {
    const atual = Escola.buscarEscola(escola.id);
    const nomeTurma = turmaSel.value;
    const turma = Horario.turmaDaEscola(atual, nomeTurma);
    if (!turma) {
      tabelaEl.innerHTML = "";
      infoEl.textContent = "";
      return;
    }
    const materias = (turma.materias || []).map((m) => m.nome).sort((a, b) => a.localeCompare(b, "pt-BR"));
    const alunos = Escola.alunosDaTurma(atual.id, nomeTurma).sort((a, b) => a.username.localeCompare(b.username, "pt-BR"));
    const minima = Notas.mediaMinima(atual);

    infoEl.textContent = `média de cada matéria · mínima ${Notas.formatar(minima)} · ${Notas.quantidadeDePeriodos(atual)} ${Notas.TIPOS[Notas.tipoDePeriodo(atual)].plural}`;

    if (materias.length === 0 || alunos.length === 0) {
      tabelaEl.innerHTML = `<p class="lista-vazia">${materias.length === 0 ? "esta turma ainda não tem matérias." : "esta turma ainda não tem alunos."}</p>`;
      return;
    }

    const corpo = alunos
      .map((a) => {
        const calculos = materias.map((m) => Notas.calcular(atual, Notas.notasDoAluno(atual, a.cpf, m)));
        const celulas = calculos
          .map((c) => `<td class="${c.media !== null && c.media < minima ? "nota-baixa" : ""}">${Notas.formatar(c.media)}</td>`)
          .join("");
        const geral = Notas.situacaoGeral(calculos.map((c) => c));
        const semNada = calculos.every((c) => c.notas.every((n) => n === null));
        const [rotulo, classe] = semNada ? ROTULO_SITUACAO.semnotas : ROTULO_SITUACAO[geral];
        return `<tr><td>${escaparTexto(a.username)}</td>${celulas}<td><span class="st ${classe}">${rotulo}</span></td></tr>`;
      })
      .join("");
    const cabecalho = materias.map((m) => `<th title="${escaparTexto(m)}">${escaparTexto(m.length > 8 ? m.slice(0, 7) + "." : m)}</th>`).join("");
    tabelaEl.innerHTML = `<table class="boletim-table"><thead><tr><th>aluno</th>${cabecalho}<th>situação</th></tr></thead><tbody>${corpo}</tbody></table>`;
  }

  turmaSel.addEventListener("change", () => {
    state.turmaEditando = turmaSel.value;
    desenhar();
  });
  state.refresh = desenhar;
  desenhar();
}

/* =========================================================
   PROFESSOR: VÍDEO-AULAS
   ========================================================= */
function htmlCartaoDeVideo(video, { podeApagar } = {}) {
  const meta = `${escaparTexto(video.materia)} · ${video.alvo === "todas" ? "todas as turmas" : escaparTexto(video.alvo)}`;
  return `
    <div class="rf-card-wrap">
      <a class="rf-card" href="${Videos.endereco(video.ytId)}" target="_blank" rel="noopener noreferrer">
        <span class="rf-capa">
          <img src="${Videos.miniatura(video.ytId)}" alt="capa: ${escaparTexto(video.titulo)}" loading="lazy" />
          <span class="rf-play">▶</span>
        </span>
        <span class="rf-titulo">${escaparTexto(video.titulo)}</span>
        <span class="rf-meta">${podeApagar ? meta : `${escaparTexto(video.professor.nome)} · ${new Date(video.em).toLocaleDateString("pt-BR")}`}</span>
      </a>
      ${podeApagar ? `<button class="ele-btn ele-btn-sec" data-apagar-video="${video.id}">remover</button>` : ""}
    </div>`;
}

/** Se a capa do YouTube não carregar (sem internet), troca por um quadro cinza com o ▶. */
function ligarCapasComFalha(container) {
  container.addEventListener(
    "error",
    (e) => {
      if (e.target.tagName !== "IMG") return;
      const vazio = document.createElement("span");
      vazio.className = "rf-capa-vazia";
      vazio.textContent = "sem capa";
      e.target.replaceWith(vazio);
    },
    true
  );
}

function initProfessorVideos() {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = Escola.buscarEscola(conta.escola);
  const formEl = document.getElementById("pv-form");
  const listaEl = document.getElementById("pv-lista");

  if (!escola) {
    formEl.hidden = true;
    listaEl.innerHTML = `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    return;
  }
  document.getElementById("pv-escola").textContent = escola.nome;

  const linkEl = document.getElementById("pv-link");
  const tituloEl = document.getElementById("pv-titulo");
  const materiaEl = document.getElementById("pv-materia");
  const alvoEl = document.getElementById("pv-alvo");
  const previaEl = document.getElementById("pv-previa");
  const erroEl = document.getElementById("pv-erro");
  const okEl = document.getElementById("pv-ok");

  const materias = Videos.materiasDoProfessor(escola, conta.cpf);
  if (materias.length === 0) {
    formEl.innerHTML = `<p class="lista-vazia">você ainda não escolheu matérias.<br>marque as matérias que você ensina em "matérias e horários".</p>`;
  } else {
    materiaEl.innerHTML = materias.map((m) => `<option>${escaparTexto(m)}</option>`).join("");
    alvoEl.innerHTML =
      `<option value="todas">para todas as turmas</option>` +
      Escola.turmasAgrupadas(escola.id)
        .map(([nivel, turmas]) => `<optgroup label="${escaparTexto(nivel)}">${turmas.map((t) => `<option value="${escaparTexto(t)}">só para ${escaparTexto(t)}</option>`).join("")}</optgroup>`)
        .join("");

    // capa e título aparecem assim que o link é reconhecido
    linkEl.addEventListener("input", async () => {
      const id = Videos.extrairId(linkEl.value);
      previaEl.hidden = !id;
      if (!id) return;
      document.getElementById("pv-previa-img").src = Videos.miniatura(id);
      if (!tituloEl.value.trim()) {
        const titulo = await Videos.buscarTitulo(id);
        if (titulo && !tituloEl.value.trim() && Videos.extrairId(linkEl.value) === id) tituloEl.value = titulo.slice(0, 100);
      }
    });

    document.getElementById("pv-add").addEventListener("click", () => {
      const r = Videos.adicionar(escola.id, conta, {
        link: linkEl.value,
        titulo: tituloEl.value,
        materia: materiaEl.value,
        alvo: alvoEl.value,
      });
      if (!r.ok) {
        showError(erroEl, r.erro);
        mostrarAviso(okEl, "");
        return;
      }
      erroEl.hidden = true;
      linkEl.value = "";
      tituloEl.value = "";
      previaEl.hidden = true;
      mostrarAviso(okEl, "vídeo adicionado! os alunos já veem no reforço.");
      desenharLista();
    });
  }

  ligarCapasComFalha(previaEl);
  ligarCapasComFalha(listaEl);

  function desenharLista() {
    const meus = Videos.doProfessor(Escola.buscarEscola(escola.id), conta.cpf);
    listaEl.innerHTML = meus.length
      ? `<div class="rf-grade">${meus.map((v) => htmlCartaoDeVideo(v, { podeApagar: true })).join("")}</div>`
      : `<p class="lista-vazia">você ainda não adicionou vídeos.</p>`;
  }

  listaEl.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-apagar-video]");
    if (!botao) return;
    if (!confirm("Remover este vídeo do reforço?")) return;
    Videos.remover(escola.id, conta.cpf, botao.dataset.apagarVideo);
    desenharLista();
  });

  desenharLista();
}

/* =========================================================
   ALUNO: REFORÇO (vídeos por matéria)
   ========================================================= */
function initReforco() {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = Escola.buscarEscola(conta.escola);
  const listaEl = document.getElementById("rf-lista");
  document.getElementById("rf-turma").textContent = conta.turma || "";

  if (!escola) {
    listaEl.innerHTML = `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    return;
  }
  if (!conta.turma) {
    listaEl.innerHTML = `<p class="lista-vazia">você ainda não está em nenhuma turma.</p>`;
    return;
  }

  ligarCapasComFalha(listaEl);

  function desenhar() {
    const grupos = Videos.doAluno(Escola.buscarEscola(escola.id), conta.turma);
    listaEl.innerHTML = grupos.length
      ? grupos
          .map(
            ([materia, videos]) => `
            <section class="rf-secao">
              <h3 class="rf-materia">${escaparTexto(materia)} <small>${videos.length} vídeo${videos.length === 1 ? "" : "s"}</small></h3>
              <div class="rf-grade">${videos.map((v) => htmlCartaoDeVideo(v)).join("")}</div>
            </section>`
          )
          .join("")
      : `<p class="lista-vazia">os professores ainda não publicaram vídeo-aulas para a sua turma.</p>`;
  }

  state.refresh = desenhar;
  desenhar();
}

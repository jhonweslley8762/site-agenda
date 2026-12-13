/* =========================================================
   TELAS-HORARIO.JS
   ---------------------------------------------------------
   Lógica das telas do horário escolar:

     escola-letivo                      → dias de aula e matérias
     turma-grade / turma-grade-gestao   → aulas do dia e matérias da turma
     horario-gestao                     → gerar, ver e salvar o horário
     professor-disponibilidade          → matérias e disponibilidade
     horario-professor / horario-turmas → ver o horário salvo

   As regras e o gerador ficam em js/horario.js.
   ========================================================= */

/* ---------- ajudantes ---------- */

/** Escola do contexto: a que está logada como "escola" ou a da conta (gestão). */
function escolaDoContexto(contexto) {
  if (contexto === "gestao") return Escola.buscarEscola(contaAgora().escola);
  return escolaDaSessao();
}

function mostrarAviso(elemento, texto) {
  elemento.textContent = texto;
  elemento.hidden = !texto;
}

function dataCurta(iso) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

/* =========================================================
   ESCOLA: DIAS DE AULA E MATÉRIAS
   ========================================================= */
function iniciarEscolaLetivo(contexto) {
  ligarNavegacao();

  const escolaAtual = escolaDoContexto(contexto);
  const escolaId = escolaAtual.id;
  document.getElementById("el-escola").textContent = escolaAtual.nome;

  const diasEl = document.getElementById("el-dias");
  const erroDias = document.getElementById("el-erro-dias");
  const materiasEl = document.getElementById("el-materias");
  const erroMateria = document.getElementById("el-erro-materia");

  function desenhar() {
    const escola = Escola.buscarEscola(escolaId);
    const letivos = Horario.diasLetivos(escola);

    diasEl.innerHTML = Horario.DIAS.map(
      (d) => `<label class="pd-check">
                <input type="checkbox" data-dia="${d.id}" ${letivos.includes(d.id) ? "checked" : ""} />
                <span>${d.nome}</span>
              </label>`
    ).join("");

    const materias = Horario.materiasDaEscola(escola);
    materiasEl.innerHTML = materias.length
      ? materias
          .map((m) => {
            const n = Horario.professoresDaMateria(escola, m).length;
            return `<div class="at-aluno">
                      <div class="at-info"><strong>${escaparTexto(m)}</strong>
                        <small>${n} professor${n === 1 ? "" : "es"} ${n === 1 ? "ensina" : "ensinam"}</small></div>
                      <button class="ele-btn ele-btn-sec" data-remover="${escaparTexto(m)}">apagar</button>
                    </div>`;
          })
          .join("")
      : `<p class="lista-vazia">nenhuma matéria cadastrada ainda.</p>`;
  }

  diasEl.addEventListener("change", () => {
    const marcados = Array.from(diasEl.querySelectorAll("input:checked")).map((i) => Number(i.dataset.dia));
    const resposta = Horario.definirDiasLetivos(escolaId, marcados);
    if (!resposta.ok) showError(erroDias, resposta.erro);
    else erroDias.hidden = true;
    desenhar();
  });

  document.getElementById("el-materia-add").addEventListener("click", () => {
    const campo = document.getElementById("el-materia-nome");
    const resposta = Horario.adicionarMateria(escolaId, campo.value);
    if (!resposta.ok) {
      showError(erroMateria, resposta.erro);
      return;
    }
    erroMateria.hidden = true;
    campo.value = "";
    desenhar();
  });

  materiasEl.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-remover]");
    if (!botao) return;
    if (!confirm(`Apagar a matéria "${botao.dataset.remover}"? Ela sai das turmas e dos professores também.`)) return;
    Horario.removerMateria(escolaId, botao.dataset.remover);
    desenhar();
  });

  state.refresh = desenhar;
  desenhar();
}

function initEscolaLetivo() { iniciarEscolaLetivo("escola"); }
function initLetivoGestao() { iniciarEscolaLetivo("gestao"); }

/* =========================================================
   TURMA: AULAS DO DIA E MATÉRIAS
   ========================================================= */
function iniciarTurmaGrade(contexto) {
  ligarNavegacao();

  const escolaInicial = escolaDoContexto(contexto);
  const nomeTurma = state.turmaEditando;
  if (!escolaInicial || !nomeTurma || !Horario.turmaDaEscola(escolaInicial, nomeTurma)) {
    Router.replace(contexto === "gestao" ? "horario-gestao" : "escola-turmas");
    return;
  }
  const escolaId = escolaInicial.id;
  document.getElementById("tg-turma").textContent = nomeTurma;

  const avisoEl = document.getElementById("tg-aviso");
  const erroAulas = document.getElementById("tg-erro-aulas");
  const erroMateria = document.getElementById("tg-erro-materia");
  const aulasEl = document.getElementById("tg-aulas");
  const materiaSel = document.getElementById("tg-materia");
  const profSel = document.getElementById("tg-prof");

  const turmaAtual = () => Horario.turmaDaEscola(Escola.buscarEscola(escolaId), nomeTurma);

  // as aulas ficam numa cópia local até clicar em "salvar aulas"
  let aulas = Horario.aulasDaTurma(turmaAtual()).map((a) => ({ ...a }));

  /* ---- aulas do dia ---- */
  function desenharAulas() {
    let n = 0;
    aulasEl.innerHTML = aulas.length
      ? aulas
          .map((a, i) => {
            const rotulo = a.intervalo ? "intervalo" : `${++n}ª aula`;
            return `<div class="tg-aula ${a.intervalo ? "tg-intervalo" : ""}">
                      <span class="tg-n">${rotulo}</span>
                      <input class="input" type="time" data-i="${i}" data-campo="inicio" value="${a.inicio}" aria-label="início" />
                      <span>–</span>
                      <input class="input" type="time" data-i="${i}" data-campo="fim" value="${a.fim}" aria-label="fim" />
                      <button class="ele-btn ele-btn-sec" data-tirar="${i}" aria-label="remover">×</button>
                    </div>`;
          })
          .join("")
      : `<p class="lista-vazia">nenhuma aula definida ainda.<br>use "preencher automaticamente" ou "+ aula".</p>`;
  }

  aulasEl.addEventListener("input", (e) => {
    const campo = e.target.closest("input[data-i]");
    if (campo) aulas[Number(campo.dataset.i)][campo.dataset.campo] = campo.value;
  });
  aulasEl.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-tirar]");
    if (!botao) return;
    aulas.splice(Number(botao.dataset.tirar), 1);
    desenharAulas();
  });

  function acrescentar(intervalo) {
    const ultima = aulas[aulas.length - 1];
    const inicio = ultima && Horario.horaValida(ultima.fim) ? ultima.fim : "07:30";
    const duracao = intervalo ? 20 : Number(document.getElementById("tg-dur").value) || 50;
    const fimMin = Math.min(Horario.paraMin(inicio) + duracao, 23 * 60 + 59);
    const fim = `${String(Math.floor(fimMin / 60)).padStart(2, "0")}:${String(fimMin % 60).padStart(2, "0")}`;
    aulas.push({ inicio, fim, intervalo });
    desenharAulas();
  }
  document.getElementById("tg-add-aula").addEventListener("click", () => acrescentar(false));
  document.getElementById("tg-add-intervalo").addEventListener("click", () => acrescentar(true));

  document.getElementById("tg-preencher").addEventListener("click", () => {
    const r = Horario.aulasSequenciais({
      inicio: document.getElementById("tg-ini").value,
      quantidade: document.getElementById("tg-qtd").value,
      duracao: document.getElementById("tg-dur").value,
    });
    if (!r.ok) {
      showError(erroAulas, r.erro);
      return;
    }
    if (aulas.length && !confirm("Isso troca as aulas que estão na lista. Continuar?")) return;
    erroAulas.hidden = true;
    aulas = r.aulas;
    desenharAulas();
  });

  document.getElementById("tg-salvar-aulas").addEventListener("click", () => {
    const r = Horario.definirAulas(escolaId, nomeTurma, aulas);
    if (!r.ok) {
      showError(erroAulas, r.erro);
      return;
    }
    erroAulas.hidden = true;
    mostrarAviso(avisoEl, "aulas salvas.");
    desenharMaterias();
  });

  /* ---- matérias da turma ---- */
  function desenharMaterias() {
    const escola = Escola.buscarEscola(escolaId);
    const turma = turmaAtual();
    const lista = turma.materias || [];
    const cap = Horario.capacidadeDaTurma(escola, turma);

    const capEl = document.getElementById("tg-capacidade");
    capEl.textContent = cap.porDia
      ? `${cap.pedidas} aula(s) pedidas por semana · cabem ${cap.cabem} (${cap.porDia} por dia × ${Horario.diasLetivos(escola).length} dias)`
      : `${cap.pedidas} aula(s) pedidas por semana · salve as aulas do dia para ver quantas cabem`;
    capEl.classList.toggle("tg-excesso", cap.porDia > 0 && cap.pedidas > cap.cabem);

    document.getElementById("tg-materias").innerHTML = lista.length
      ? lista
          .map((m) => {
            const prof = escola.pessoas.find((p) => p.perfil === "professor" && p.cpf === m.professor);
            return `<div class="at-aluno">
                      <div class="at-info"><strong>${escaparTexto(m.nome)}</strong>
                        <small>${m.aulas} aula${m.aulas === 1 ? "" : "s"} por semana · ${prof ? escaparTexto(prof.nome) : "qualquer professor da matéria"}</small></div>
                      <button class="ele-btn ele-btn-sec" data-tirar-materia="${escaparTexto(m.nome)}">remover</button>
                    </div>`;
          })
          .join("")
      : `<p class="lista-vazia">nenhuma matéria nesta turma ainda.</p>`;

    // só as matérias da escola que a turma ainda não tem
    const disponiveis = Horario.materiasDaEscola(escola).filter((m) => !lista.some((x) => x.nome === m));
    const formEl = document.getElementById("tg-form-materia");
    if (Horario.materiasDaEscola(escola).length === 0) {
      formEl.innerHTML = `<p class="lista-vazia">a escola ainda não cadastrou matérias.<br>cadastre em "dias e matérias".</p>`;
      return;
    }
    materiaSel.innerHTML = disponiveis.length
      ? `<option value="" disabled selected>escolha a matéria</option>` +
        disponiveis.map((m) => `<option>${escaparTexto(m)}</option>`).join("")
      : `<option value="" disabled selected>todas as matérias já estão na turma</option>`;
    desenharProfessores();
  }

  function desenharProfessores() {
    const escola = Escola.buscarEscola(escolaId);
    const profs = materiaSel.value ? Horario.professoresDaMateria(escola, materiaSel.value) : [];
    profSel.innerHTML =
      `<option value="">qualquer professor da matéria</option>` +
      profs.map((p) => `<option value="${p.cpf}">${escaparTexto(p.nome)}</option>`).join("");
  }
  materiaSel.addEventListener("change", desenharProfessores);

  document.getElementById("tg-add-materia").addEventListener("click", () => {
    const r = Horario.adicionarMateriaNaTurma(escolaId, nomeTurma, {
      nome: materiaSel.value,
      aulas: document.getElementById("tg-aulas-sem").value,
      professor: profSel.value,
    });
    if (!r.ok) {
      showError(erroMateria, r.erro);
      return;
    }
    erroMateria.hidden = true;
    mostrarAviso(avisoEl, "");
    desenharMaterias();
  });

  document.getElementById("tg-materias").addEventListener("click", (e) => {
    const botao = e.target.closest("[data-tirar-materia]");
    if (!botao) return;
    Horario.removerMateriaDaTurma(escolaId, nomeTurma, botao.dataset.tirarMateria);
    desenharMaterias();
  });

  desenharAulas();
  desenharMaterias();
}

function initTurmaGrade() { iniciarTurmaGrade("escola"); }
function initTurmaGradeGestao() { iniciarTurmaGrade("gestao"); }

/* =========================================================
   GESTÃO: HORÁRIO ESCOLAR (gerar, ver, salvar)
   ========================================================= */

/** Tabela de uma turma: uma linha por aula, uma coluna por dia. */
function htmlTabelaDaTurma(horario, turma) {
  const dias = horario.dias;
  const celulas = horario.grade[turma];
  if (!celulas) return `<p class="lista-vazia">esta turma não tem aulas no horário.<br>configure as aulas e as matérias dela e gere de novo.</p>`;

  const linhas = celulas[dias[0]].length;
  let corpo = "";
  for (let i = 0; i < linhas; i++) {
    const ref = celulas[dias[0]][i];
    corpo += `<tr><th>${ref.inicio}<br><small>${ref.fim}</small></th>`;
    dias.forEach((dia) => {
      const c = celulas[dia][i];
      if (c.intervalo) corpo += `<td class="hg-intervalo">intervalo</td>`;
      else if (c.vazio) corpo += `<td class="hg-vazio">livre</td>`;
      else corpo += `<td><strong>${escaparTexto(c.materia)}</strong><br><small>${escaparTexto(c.professorNome)}</small></td>`;
    });
    corpo += `</tr>`;
  }
  const cabecalho = dias.map((d) => `<th>${Horario.DIAS.find((x) => x.id === d).curto}</th>`).join("");
  return `<table class="hg-tabela"><thead><tr><th></th>${cabecalho}</tr></thead><tbody>${corpo}</tbody></table>`;
}

function initHorarioGestao() {
  ligarNavegacao();

  const escolaInicial = escolaDoContexto("gestao");
  if (!escolaInicial) {
    document.getElementById("hg-corpo").innerHTML =
      `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    return;
  }
  const escolaId = escolaInicial.id;
  document.getElementById("hg-escola").textContent = escolaInicial.nome;

  const turmaSel = document.getElementById("hg-turma");
  const previaEl = document.getElementById("hg-previa");
  let previa = null; // resultado gerado, ainda não salvo

  const marca = (pronto) => `<span class="st ${pronto ? "st-ok" : "st-pend"}">${pronto ? "pronto" : "falta algo"}</span>`;

  /* ---------- passo 1: preparar ---------- */
  function desenharPreparacao() {
    const escola = Escola.buscarEscola(escolaId);

    // dias de aula e matérias
    const dias = Horario.diasLetivos(escola).map((d) => Horario.DIAS.find((x) => x.id === d).curto);
    const materias = Horario.materiasDaEscola(escola);
    document.getElementById("hg-sum-letivo").innerHTML =
      `dias de aula e matérias · ${dias.length} dias · ${materias.length} matéria${materias.length === 1 ? "" : "s"} ${marca(materias.length > 0)}`;
    document.getElementById("hg-letivo").innerHTML = `
      <p><strong>dias:</strong> ${dias.join(", ")}</p>
      <p><strong>matérias:</strong> ${materias.length ? materias.map(escaparTexto).join(", ") : "nenhuma ainda"}</p>
      <button class="btn-ghost" data-ir-direto="letivo-gestao">editar dias e matérias</button>`;

    // turmas
    const prontas = escola.turmas.filter((t) => {
      const cap = Horario.capacidadeDaTurma(escola, t);
      return cap.porDia > 0 && (t.materias || []).length > 0 && cap.pedidas <= cap.cabem;
    });
    document.getElementById("hg-sum-turmas").innerHTML =
      `turmas · ${prontas.length} de ${escola.turmas.length} prontas ${marca(escola.turmas.length > 0 && prontas.length === escola.turmas.length)}`;
    document.getElementById("hg-turmas-lista").innerHTML = escola.turmas.length
      ? escola.turmas
          .map((t) => {
            const cap = Horario.capacidadeDaTurma(escola, t);
            const pronta = prontas.includes(t);
            const detalhe = cap.porDia === 0
              ? "sem aulas do dia definidas"
              : `${cap.porDia} aulas/dia · ${(t.materias || []).length} matérias · ${cap.pedidas} pedidas, cabem ${cap.cabem}`;
            return `<div class="at-aluno">
                      <div class="at-info"><strong>${escaparTexto(t.nome)}</strong> ${marca(pronta)}<small>${detalhe}</small></div>
                      <button class="ele-btn" data-config-turma="${escaparTexto(t.nome)}">configurar</button>
                    </div>`;
          })
          .join("")
      : `<p class="lista-vazia">a escola ainda não tem turmas.<br>peça para o login da escola criá-las.</p>`;

    // professores
    const profs = Horario.professoresDaEscola(escola);
    const profPronto = (p) => (p.materias || []).length > 0 && Object.keys(p.disponibilidade || {}).length > 0;
    document.getElementById("hg-sum-profs").innerHTML =
      `professores · ${profs.filter(profPronto).length} de ${profs.length} prontos ${marca(profs.length > 0 && profs.every(profPronto))}`;
    document.getElementById("hg-profs").innerHTML = profs.length
      ? profs
          .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
          .map((p) => {
            const dias = Object.keys(p.disponibilidade || {}).length;
            const detalhe = `${(p.materias || []).length ? escaparTexto(p.materias.join(", ")) : "sem matérias"} · ${dias ? dias + " dia" + (dias === 1 ? "" : "s") + " disponíveis" : "sem disponibilidade"}`;
            return `<div class="at-aluno">
                      <div class="at-info"><strong>${escaparTexto(p.nome)}</strong> ${marca(profPronto(p))}<small>${detalhe}</small></div>
                      <button class="ele-btn" data-edit-prof="${p.cpf}">editar</button>
                    </div>`;
          })
          .join("")
      : `<p class="lista-vazia">a escola ainda não cadastrou professores.</p>`;
  }

  function avisosDaConfiguracao(escola) {
    const avisos = [];
    // dia de aula em que nenhum professor disponibilizou horário
    const profs = Horario.professoresDaEscola(escola);
    if (profs.length) {
      Horario.diasLetivos(escola).forEach((dia) => {
        if (!profs.some((p) => ((p.disponibilidade || {})[dia] || []).length)) {
          avisos.push(`nenhum professor está disponível em ${Horario.nomeDoDia(dia)}: esse dia ficará sem aulas.`);
        }
      });
    }
    escola.turmas.forEach((t) => {
      const cap = Horario.capacidadeDaTurma(escola, t);
      if ((t.materias || []).length && cap.porDia && cap.pedidas > cap.cabem) {
        avisos.push(`${t.nome}: pede ${cap.pedidas} aulas, mas só cabem ${cap.cabem} na semana.`);
      }
      (t.materias || []).forEach((m) => {
        if (!m.professor && Horario.professoresDaMateria(escola, m.nome).length === 0) {
          avisos.push(`${t.nome}: nenhum professor marcou ${m.nome}.`);
        }
      });
    });
    return avisos;
  }

  function desenharTudo() {
    const escola = Escola.buscarEscola(escolaId);
    desenharPreparacao();

    const avisos = avisosDaConfiguracao(escola);
    document.getElementById("hg-avisos").innerHTML = avisos.length
      ? `<div class="hint hint-warn"><strong>antes de gerar, repare:</strong><ul class="hg-lista">${avisos
          .slice(0, 8)
          .map((a) => `<li>${escaparTexto(a)}</li>`)
          .join("")}${avisos.length > 8 ? `<li>e mais ${avisos.length - 8}...</li>` : ""}</ul></div>`
      : "";

    const anterior = turmaSel.value;
    turmaSel.innerHTML = escola.turmas.length
      ? escola.turmas.map((t) => `<option value="${escaparTexto(t.nome)}">${escaparTexto(t.nome)}</option>`).join("")
      : `<option value="">nenhuma turma</option>`;
    if (anterior && escola.turmas.some((t) => t.nome === anterior)) turmaSel.value = anterior;
    else if (state.turmaEditando && escola.turmas.some((t) => t.nome === state.turmaEditando)) turmaSel.value = state.turmaEditando;

    desenharTabela();
  }

  /* ---------- passo 3: ver o horário ---------- */
  function desenharTabela() {
    const turma = turmaSel.value;
    const horario = previa || Horario.lerHorario(escolaId);
    const estado = document.getElementById("hg-estado");
    const tabela = document.getElementById("hg-tabela");
    document.getElementById("hg-apagar").hidden = !(Horario.lerHorario(escolaId) && !previa);

    if (!horario) {
      estado.textContent = "nenhum horário salvo ainda.";
      tabela.innerHTML = "";
      return;
    }
    estado.textContent = previa
      ? "prévia: ainda não foi salva."
      : `horário salvo em ${dataCurta(horario.geradoEm)}.`;
    tabela.innerHTML = turma ? htmlTabelaDaTurma(horario, turma) : "";
  }

  /* ---------- passo 2: gerar ---------- */
  document.getElementById("hg-gerar").addEventListener("click", () => {
    previa = Horario.gerar(escolaId);
    previaEl.hidden = false;

    const info = document.getElementById("hg-previa-info");
    const botoes = previaEl.querySelector(".tg-botoes");
    if (previa.total === 0) {
      info.textContent = "não há nada para gerar: configure aulas e matérias em alguma turma (passo 1).";
      document.getElementById("hg-pendencias").innerHTML = "";
      previa = null;
      botoes.hidden = true;
      desenharTabela();
      return;
    }
    botoes.hidden = false;
    info.textContent = `${previa.colocadas} de ${previa.total} aulas foram colocadas.` +
      (previa.pendencias.length ? " veja abaixo o que ficou de fora." : " tudo coube!");

    document.getElementById("hg-pendencias").innerHTML = previa.pendencias.length
      ? `<ul class="hg-lista">${previa.pendencias
          .map((p) => `<li><strong>${escaparTexto(p.turma)} · ${escaparTexto(p.materia)}</strong>: faltam ${p.faltam} aula(s) — ${escaparTexto(p.motivo)}</li>`)
          .join("")}</ul>`
      : "";
    desenharTabela();
  });

  document.getElementById("hg-salvar").addEventListener("click", () => {
    if (!previa) return;
    Horario.salvarHorario(escolaId, previa);
    previa = null;
    previaEl.hidden = true;
    desenharTabela();
  });

  document.getElementById("hg-descartar").addEventListener("click", () => {
    previa = null;
    previaEl.hidden = true;
    desenharTabela();
  });

  document.getElementById("hg-apagar").addEventListener("click", () => {
    if (!confirm("Apagar o horário salvo? Alunos e professores deixam de vê-lo até você gerar outro.")) return;
    Escola.atualizarEscola(escolaId, (e) => delete e.horario);
    desenharTabela();
  });

  turmaSel.addEventListener("change", () => {
    state.turmaEditando = turmaSel.value;
    desenharTabela();
  });

  // botões dentro dos blocos do passo 1
  document.getElementById("hg-corpo").addEventListener("click", (e) => {
    const direto = e.target.closest("[data-ir-direto]");
    if (direto) {
      Router.navigate(direto.dataset.irDireto);
      return;
    }
    const turma = e.target.closest("[data-config-turma]");
    if (turma) {
      state.turmaEditando = turma.dataset.configTurma;
      Router.navigate("turma-grade-gestao");
      return;
    }
    const prof = e.target.closest("[data-edit-prof]");
    if (prof) {
      state.professorEditando = prof.dataset.editProf;
      Router.navigate("disponibilidade-gestao");
    }
  });

  desenharTudo();
}

/* =========================================================
   PROFESSOR: MATÉRIAS E DISPONIBILIDADE
   ========================================================= */
function iniciarDisponibilidade(contexto) {
  ligarNavegacao();

  let conta;
  let escola;
  if (contexto === "gestao") {
    // a gestão preenche no lugar de um professor da escola dela
    escola = escolaDoContexto("gestao");
    const pessoa = escola && escola.pessoas.find((p) => p.perfil === "professor" && p.cpf === state.professorEditando);
    if (!pessoa) {
      Router.replace("horario-gestao");
      return;
    }
    conta = { cpf: pessoa.cpf, username: pessoa.nome };
  } else {
    conta = contaAgora();
    escola = Escola.buscarEscola(conta.escola);
  }
  const materiasEl = document.getElementById("pd-materias");
  const diasEl = document.getElementById("pd-dias");
  const erroEl = document.getElementById("pd-erro");
  const avisoEl = document.getElementById("pd-aviso");

  if (!escola) {
    materiasEl.innerHTML = `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    document.getElementById("pd-salvar").hidden = true;
    return;
  }
  document.getElementById("pd-escola").textContent = contexto === "gestao" ? conta.username : escola.nome;

  const perfil = Horario.perfilDoProfessor(escola, conta.cpf);
  const marcadas = new Set(perfil.materias);
  const disp = {};
  Object.entries(perfil.disponibilidade).forEach(([dia, faixas]) => (disp[dia] = faixas.map((f) => ({ ...f }))));

  const catalogo = Horario.materiasDaEscola(escola);
  materiasEl.innerHTML = catalogo.length
    ? catalogo
        .map(
          (m) => `<label class="pd-check">
                    <input type="checkbox" data-materia="${escaparTexto(m)}" ${marcadas.has(m) ? "checked" : ""} />
                    <span>${escaparTexto(m)}</span></label>`
        )
        .join("")
    : `<p class="lista-vazia">a escola ainda não cadastrou matérias.<br>peça para a escola cadastrar.</p>`;

  materiasEl.addEventListener("change", (e) => {
    const campo = e.target.closest("input[data-materia]");
    if (!campo) return;
    if (campo.checked) marcadas.add(campo.dataset.materia);
    else marcadas.delete(campo.dataset.materia);
  });

  const letivos = Horario.diasLetivos(escola);

  function desenharDias() {
    diasEl.innerHTML = letivos
      .map(
        (dia) => `
        <div class="pd-dia">
          <div class="pd-dia-topo">
            <strong>${Horario.nomeDoDia(dia)}</strong>
            <button class="btn-ghost" data-add="${dia}">+ faixa</button>
          </div>
          ${
            (disp[dia] || []).length
              ? disp[dia]
                  .map(
                    (f, i) => `<div class="tg-aula">
                      <input class="input" type="time" data-dia="${dia}" data-i="${i}" data-campo="inicio" value="${f.inicio}" aria-label="início" />
                      <span>–</span>
                      <input class="input" type="time" data-dia="${dia}" data-i="${i}" data-campo="fim" value="${f.fim}" aria-label="fim" />
                      <button class="ele-btn ele-btn-sec" data-tirar="${dia}|${i}" aria-label="remover">×</button>
                    </div>`
                  )
                  .join("")
              : `<p class="muted">indisponível</p>`
          }
        </div>`
      )
      .join("");
  }

  diasEl.addEventListener("input", (e) => {
    const campo = e.target.closest("input[data-dia]");
    if (campo) disp[campo.dataset.dia][Number(campo.dataset.i)][campo.dataset.campo] = campo.value;
  });
  diasEl.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    if (add) {
      (disp[add.dataset.add] = disp[add.dataset.add] || []).push({ inicio: "07:00", fim: "12:00" });
      desenharDias();
      return;
    }
    const tirar = e.target.closest("[data-tirar]");
    if (tirar) {
      const [dia, i] = tirar.dataset.tirar.split("|");
      disp[dia].splice(Number(i), 1);
      desenharDias();
    }
  });

  document.getElementById("pd-salvar").addEventListener("click", () => {
    const r = Horario.salvarPerfilDoProfessor(escola.id, conta.cpf, {
      materias: Array.from(marcadas),
      disponibilidade: disp,
    });
    if (!r.ok) {
      showError(erroEl, r.erro);
      mostrarAviso(avisoEl, "");
      return;
    }
    erroEl.hidden = true;
    mostrarAviso(
      avisoEl,
      contexto === "gestao"
        ? `salvo para ${conta.username}.`
        : "salvo! a gestão já pode usar isso no horário automático."
    );
    // a lista pode ter sido reorganizada (faixas juntadas)
    const novo = Horario.perfilDoProfessor(Escola.buscarEscola(escola.id), conta.cpf);
    Object.keys(disp).forEach((k) => delete disp[k]);
    Object.entries(novo.disponibilidade).forEach(([dia, faixas]) => (disp[dia] = faixas.map((f) => ({ ...f }))));
    desenharDias();
  });

  desenharDias();
}

function initProfessorDisponibilidade() { iniciarDisponibilidade("professor"); }
function initDisponibilidadeGestao() { iniciarDisponibilidade("gestao"); }

/* =========================================================
   VER O HORÁRIO SALVO (aluno e professor)
   ========================================================= */
function iniciarQuadro(tipo) {
  ligarNavegacao();

  const conta = contaAgora();
  const escola = Escola.buscarEscola(conta.escola);
  const diasEl = document.getElementById("hv-dias");
  const listaEl = document.getElementById("hv-lista");
  const infoEl = document.getElementById("hv-info");

  if (!escola) {
    listaEl.innerHTML = `<p class="lista-vazia">esta conta é de antes do cadastro de escolas.</p>`;
    return;
  }
  document.getElementById("hv-escola").textContent = tipo === "aluno" ? conta.turma || "sem turma" : escola.nome;

  const horario = Horario.lerHorario(escola.id);
  if (!horario) {
    listaEl.innerHTML = `<p class="lista-vazia">a gestão ainda não salvou o horário da escola.</p>`;
    return;
  }
  if (tipo === "aluno" && !conta.turma) {
    listaEl.innerHTML = `<p class="lista-vazia">você ainda não está em nenhuma turma.</p>`;
    return;
  }
  infoEl.textContent = `horário salvo em ${dataCurta(horario.geradoEm)}.`;

  const doProfessor = tipo === "professor" ? Horario.aulasDoProfessor(horario, conta.cpf) : null;

  const hoje = new Date().getDay();
  let selecionado = horario.dias.includes(hoje) ? hoje : horario.dias[0];

  function desenhar() {
    diasEl.innerHTML = horario.dias
      .map((d) => `<button class="chip ${d === selecionado ? "chip-ativo" : ""}" data-dia="${d}">${Horario.DIAS.find((x) => x.id === d).curto}</button>`)
      .join("");

    let html = "";
    if (tipo === "aluno") {
      const celulas = Horario.aulasDoDia(horario, conta.turma, selecionado);
      if (celulas.length === 0) {
        html = `<p class="lista-vazia">sua turma não tem aulas no horário.</p>`;
      } else {
        let n = 0;
        html = celulas
          .map((c) => {
            if (c.intervalo) return `<div class="barra-horario hv-intervalo"><span class="nav-label">${c.inicio}–${c.fim} · intervalo</span></div>`;
            n += 1;
            if (c.vazio) return `<div class="barra-horario hv-livre"><span class="nav-label">${c.inicio}–${c.fim} · aula livre</span></div>`;
            return `<div class="barra-horario"><span class="nav-label">${c.inicio}–${c.fim} · <strong>${escaparTexto(c.materia)}</strong> — ${escaparTexto(c.professorNome)}</span></div>`;
          })
          .join("");
      }
    } else {
      const lista = doProfessor[selecionado] || [];
      html = lista.length
        ? lista
            .map((a) => `<div class="barra-horario"><span class="nav-label">${a.inicio}–${a.fim} · <strong>${escaparTexto(a.materia)}</strong> — ${escaparTexto(a.turma)}</span></div>`)
            .join("")
        : `<p class="lista-vazia">sem aulas neste dia.</p>`;
    }
    listaEl.innerHTML = html;
  }

  diasEl.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-dia]");
    if (!botao) return;
    selecionado = Number(botao.dataset.dia);
    desenhar();
  });

  desenhar();
}

function initHorarioTurmas() { iniciarQuadro("aluno"); }
function initHorarioProfessor() { iniciarQuadro("professor"); }

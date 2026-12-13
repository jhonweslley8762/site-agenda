/* =========================================================
   HORARIO.JS
   ---------------------------------------------------------
   Tudo sobre o horário escolar:

     - dias letivos da escola (segunda a sexta; sábado e domingo
       só se a escola tiver aula)
     - catálogo de matérias da escola
     - por turma: as aulas do dia (início e fim de cada uma) e as
       matérias (quantas aulas por semana, e o professor)
     - por professor: matérias que ensina e disponibilidade
       (dias + faixas de horário)
     - o GERADOR AUTOMÁTICO de horário

   Os dados ficam dentro da própria escola (Escola.buscarEscola):

     escola.dias       → [1,2,3,4,5]  (0 = domingo ... 6 = sábado)
     escola.materias   → ["Matemática", "Português", ...]
     escola.turmas[i]  → { nome, nivel,
                           aulas:    [{ inicio, fim, intervalo }],
                           materias: [{ nome, aulas, professor }] }
     escola.pessoas[i] (professor) → { materias: [], disponibilidade:
                           { 1: [{ inicio, fim }], 3: [...] } }
     escola.horario    → resultado salvo do gerador
   ========================================================= */

const Horario = (() => {
  const DIAS = [
    { id: 1, nome: "segunda-feira", curto: "seg" },
    { id: 2, nome: "terça-feira", curto: "ter" },
    { id: 3, nome: "quarta-feira", curto: "qua" },
    { id: 4, nome: "quinta-feira", curto: "qui" },
    { id: 5, nome: "sexta-feira", curto: "sex" },
    { id: 6, nome: "sábado", curto: "sáb" },
    { id: 0, nome: "domingo", curto: "dom" },
  ];
  const DIAS_PADRAO = [1, 2, 3, 4, 5];

  function nomeDoDia(id) {
    return DIAS.find((d) => d.id === id).nome;
  }

  /* ---------- horas ---------- */
  function horaValida(h) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(h || "");
  }
  function paraMin(h) {
    const [a, b] = h.split(":").map(Number);
    return a * 60 + b;
  }
  function deMin(min) {
    const h = String(Math.floor(min / 60)).padStart(2, "0");
    const m = String(min % 60).padStart(2, "0");
    return `${h}:${m}`;
  }

  /* ---------- dias letivos ---------- */
  function diasLetivos(escola) {
    const lista = escola.dias && escola.dias.length ? escola.dias : DIAS_PADRAO;
    return DIAS.map((d) => d.id).filter((id) => lista.includes(id)); // segunda → domingo
  }

  function definirDiasLetivos(escolaId, dias) {
    dias = dias.map(Number).filter((d) => DIAS.some((x) => x.id === d));
    if (dias.length === 0) return { ok: false, erro: "Escolha pelo menos um dia de aula." };
    Escola.atualizarEscola(escolaId, (e) => (e.dias = dias));
    return { ok: true };
  }

  /* ---------- matérias da escola ---------- */
  function materiasDaEscola(escola) {
    return escola.materias || [];
  }

  function adicionarMateria(escolaId, nome) {
    nome = (nome || "").trim().replace(/\s+/g, " ");
    if (nome.length < 2 || nome.length > 40) {
      return { ok: false, erro: "Informe o nome da matéria (2 a 40 letras)." };
    }
    const escola = Escola.buscarEscola(escolaId);
    if (materiasDaEscola(escola).some((m) => m.toLowerCase() === nome.toLowerCase())) {
      return { ok: false, erro: "Essa matéria já está na lista." };
    }
    Escola.atualizarEscola(escolaId, (e) => (e.materias = [...materiasDaEscola(e), nome]));
    return { ok: true };
  }

  /** Apagar a matéria tira ela das turmas e dos professores também. */
  function removerMateria(escolaId, nome) {
    Escola.atualizarEscola(escolaId, (e) => {
      e.materias = materiasDaEscola(e).filter((m) => m !== nome);
      e.turmas.forEach((t) => (t.materias = (t.materias || []).filter((m) => m.nome !== nome)));
      e.pessoas.forEach((p) => {
        if (p.materias) p.materias = p.materias.filter((m) => m !== nome);
      });
      Notas.apagarMateria(e, nome);
      Videos.apagarMateria(e, nome);
    });
  }

  /* ---------- aulas do dia de uma turma ---------- */
  function turmaDaEscola(escola, nome) {
    return escola.turmas.find((t) => t.nome === nome) || null;
  }

  function aulasDaTurma(turma) {
    return turma.aulas || [];
  }

  /** Cria aulas seguidas: ex.: 5 aulas de 50 min a partir das 07:30. */
  function aulasSequenciais({ inicio, quantidade, duracao }) {
    quantidade = Number(quantidade);
    duracao = Number(duracao);
    if (!horaValida(inicio)) return { ok: false, erro: "Informe o horário da primeira aula." };
    if (!(quantidade >= 1 && quantidade <= 15)) return { ok: false, erro: "A quantidade de aulas deve ficar entre 1 e 15." };
    if (!(duracao >= 10 && duracao <= 240)) return { ok: false, erro: "A duração deve ficar entre 10 e 240 minutos." };

    const aulas = [];
    let atual = paraMin(inicio);
    for (let i = 0; i < quantidade; i++) {
      if (atual + duracao > 24 * 60) return { ok: false, erro: "As aulas passam da meia-noite." };
      aulas.push({ inicio: deMin(atual), fim: deMin(atual + duracao), intervalo: false });
      atual += duracao;
    }
    return { ok: true, aulas };
  }

  /** Confere horários válidos, em ordem e sem sobreposição. */
  function validarAulas(aulas) {
    for (let i = 0; i < aulas.length; i++) {
      const a = aulas[i];
      if (!horaValida(a.inicio) || !horaValida(a.fim)) {
        return `Preencha o início e o fim de todas as linhas (linha ${i + 1}).`;
      }
      if (paraMin(a.inicio) >= paraMin(a.fim)) {
        return `Na linha ${i + 1}, o fim precisa ser depois do início.`;
      }
      if (i > 0 && paraMin(a.inicio) < paraMin(aulas[i - 1].fim)) {
        return `A linha ${i + 1} começa antes de a linha ${i} terminar.`;
      }
    }
    return null;
  }

  function definirAulas(escolaId, nomeTurma, aulas) {
    aulas = aulas.map((a) => ({
      inicio: a.inicio,
      fim: a.fim,
      intervalo: Boolean(a.intervalo),
    }));
    const erro = validarAulas(aulas);
    if (erro) return { ok: false, erro };
    Escola.atualizarEscola(escolaId, (e) => (turmaDaEscola(e, nomeTurma).aulas = aulas));
    return { ok: true };
  }

  /* ---------- matérias de uma turma ---------- */
  function professoresDaEscola(escola) {
    return escola.pessoas.filter((p) => p.perfil === "professor");
  }

  function professoresDaMateria(escola, materia) {
    return professoresDaEscola(escola).filter((p) => (p.materias || []).includes(materia));
  }

  function adicionarMateriaNaTurma(escolaId, nomeTurma, { nome, aulas, professor }) {
    const escola = Escola.buscarEscola(escolaId);
    const turma = turmaDaEscola(escola, nomeTurma);
    aulas = Number(aulas);

    if (!materiasDaEscola(escola).includes(nome)) return { ok: false, erro: "Escolha uma matéria da lista." };
    if (!Number.isInteger(aulas) || aulas < 1 || aulas > 20) {
      return { ok: false, erro: "As aulas por semana devem ficar entre 1 e 20." };
    }
    if ((turma.materias || []).some((m) => m.nome === nome)) {
      return { ok: false, erro: "Essa matéria já está na turma." };
    }
    if (professor && !professoresDaMateria(escola, nome).some((p) => p.cpf === professor)) {
      return { ok: false, erro: `Esse professor ainda não marcou ${nome} como matéria dele.` };
    }
    Escola.atualizarEscola(escolaId, (e) => {
      const t = turmaDaEscola(e, nomeTurma);
      t.materias = [...(t.materias || []), { nome, aulas, professor: professor || "" }];
    });
    return { ok: true };
  }

  function removerMateriaDaTurma(escolaId, nomeTurma, nome) {
    Escola.atualizarEscola(escolaId, (e) => {
      const t = turmaDaEscola(e, nomeTurma);
      t.materias = (t.materias || []).filter((m) => m.nome !== nome);
    });
  }

  /** Quantas aulas cabem na semana (sem contar intervalos) e quantas foram pedidas. */
  function capacidadeDaTurma(escola, turma) {
    const porDia = aulasDaTurma(turma).filter((a) => !a.intervalo).length;
    const cabem = porDia * diasLetivos(escola).length;
    const pedidas = (turma.materias || []).reduce((soma, m) => soma + m.aulas, 0);
    return { porDia, cabem, pedidas };
  }

  /* ---------- perfil do professor: matérias e disponibilidade ---------- */
  function perfilDoProfessor(escola, cpf) {
    const pessoa = escola.pessoas.find((p) => p.perfil === "professor" && p.cpf === cpf);
    return {
      materias: (pessoa && pessoa.materias) || [],
      disponibilidade: (pessoa && pessoa.disponibilidade) || {},
    };
  }

  /** Junta faixas que se tocam (08:00-10:00 + 09:00-12:00 → 08:00-12:00). */
  function juntarFaixas(faixas) {
    const ordenadas = faixas
      .map((f) => ({ ini: paraMin(f.inicio), fim: paraMin(f.fim) }))
      .sort((a, b) => a.ini - b.ini);
    const resultado = [];
    ordenadas.forEach((f) => {
      const ultima = resultado[resultado.length - 1];
      if (ultima && f.ini <= ultima.fim) ultima.fim = Math.max(ultima.fim, f.fim);
      else resultado.push({ ...f });
    });
    return resultado.map((f) => ({ inicio: deMin(f.ini), fim: deMin(f.fim) }));
  }

  function salvarPerfilDoProfessor(escolaId, cpf, { materias, disponibilidade }) {
    const escola = Escola.buscarEscola(escolaId);
    if (!escola.pessoas.some((p) => p.perfil === "professor" && p.cpf === cpf)) {
      return { ok: false, erro: "Professor não encontrado nesta escola." };
    }
    const catalogo = materiasDaEscola(escola);
    if (materias.some((m) => !catalogo.includes(m))) {
      return { ok: false, erro: "Há matéria que a escola não tem." };
    }

    const limpa = {};
    for (const dia of diasLetivos(escola)) {
      const faixas = disponibilidade[dia] || [];
      for (const f of faixas) {
        if (!horaValida(f.inicio) || !horaValida(f.fim)) {
          return { ok: false, erro: `Preencha os horários de ${nomeDoDia(dia)}.` };
        }
        if (paraMin(f.inicio) >= paraMin(f.fim)) {
          return { ok: false, erro: `Em ${nomeDoDia(dia)}, o fim precisa ser depois do início.` };
        }
      }
      if (faixas.length) limpa[dia] = juntarFaixas(faixas);
    }

    Escola.atualizarEscola(escolaId, (e) => {
      const pessoa = e.pessoas.find((p) => p.perfil === "professor" && p.cpf === cpf);
      pessoa.materias = materias;
      pessoa.disponibilidade = limpa;
      // matérias que ele deixou de ensinar saem da atribuição nas turmas
      e.turmas.forEach((t) =>
        (t.materias || []).forEach((m) => {
          if (m.professor === cpf && !materias.includes(m.nome)) m.professor = "";
        })
      );
    });
    return { ok: true };
  }

  /* ---------- gerador automático ---------- */

  // Sorteio com semente: o mesmo horário sai igual se nada mudar.
  function mulberry32(semente) {
    let a = semente;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Monta o horário de TODAS as turmas ao mesmo tempo (assim um professor
   * nunca fica em duas turmas no mesmo horário).
   *
   * Regras:
   *  - a aula só cai num dia letivo e numa aula (não intervalo) da turma;
   *  - o professor precisa lecionar a matéria e estar disponível naquela faixa;
   *  - o professor não pode estar em outra turma ao mesmo tempo;
   *  - se a turma fixou um professor para a matéria, só ele serve;
   *  - prefere espalhar a matéria em dias diferentes e evitar duas aulas
   *    seguidas da mesma matéria;
   *  - se uma aula não cabe, tenta mover outra para abrir espaço.
   * Faz várias tentativas com ordens diferentes e fica com a melhor.
   */
  function gerar(escolaId, tentativas = 40) {
    const escola = Escola.buscarEscola(escolaId);
    const dias = diasLetivos(escola);
    const professores = professoresDaEscola(escola);
    const profPorCpf = Object.fromEntries(professores.map((p) => [p.cpf, p]));
    const turmas = escola.turmas.filter((t) => (t.materias || []).length > 0);

    // aulas de cada turma (sem os intervalos), com o índice na lista completa
    const slotsDe = {};
    turmas.forEach((t) => {
      slotsDe[t.nome] = aulasDaTurma(t)
        .map((a, i) => ({ i, ini: paraMin(a.inicio), fim: paraMin(a.fim), intervalo: a.intervalo }))
        .filter((a) => !a.intervalo);
    });

    // cada aula semanal pedida vira um item
    const pedidos = [];
    turmas.forEach((t) =>
      t.materias.forEach((m) => {
        const cands = m.professor
          ? [m.professor]
          : professoresDaMateria(escola, m.nome).map((p) => p.cpf);
        for (let k = 0; k < m.aulas; k++) {
          pedidos.push({ id: `${t.nome}|${m.nome}|${k}`, turma: t.nome, materia: m.nome, cands });
        }
      })
    );

    function disponivel(cpf, dia, slot) {
      const faixas = (profPorCpf[cpf] && profPorCpf[cpf].disponibilidade[dia]) || [];
      return faixas.some((f) => paraMin(f.inicio) <= slot.ini && paraMin(f.fim) >= slot.fim);
    }

    function tentar(semente) {
      const rng = mulberry32(semente);
      const ocupada = {};     // "turma|dia|i" → pedido
      const agenda = {};      // cpf → [{ dia, ini, fim, pedido }]
      const lugar = new Map(); // pedido.id → { dia, slot, cpf }
      const carga = {};       // cpf → total de aulas
      const materiaDia = {};  // "turma|materia|dia" → aulas

      const chave = (turma, dia, i) => `${turma}|${dia}|${i}`;

      function profLivre(cpf, dia, slot) {
        return !(agenda[cpf] || []).some((x) => x.dia === dia && x.ini < slot.fim && slot.ini < x.fim);
      }

      function colocar(p, dia, slot, cpf) {
        ocupada[chave(p.turma, dia, slot.i)] = p;
        (agenda[cpf] = agenda[cpf] || []).push({ dia, ini: slot.ini, fim: slot.fim, pedido: p });
        lugar.set(p.id, { dia, slot, cpf });
        carga[cpf] = (carga[cpf] || 0) + 1;
        const k = `${p.turma}|${p.materia}|${dia}`;
        materiaDia[k] = (materiaDia[k] || 0) + 1;
      }

      function remover(p) {
        const l = lugar.get(p.id);
        delete ocupada[chave(p.turma, l.dia, l.slot.i)];
        agenda[l.cpf] = agenda[l.cpf].filter((x) => x.pedido !== p);
        lugar.delete(p.id);
        carga[l.cpf] -= 1;
        materiaDia[`${p.turma}|${p.materia}|${l.dia}`] -= 1;
      }

      function pontuar(p, dia, slot, cpf) {
        let pontos = (materiaDia[`${p.turma}|${p.materia}|${dia}`] || 0) * 100 + (carga[cpf] || 0) + rng() * 3;
        [slot.i - 1, slot.i + 1].forEach((v) => {
          const vizinha = ocupada[chave(p.turma, dia, v)];
          if (vizinha && vizinha.materia === p.materia) pontos += 40;
        });
        return pontos;
      }

      function opcoes(p) {
        const lista = [];
        for (const dia of dias) {
          for (const slot of slotsDe[p.turma]) {
            if (ocupada[chave(p.turma, dia, slot.i)]) continue;
            for (const cpf of p.cands) {
              if (disponivel(cpf, dia, slot) && profLivre(cpf, dia, slot)) {
                lista.push({ dia, slot, cpf, pontos: pontuar(p, dia, slot, cpf) });
              }
            }
          }
        }
        return lista;
      }

      function embaralhar(lista) {
        for (let i = lista.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [lista[i], lista[j]] = [lista[j], lista[i]];
        }
        return lista;
      }

      /** Coloca a aula; se não houver lugar livre, tenta mover quem atrapalha. */
      function encaixar(p, fundo) {
        const livres = opcoes(p);
        if (livres.length) {
          const melhor = livres.reduce((a, b) => (b.pontos < a.pontos ? b : a));
          colocar(p, melhor.dia, melhor.slot, melhor.cpf);
          return true;
        }
        if (fundo >= 2) return false;

        // posições onde só UMA outra aula atrapalha
        const quase = [];
        for (const dia of dias) {
          for (const slot of slotsDe[p.turma]) {
            for (const cpf of p.cands) {
              if (!disponivel(cpf, dia, slot)) continue;
              const bloqueios = new Set();
              const naTurma = ocupada[chave(p.turma, dia, slot.i)];
              if (naTurma) bloqueios.add(naTurma);
              (agenda[cpf] || []).forEach((x) => {
                if (x.dia === dia && x.ini < slot.fim && slot.ini < x.fim) bloqueios.add(x.pedido);
              });
              if (bloqueios.size === 1) quase.push({ dia, slot, cpf, quem: [...bloqueios][0] });
            }
          }
        }
        for (const q of embaralhar(quase).slice(0, 30)) {
          const antes = lugar.get(q.quem.id);
          remover(q.quem);
          colocar(p, q.dia, q.slot, q.cpf);
          if (encaixar(q.quem, fundo + 1)) return true;
          remover(p); // não deu: desfaz
          colocar(q.quem, antes.dia, antes.slot, antes.cpf);
        }
        return false;
      }

      // as aulas mais "apertadas" primeiro (menos opções = mais difícil)
      const ordem = pedidos
        .map((p) => ({ p, folga: opcoes(p).length + (semente === 0 ? 0 : rng() * 8) }))
        .sort((a, b) => a.folga - b.folga)
        .map((x) => x.p);

      const faltam = [];
      ordem.forEach((p) => {
        if (!encaixar(p, 0)) faltam.push(p);
      });
      return { lugar, faltam };
    }

    let melhor = null;
    for (let s = 0; s < tentativas; s++) {
      const r = tentar(s);
      if (!melhor || r.faltam.length < melhor.faltam.length) melhor = r;
      if (r.faltam.length === 0) break;
    }

    // ---- monta a grade de cada turma: grade[turma][dia] = [célula, ...] ----
    const grade = {};
    turmas.forEach((t) => {
      grade[t.nome] = {};
      dias.forEach((dia) => {
        grade[t.nome][dia] = aulasDaTurma(t).map((a, i) => {
          const base = { inicio: a.inicio, fim: a.fim };
          if (a.intervalo) return { ...base, intervalo: true };
          const achada = pedidos.find((p) => {
            const l = melhor.lugar.get(p.id);
            return l && p.turma === t.nome && l.dia === dia && l.slot.i === i;
          });
          if (!achada) return { ...base, vazio: true };
          const cpf = melhor.lugar.get(achada.id).cpf;
          return { ...base, materia: achada.materia, professor: cpf, professorNome: profPorCpf[cpf].nome };
        });
      });
    });

    // ---- o que ficou de fora, com o motivo ----
    const pendencias = [];
    const contagem = {};
    melhor.faltam.forEach((p) => {
      const k = `${p.turma}|${p.materia}`;
      contagem[k] = contagem[k] || { turma: p.turma, materia: p.materia, faltam: 0, cands: p.cands };
      contagem[k].faltam += 1;
    });
    Object.values(contagem).forEach((c) => {
      let motivo = "não coube sem bater com outra aula ou com a disponibilidade dos professores.";
      if (c.cands.length === 0) {
        motivo = "nenhum professor marcou esta matéria como sua.";
      } else {
        const temHorario = c.cands.some((cpf) =>
          dias.some((dia) => slotsDe[c.turma].some((slot) => disponivel(cpf, dia, slot)))
        );
        if (!temHorario) motivo = "o professor não tem disponibilidade nos horários das aulas desta turma.";
      }
      pendencias.push({ turma: c.turma, materia: c.materia, faltam: c.faltam, motivo });
    });

    const total = pedidos.length;
    return {
      geradoEm: new Date().toISOString(),
      dias,
      grade,
      pendencias,
      total,
      colocadas: total - melhor.faltam.length,
    };
  }

  /* ---------- horário salvo ---------- */
  function lerHorario(escolaId) {
    const escola = Escola.buscarEscola(escolaId);
    return (escola && escola.horario) || null;
  }

  function salvarHorario(escolaId, resultado) {
    return Escola.atualizarEscola(escolaId, (e) => {
      e.horario = {
        geradoEm: resultado.geradoEm,
        dias: resultado.dias,
        grade: resultado.grade,
        pendencias: resultado.pendencias,
      };
    });
  }

  /** Aulas de um dia numa turma (com intervalos), ou [] se não houver. */
  function aulasDoDia(horario, turma, dia) {
    return (horario && horario.grade[turma] && horario.grade[turma][dia]) || [];
  }

  /** { dia: [{ inicio, fim, turma, materia }] } com as aulas de um professor. */
  function aulasDoProfessor(horario, cpf) {
    const porDia = {};
    if (!horario) return porDia;
    Object.entries(horario.grade).forEach(([turma, dias]) =>
      Object.entries(dias).forEach(([dia, celulas]) =>
        celulas.forEach((c) => {
          if (c.professor === cpf) {
            (porDia[dia] = porDia[dia] || []).push({
              inicio: c.inicio, fim: c.fim, turma, materia: c.materia,
            });
          }
        })
      )
    );
    Object.values(porDia).forEach((l) => l.sort((a, b) => paraMin(a.inicio) - paraMin(b.inicio)));
    return porDia;
  }

  return {
    DIAS,
    nomeDoDia,
    horaValida,
    paraMin,
    diasLetivos,
    definirDiasLetivos,
    materiasDaEscola,
    adicionarMateria,
    removerMateria,
    turmaDaEscola,
    aulasDaTurma,
    aulasSequenciais,
    definirAulas,
    professoresDaEscola,
    professoresDaMateria,
    adicionarMateriaNaTurma,
    removerMateriaDaTurma,
    capacidadeDaTurma,
    perfilDoProfessor,
    salvarPerfilDoProfessor,
    gerar,
    lerHorario,
    salvarHorario,
    aulasDoDia,
    aulasDoProfessor,
  };
})();

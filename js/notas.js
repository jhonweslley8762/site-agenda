/* =========================================================
   NOTAS.JS
   ---------------------------------------------------------
   Notas, média e aprovação.

   - A escola escolhe BIMESTRE (4 períodos) ou TRIMESTRE (3) e a
     média mínima para aprovação no ano (de 0 a 10).
   - Cada professor lança UMA nota por período, por matéria e por
     aluno (de 0 a 10, com uma casa decimal).
   - Média do ano = média das notas lançadas. Com todos os períodos
     lançados, o aluno é aprovado se a média (arredondada para uma
     casa decimal, como aparece no boletim) for >= à mínima.
   - Enquanto faltam períodos, o app calcula quanto o aluno precisa
     tirar, na média dos que faltam, para fechar o ano aprovado.

   Onde ficam os dados (dentro da escola):
     escola.periodos     → "bimestre" | "trimestre"
     escola.mediaMinima  → número (ex.: 6)
     escola.notas        → { cpfDoAluno: { "Matemática": [7.5, 8, null, null] } }
   As notas ficam ligadas ao ALUNO e à matéria (não à turma), então
   continuam valendo se o aluno trocar de turma.
   ========================================================= */

const Notas = (() => {
  const TIPOS = {
    bimestre: { quantidade: 4, singular: "bimestre", plural: "bimestres" },
    trimestre: { quantidade: 3, singular: "trimestre", plural: "trimestres" },
  };
  const MEDIA_PADRAO = 6;

  /* ---------- configuração da escola ---------- */
  function tipoDePeriodo(escola) {
    return TIPOS[escola.periodos] ? escola.periodos : "bimestre";
  }
  function quantidadeDePeriodos(escola) {
    return TIPOS[tipoDePeriodo(escola)].quantidade;
  }
  function nomeDoPeriodo(escola, indice) {
    return `${indice + 1}º ${TIPOS[tipoDePeriodo(escola)].singular}`;
  }
  function mediaMinima(escola) {
    return typeof escola.mediaMinima === "number" ? escola.mediaMinima : MEDIA_PADRAO;
  }

  /* ---------- números ---------- */
  /** 1 casa decimal. O 1e-9 evita erros como 5.95 virar 5.9. */
  function arredondar(n) {
    return Math.round(n * 10 + 1e-9) / 10;
  }
  function formatar(n) {
    return n === null || n === undefined
      ? "—"
      : n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  /** "7,5" | "7.5" | "" → { ok, valor } (valor null = em branco). */
  function interpretarNumero(texto) {
    const t = String(texto === undefined || texto === null ? "" : texto).trim().replace(",", ".");
    if (t === "") return { ok: true, valor: null };
    if (!/^\d+(\.\d+)?$/.test(t)) return { ok: false };
    const v = Number(t);
    if (v < 0 || v > 10) return { ok: false };
    return { ok: true, valor: arredondar(v) };
  }

  function temNotas(escola) {
    return Object.values(escola.notas || {}).some((porMateria) =>
      Object.values(porMateria).some((lista) => lista.some((n) => n !== null))
    );
  }

  function configurar(escolaId, { tipo, mediaMinima: textoMedia }) {
    const escola = Escola.buscarEscola(escolaId);
    if (!TIPOS[tipo]) return { ok: false, erro: "Escolha bimestre ou trimestre." };
    const media = interpretarNumero(textoMedia);
    if (!media.ok || media.valor === null) {
      return { ok: false, erro: "A média mínima precisa ser um número de 0 a 10 (ex.: 6,0)." };
    }
    if (tipo !== tipoDePeriodo(escola) && temNotas(escola)) {
      return {
        ok: false,
        erro: "Já existem notas lançadas, então não dá para trocar entre bimestre e trimestre.",
      };
    }
    Escola.atualizarEscola(escolaId, (e) => {
      e.periodos = tipo;
      e.mediaMinima = media.valor;
    });
    return { ok: true };
  }

  /* ---------- cálculo ---------- */
  function notasDoAluno(escola, cpf, materia) {
    const lista = ((escola.notas || {})[cpf] || {})[materia] || [];
    return Array.from({ length: quantidadeDePeriodos(escola) }, (_, i) =>
      lista[i] === undefined ? null : lista[i]
    );
  }

  /**
   * Situação de UMA matéria. Devolve:
   *   media      média das notas lançadas (ou null)
   *   completo   todos os períodos têm nota?
   *   situacao   "aprovado" | "reprovado" | "andamento"
   *   precisa    quanto tirar, na média dos períodos que faltam, para ser aprovado
   *   garantido  já está aprovado, mesmo tirando 0 no que falta
   *   impossivel nem tirando 10 no que falta chega à média
   */
  function calcular(escola, notas) {
    const periodos = notas.length;
    const minima = mediaMinima(escola);
    const lancadas = notas.filter((n) => n !== null);
    const soma = lancadas.reduce((a, b) => a + b, 0);

    const r = {
      notas,
      media: lancadas.length ? arredondar(soma / lancadas.length) : null,
      completo: lancadas.length === periodos,
      situacao: "andamento",
      precisa: null,
      garantido: false,
      impossivel: false,
    };

    if (r.completo) {
      r.situacao = r.media >= minima ? "aprovado" : "reprovado";
      return r;
    }

    // a média final arredondada precisa dar pelo menos "minima": total/periodos >= minima - 0.05
    const faltaSomar = (minima - 0.05) * periodos - soma;
    const porPeriodo = faltaSomar / (periodos - lancadas.length);
    if (porPeriodo <= 0) r.garantido = true;
    else if (porPeriodo > 10 + 1e-9) r.impossivel = true;
    else r.precisa = Math.ceil(porPeriodo * 10 - 1e-9) / 10;
    return r;
  }

  function situacaoGeral(linhas) {
    if (linhas.length === 0) return "semmaterias";
    if (linhas.some((l) => l.situacao === "reprovado")) return "reprovado";
    if (linhas.every((l) => l.situacao === "aprovado")) return "aprovado";
    return "andamento";
  }

  /** Boletim de um aluno: uma linha por matéria da turma dele. */
  function boletimDoAluno(escola, cpf, nomeTurma) {
    const turma = Horario.turmaDaEscola(escola, nomeTurma);
    const materias = turma ? (turma.materias || []).map((m) => m.nome) : [];
    const linhas = materias
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((materia) => ({ materia, ...calcular(escola, notasDoAluno(escola, cpf, materia)) }));
    return { linhas, geral: situacaoGeral(linhas) };
  }

  /* ---------- quem lança notas ---------- */
  /** Quem dá aula de uma matéria numa turma: o professor fixo; senão quem aparece no horário salvo; senão quem ensina a matéria. */
  function donosDaMateria(escola, turma, materia) {
    if (materia.professor) return [materia.professor];
    const donos = new Set();
    const grade = escola.horario && escola.horario.grade[turma.nome];
    if (grade) {
      Object.values(grade).forEach((celulas) =>
        celulas.forEach((c) => {
          if (c.materia === materia.nome && c.professor) donos.add(c.professor);
        })
      );
    }
    if (donos.size) return [...donos];
    return Horario.professoresDaMateria(escola, materia.nome).map((p) => p.cpf);
  }

  /** [{ turma, materia }] em que o professor pode lançar notas. */
  function materiasDoProfessor(escola, cpf) {
    const lista = [];
    escola.turmas.forEach((t) =>
      (t.materias || []).forEach((m) => {
        if (donosDaMateria(escola, t, m).includes(cpf)) lista.push({ turma: t.nome, materia: m.nome });
      })
    );
    return lista.sort((a, b) => a.turma.localeCompare(b.turma, "pt-BR") || a.materia.localeCompare(b.materia, "pt-BR"));
  }

  function podeLancar(escola, cpf, turma, materia) {
    return materiasDoProfessor(escola, cpf).some((x) => x.turma === turma && x.materia === materia);
  }

  /**
   * Lança as notas de uma turma, numa matéria e num período.
   * valores: { cpfDoAluno: número ou null } — null apaga a nota.
   */
  function lancar(escolaId, profCpf, turma, materia, periodo, valores) {
    const escola = Escola.buscarEscola(escolaId);
    const quantidade = quantidadeDePeriodos(escola);
    if (!Number.isInteger(periodo) || periodo < 0 || periodo >= quantidade) {
      return { ok: false, erro: "Período inválido." };
    }
    if (!podeLancar(escola, profCpf, turma, materia)) {
      return { ok: false, erro: `Você não leciona ${materia} na turma ${turma}.` };
    }
    const alunos = Escola.alunosDaTurma(escolaId, turma).map((a) => a.cpf);
    for (const [cpf, v] of Object.entries(valores)) {
      if (!alunos.includes(cpf)) return { ok: false, erro: "Há aluno que não é desta turma." };
      if (v !== null && !(typeof v === "number" && v >= 0 && v <= 10)) {
        return { ok: false, erro: "As notas precisam ficar entre 0 e 10." };
      }
    }

    Escola.atualizarEscola(escolaId, (e) => {
      e.notas = e.notas || {};
      Object.entries(valores).forEach(([cpf, v]) => {
        const porMateria = (e.notas[cpf] = e.notas[cpf] || {});
        const lista = (porMateria[materia] = porMateria[materia] || []);
        while (lista.length < quantidade) lista.push(null);
        lista[periodo] = v === null ? null : arredondar(v);
      });
    });
    return { ok: true };
  }

  /** Apaga as notas de uma matéria (usado quando a matéria sai da escola). */
  function apagarMateria(escola, materia) {
    Object.values(escola.notas || {}).forEach((porMateria) => delete porMateria[materia]);
  }

  return {
    TIPOS,
    tipoDePeriodo,
    quantidadeDePeriodos,
    nomeDoPeriodo,
    mediaMinima,
    arredondar,
    formatar,
    interpretarNumero,
    temNotas,
    configurar,
    notasDoAluno,
    calcular,
    situacaoGeral,
    boletimDoAluno,
    materiasDoProfessor,
    lancar,
    apagarMateria,
  };
})();

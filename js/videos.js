/* =========================================================
   VIDEOS.JS
   ---------------------------------------------------------
   Vídeo-aulas de reforço (só links do YouTube).

   - Aceita os formatos comuns de link: youtube.com/watch?v=...,
     youtu.be/..., /embed/..., /shorts/..., /live/...
   - A capa (miniatura) vem do próprio YouTube, pelo endereço
       https://img.youtube.com/vi/ID_DO_VIDEO/hqdefault.jpg
     sem precisar de chave de API.
   - O título pode ser buscado sozinho pelo "oEmbed" do YouTube; se
     não der (sem internet, por exemplo), o professor digita.
   - O vídeo abre no YouTube, em outra aba.

   Os vídeos ficam em escola.videos:
     { id, ytId, titulo, materia, alvo ("todas" ou nome da turma),
       professor: { cpf, nome }, em }
   ========================================================= */

const Videos = (() => {
  const ID_VALIDO = /^[A-Za-z0-9_-]{11}$/;
  const SITES = ["youtube.com", "youtube-nocookie.com", "youtu.be"];

  /** Tira o ID do vídeo de um link do YouTube. Devolve "" se não for um vídeo. */
  function extrairId(texto) {
    let entrada = String(texto || "").trim();
    if (!entrada) return "";
    if (!/^https?:\/\//i.test(entrada)) entrada = "https://" + entrada;

    let url;
    try {
      url = new URL(entrada);
    } catch (erro) {
      return "";
    }

    const site = url.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
    if (!SITES.includes(site)) return "";

    const partes = url.pathname.split("/").filter(Boolean);
    let id = "";
    if (site === "youtu.be") id = partes[0] || "";
    else if (partes[0] === "watch") id = url.searchParams.get("v") || "";
    else if (["embed", "shorts", "live", "v"].includes(partes[0])) id = partes[1] || "";

    return ID_VALIDO.test(id) ? id : "";
  }

  function miniatura(id) {
    return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  }

  function endereco(id) {
    return `https://www.youtube.com/watch?v=${id}`;
  }

  /** Título pelo oEmbed do YouTube (melhor esforço: devolve "" se falhar). */
  async function buscarTitulo(id) {
    try {
      const controle = new AbortController();
      const relogio = setTimeout(() => controle.abort(), 5000);
      const resposta = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(endereco(id))}&format=json`,
        { signal: controle.signal }
      );
      clearTimeout(relogio);
      if (!resposta.ok) return "";
      const dados = await resposta.json();
      return String(dados.title || "").trim();
    } catch (erro) {
      return "";
    }
  }

  /** Matérias em que o professor pode publicar vídeo. */
  function materiasDoProfessor(escola, cpf) {
    const nomes = new Set(Horario.perfilDoProfessor(escola, cpf).materias);
    Notas.materiasDoProfessor(escola, cpf).forEach((x) => nomes.add(x.materia));
    return [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  function adicionar(escolaId, professor, { link, titulo, materia, alvo }) {
    const escola = Escola.buscarEscola(escolaId);
    const ytId = extrairId(link);
    titulo = String(titulo || "").trim().replace(/\s+/g, " ");
    alvo = alvo || "todas";

    if (!ytId) {
      return { ok: false, erro: "Cole o link de um vídeo do YouTube (youtube.com ou youtu.be)." };
    }
    if (titulo.length < 3 || titulo.length > 100) {
      return { ok: false, erro: "Informe o título do vídeo (3 a 100 letras)." };
    }
    if (!materiasDoProfessor(escola, professor.cpf).includes(materia)) {
      return { ok: false, erro: "Escolha uma matéria que você ensina." };
    }
    if (alvo !== "todas" && !escola.turmas.some((t) => t.nome === alvo)) {
      return { ok: false, erro: "Escolha uma turma da lista." };
    }
    if ((escola.videos || []).some((v) => v.ytId === ytId && v.materia === materia && v.alvo === alvo)) {
      return { ok: false, erro: "Esse vídeo já foi adicionado nessa matéria e turma." };
    }

    Escola.atualizarEscola(escolaId, (e) => {
      e.videos = e.videos || [];
      e.videos.push({
        id: "v_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        ytId,
        titulo,
        materia,
        alvo,
        professor: { cpf: professor.cpf, nome: professor.username },
        em: new Date().toISOString(),
      });
    });
    return { ok: true };
  }

  /** Só quem publicou apaga o próprio vídeo. */
  function remover(escolaId, cpf, id) {
    const escola = Escola.buscarEscola(escolaId);
    const video = (escola.videos || []).find((v) => v.id === id);
    if (!video || video.professor.cpf !== cpf) return false;
    return Escola.atualizarEscola(escolaId, (e) => (e.videos = e.videos.filter((v) => v.id !== id)));
  }

  function doProfessor(escola, cpf) {
    return (escola.videos || [])
      .filter((v) => v.professor.cpf === cpf)
      .sort((a, b) => b.em.localeCompare(a.em));
  }

  /**
   * Vídeos que um aluno vê, separados por matéria: [[matéria, [vídeos]], ...]
   * (só da turma dele ou de "todas", e de matérias que a turma tem).
   */
  function doAluno(escola, nomeTurma) {
    const turma = Horario.turmaDaEscola(escola, nomeTurma);
    const materiasDaTurma = turma ? (turma.materias || []).map((m) => m.nome) : [];

    const grupos = {};
    (escola.videos || [])
      .filter((v) => v.alvo === "todas" || v.alvo === nomeTurma)
      .filter((v) => materiasDaTurma.length === 0 || materiasDaTurma.includes(v.materia))
      .sort((a, b) => b.em.localeCompare(a.em))
      .forEach((v) => (grupos[v.materia] = grupos[v.materia] || []).push(v));

    return Object.entries(grupos).sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  }

  /** Apaga os vídeos de uma matéria (usado quando a matéria sai da escola). */
  function apagarMateria(escola, materia) {
    escola.videos = (escola.videos || []).filter((v) => v.materia !== materia);
  }

  return {
    extrairId,
    miniatura,
    endereco,
    buscarTitulo,
    materiasDoProfessor,
    adicionar,
    remover,
    doProfessor,
    doAluno,
    apagarMateria,
  };
})();

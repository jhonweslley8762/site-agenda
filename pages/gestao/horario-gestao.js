/* =========================================================
   TELA: HORÁRIO ESCOLAR AUTOMÁTICO (gestão)
   ---------------------------------------------------------
   A gestão faz tudo por aqui, em 3 passos:

     1. PREPARAR  → confere (e corrige, se precisar) os dias de aula,
                    as matérias, as aulas e matérias de cada turma e a
                    disponibilidade de cada professor;
     2. GERAR     → o sistema monta o horário de todas as turmas e mostra
                    uma prévia, com o que não coube e o motivo;
     3. SALVAR    → o horário salvo aparece para alunos e professores.

   A lógica está em js/telas-horario.js (função initHorarioGestao).
   ========================================================= */

PAGES["horario-gestao"] = `
<section class="screen screen-app" id="screen-horario-gestao">

  <header class="app-bar-gestao">
    <span class="app-bar-title">horário automático</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="hg-escola"></span>
  </div>

  <div class="card-body ele-body" id="hg-corpo">

    <p class="et-nivel">1. preparar</p>
    <p class="muted">o gerador usa estas informações. abra cada item para conferir e corrigir.</p>

    <details class="pp-bloco">
      <summary id="hg-sum-letivo">dias de aula e matérias</summary>
      <div class="hg-bloco" id="hg-letivo"></div>
    </details>

    <details class="pp-bloco">
      <summary id="hg-sum-turmas">turmas</summary>
      <div class="hg-bloco" id="hg-turmas-lista"></div>
    </details>

    <details class="pp-bloco">
      <summary id="hg-sum-profs">professores</summary>
      <div class="hg-bloco" id="hg-profs"></div>
    </details>

    <div id="hg-avisos"></div>

    <p class="et-nivel">2. gerar o horário</p>
    <button class="btn btn-green" id="hg-gerar">gerar horário automático</button>

    <div id="hg-previa" hidden>
      <p class="hint hint-info" id="hg-previa-info"></p>
      <div id="hg-pendencias"></div>
      <div class="tg-botoes">
        <button class="btn btn-blue btn-inline" id="hg-salvar">salvar este horário</button>
        <button class="btn-ghost" id="hg-descartar">descartar</button>
      </div>
    </div>

    <p class="et-nivel">3. horário das turmas</p>
    <div class="select-wrap">
      <select class="input" id="hg-turma" aria-label="turma"></select>
    </div>
    <p class="muted" id="hg-estado"></p>
    <div class="hg-tabela-wrap" id="hg-tabela"></div>
    <button class="btn-ghost" id="hg-apagar" hidden>apagar o horário salvo</button>
  </div>

</section>
`;

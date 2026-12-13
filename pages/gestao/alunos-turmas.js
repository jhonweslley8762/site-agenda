/* =========================================================
   TELA: ALUNOS E TURMAS (gestão)
   ---------------------------------------------------------
   Lista os alunos da escola da gestão. Se um aluno escolheu a
   turma errada no cadastro (ou ficou sem turma), a gestão
   troca por aqui — a mudança vale na hora para o aluno.
   ========================================================= */

PAGES["alunos-turmas"] = `
<section class="screen screen-app" id="screen-alunos-turmas">

  <header class="app-bar-gestao">
    <span class="app-bar-title">alunos e turmas</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="at-contagem"></span>
  </div>

  <div class="card-body ele-body">
    <div class="select-wrap">
      <select class="input" id="at-filtro" aria-label="filtrar por turma"></select>
    </div>
    <p class="com-aviso-ok" id="at-aviso" hidden></p>
    <div id="at-lista"></div>
  </div>

</section>
`;

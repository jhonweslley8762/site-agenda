/* =========================================================
   TELA: NOTAS DAS TURMAS (gestão)
   ---------------------------------------------------------
   A gestão escolhe uma turma e vê, só para leitura, a média de
   cada aluno em cada matéria e a situação geral dele.
   A lógica está em js/telas-notas.js.
   ========================================================= */

PAGES["notas-gestao"] = `
<section class="screen screen-app" id="screen-notas-gestao">

  <header class="app-bar-gestao">
    <span class="app-bar-title">notas das turmas</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="ng-escola"></span>
  </div>

  <div class="card-body ele-body">
    <div class="select-wrap">
      <select class="input" id="ng-turma" aria-label="turma"></select>
    </div>
    <p class="muted" id="ng-info"></p>
    <div class="table-wrap" id="ng-tabela"></div>
  </div>

</section>
`;

/* =========================================================
   TELA: QUADRO DE HORÁRIOS (aluno)
   ---------------------------------------------------------
   Mostra o horário da turma do aluno, dia por dia, com o
   que a gestão salvou no horário automático.
   A lógica está em js/telas-horario.js.
   ========================================================= */

PAGES["horario-turmas"] = `
<section class="screen screen-app" id="screen-horario-turmas">

  <header class="app-bar">
    <span class="app-bar-title">quadro de horários</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="hv-escola"></span>
  </div>

  <div class="card-body ele-body">
    <div class="chips" id="hv-dias"></div>
    <p class="muted" id="hv-info"></p>
    <div id="hv-lista"></div>
  </div>

</section>
`;

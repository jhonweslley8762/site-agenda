/* =========================================================
   TELA: BOLETIM (aluno)
   ---------------------------------------------------------
   Mostra as notas que os professores lançaram, a média de
   cada matéria, a situação (aprovado / reprovado / em andamento)
   e quanto o aluno precisa tirar nos períodos que faltam.
   A média mínima e a divisão do ano (bimestre ou trimestre)
   vêm das configurações da escola.
   A lógica está em js/telas-notas.js (função initBoletim).
   ========================================================= */
PAGES.boletim = `
<section class="screen screen-app" id="screen-boletim">

  <header class="app-bar">
    <span class="app-bar-title">boletim</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
  </div>

  <div class="card-body">
    <p class="boletim-head" id="boletim-aluno"></p>
    <div id="boletim-geral"></div>

    <!-- A tabela rola na horizontal no celular -->
    <div class="table-wrap" id="boletim-tabela"></div>

    <div id="boletim-metas"></div>
    <p class="boletim-legenda" id="boletim-legenda"></p>
  </div>

</section>
`;

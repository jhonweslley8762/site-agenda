/* =========================================================
   TELA: REFORÇO (aluno)
   ---------------------------------------------------------
   Vídeo-aulas que os professores publicaram, separadas por
   matéria. Cada vídeo aparece com a capa (que vem do YouTube) e
   abre no YouTube em outra aba.
   A lógica está em js/telas-notas.js (função initReforco).
   ========================================================= */
PAGES.reforco = `
<section class="screen screen-app" id="screen-reforco">

  <header class="app-bar">
    <span class="app-bar-title">reforço</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="rf-turma"></span>
  </div>

  <div class="card-body ele-body" id="rf-lista"></div>

</section>
`;

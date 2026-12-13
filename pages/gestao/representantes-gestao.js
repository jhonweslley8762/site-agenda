/* =========================================================
   TELA: REPRESENTANTES DE SALA (gestão)
   ---------------------------------------------------------
   A gestão escolhe uma turma e controla a eleição dela:
   abrir votação, encerrar e apurar, reabrir inscrições ou
   reiniciar. Vê os votos em tempo real; os alunos só veem o
   resultado depois que a eleição é encerrada.
   ========================================================= */

PAGES["representantes-gestao"] = `
<section class="screen screen-app" id="screen-representantes">

  <header class="app-bar-gestao">
    <span class="app-bar-title">representantes de sala</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
  </div>

  <div class="card-body ele-body">
    <div class="select-wrap">
      <select class="input" id="rep-turma" aria-label="turma"></select>
    </div>
    <div id="rep-conteudo"></div>
  </div>

</section>
`;

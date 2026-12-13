/* =========================================================
   TELAS DO PROFESSOR: NOTAS E VÍDEO-AULAS
   ---------------------------------------------------------
     professor-notas   → lança as notas de uma turma, numa
                         matéria e num período (bimestre/trimestre)
     professor-videos  → publica vídeo-aulas do YouTube, que
                         aparecem no reforço dos alunos
   A lógica está em js/telas-notas.js.
   ========================================================= */

PAGES["professor-notas"] = `
<section class="screen screen-app" id="screen-professor-notas">

  <header class="app-bar-professor">
    <span class="app-bar-title">lançar notas</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="pn-escola"></span>
  </div>

  <div class="card-body ele-body">
    <div class="select-wrap">
      <select class="input" id="pn-turma-materia" aria-label="turma e matéria"></select>
    </div>
    <div class="select-wrap">
      <select class="input" id="pn-periodo" aria-label="período"></select>
    </div>
    <p class="muted" id="pn-info"></p>

    <div id="pn-lista"></div>

    <p class="error" id="pn-erro" hidden></p>
    <p class="com-aviso-ok" id="pn-ok" hidden></p>
    <button class="btn btn-green btn-inline" id="pn-salvar">salvar notas</button>
  </div>

</section>
`;

PAGES["professor-videos"] = `
<section class="screen screen-app" id="screen-professor-videos">

  <header class="app-bar-professor">
    <span class="app-bar-title">vídeo-aulas de reforço</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="pv-escola"></span>
  </div>

  <div class="card-body ele-body">
    <div class="ele-form pv-form" id="pv-form">
      <p class="ele-form-titulo">adicionar vídeo</p>
      <input class="input" type="text" id="pv-link" placeholder="link do vídeo no YouTube" autocapitalize="off" />
      <div class="pv-previa" id="pv-previa" hidden>
        <img id="pv-previa-img" alt="capa do vídeo" />
      </div>
      <input class="input" type="text" id="pv-titulo" placeholder="título do vídeo" maxlength="100" />
      <div class="select-wrap">
        <select class="input" id="pv-materia" aria-label="matéria"></select>
      </div>
      <div class="select-wrap">
        <select class="input" id="pv-alvo" aria-label="para quem"></select>
      </div>
      <p class="error" id="pv-erro" hidden></p>
      <p class="com-aviso-ok" id="pv-ok" hidden></p>
      <button class="btn btn-green btn-inline" id="pv-add">adicionar vídeo</button>
    </div>

    <p class="et-nivel">meus vídeos</p>
    <div id="pv-lista"></div>
  </div>

</section>
`;

/* =========================================================
   TELA: NOTAS E APROVAÇÃO (escola)
   ---------------------------------------------------------
   A escola escolhe se o ano tem 4 bimestres ou 3 trimestres e
   qual é a média mínima para o aluno ser aprovado.
   A lógica está em js/telas-notas.js.
   ========================================================= */

PAGES["escola-notas"] = `
<section class="screen screen-app" id="screen-escola-notas">

  <header class="app-bar-gestao">
    <span class="app-bar-title">notas e aprovação</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="en-escola"></span>
  </div>

  <div class="card-body ele-body">
    <p class="et-nivel">como o ano é dividido</p>
    <div class="en-opcoes" id="en-tipo">
      <label class="pd-check"><input type="radio" name="tipo" value="bimestre" /><span>4 bimestres</span></label>
      <label class="pd-check"><input type="radio" name="tipo" value="trimestre" /><span>3 trimestres</span></label>
    </div>
    <p class="muted" id="en-aviso-tipo" hidden></p>

    <p class="et-nivel">média mínima para aprovação</p>
    <p class="muted">o aluno é aprovado no ano se a média da matéria (de 0 a 10) for igual ou maior que esta.</p>
    <input class="input en-media" type="text" id="en-media" inputmode="decimal" maxlength="4" placeholder="6,0" />

    <p class="error" id="en-erro" hidden></p>
    <p class="com-aviso-ok" id="en-ok" hidden></p>
    <button class="btn btn-green btn-inline" id="en-salvar">salvar</button>
  </div>

</section>
`;

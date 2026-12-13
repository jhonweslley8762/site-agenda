/* =========================================================
   TELAS DO PROFESSOR: MATÉRIAS, DISPONIBILIDADE E HORÁRIO
   ---------------------------------------------------------
     professor-disponibilidade → matérias que ensina + dias e
                                 faixas de horário disponíveis
     disponibilidade-gestao    → a mesma tela, aberta pela gestão para
                                 preencher no lugar de um professor
     horario-professor         → o horário dele, depois que a
                                 gestão salvar o horário da escola
   A lógica está em js/telas-horario.js.
   ========================================================= */

function telaDisponibilidade(classeDaBarra) {
  return `
<section class="screen screen-app" id="screen-professor-disponibilidade">

  <header class="${classeDaBarra}">
    <span class="app-bar-title">matérias e horários</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="pd-escola"></span>
  </div>

  <div class="card-body ele-body">
    <p class="et-nivel">matérias que eu ensino</p>
    <div class="pd-checks" id="pd-materias"></div>

    <p class="et-nivel">quando estou disponível</p>
    <p class="muted">marque as faixas de horário de cada dia. o horário automático só coloca aulas dentro delas.</p>
    <div id="pd-dias"></div>

    <p class="error" id="pd-erro" hidden></p>
    <p class="com-aviso-ok" id="pd-aviso" hidden></p>
    <button class="btn btn-green btn-inline" id="pd-salvar">salvar</button>
  </div>

</section>
`;
}

PAGES["professor-disponibilidade"] = telaDisponibilidade("app-bar-professor");
PAGES["disponibilidade-gestao"] = telaDisponibilidade("app-bar-gestao");

PAGES["horario-professor"] = `
<section class="screen screen-app" id="screen-horario-professor">

  <header class="app-bar-professor">
    <span class="app-bar-title">meu horário</span>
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

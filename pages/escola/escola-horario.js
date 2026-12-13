/* =========================================================
   TELAS DE HORÁRIO DA ESCOLA
   ---------------------------------------------------------
     escola-letivo        → dias de aula (seg–sex, e sáb/dom se tiver)
                            e a lista de matérias da escola
     letivo-gestao        → a mesma tela, aberta pela gestão
     turma-grade          → aulas do dia e matérias de UMA turma
     turma-grade-gestao   → a mesma tela, aberta pela gestão
   A lógica está em js/telas-horario.js.
   ========================================================= */

function telaEscolaLetivo(classeDaBarra) {
  return `
<section class="screen screen-app" id="screen-escola-letivo">

  <header class="${classeDaBarra}">
    <span class="app-bar-title">dias e matérias</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="el-escola"></span>
  </div>

  <div class="card-body ele-body">
    <p class="et-nivel">dias de aula</p>
    <p class="muted">segunda a sexta já vêm marcados. marque sábado ou domingo se a escola tiver aula.</p>
    <div class="pd-checks" id="el-dias"></div>
    <p class="error" id="el-erro-dias" hidden></p>

    <p class="et-nivel">matérias da escola</p>
    <p class="muted">os professores escolhem as matérias que ensinam a partir desta lista.</p>
    <div id="el-materias"></div>
    <div class="ele-form">
      <input class="input" type="text" id="el-materia-nome" placeholder="nova matéria (ex.: Matemática)" maxlength="40" />
      <p class="error" id="el-erro-materia" hidden></p>
      <button class="btn btn-blue btn-inline" id="el-materia-add">adicionar matéria</button>
    </div>
  </div>

</section>
`;
}

PAGES["escola-letivo"] = telaEscolaLetivo("app-bar-gestao");
PAGES["letivo-gestao"] = telaEscolaLetivo("app-bar-gestao");

function telaTurmaGrade(classeDaBarra) {
  return `
<section class="screen screen-app" id="screen-turma-grade">

  <header class="${classeDaBarra}">
    <span class="app-bar-title">aulas e matérias</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="tg-turma"></span>
  </div>

  <div class="card-body ele-body">
    <p class="com-aviso-ok" id="tg-aviso" hidden></p>

    <p class="et-nivel">aulas do dia</p>
    <p class="muted">o mesmo horário vale para todos os dias de aula desta turma.</p>
    <div id="tg-aulas"></div>

    <div class="tg-botoes">
      <button class="btn-ghost" id="tg-add-aula">+ aula</button>
      <button class="btn-ghost" id="tg-add-intervalo">+ intervalo</button>
    </div>
    <p class="error" id="tg-erro-aulas" hidden></p>
    <button class="btn btn-green btn-inline" id="tg-salvar-aulas">salvar aulas</button>

    <details class="pp-bloco">
      <summary>preencher as aulas automaticamente</summary>
      <div class="ele-form">
        <div class="tg-linha">
          <label class="ele-prazo-label">1ª aula às
            <input class="input" type="time" id="tg-ini" value="07:30" /></label>
          <label class="ele-prazo-label">quantas aulas
            <input class="input" type="number" id="tg-qtd" min="1" max="15" value="5" /></label>
          <label class="ele-prazo-label">minutos cada
            <input class="input" type="number" id="tg-dur" min="10" max="240" value="50" /></label>
        </div>
        <button class="btn-ghost" id="tg-preencher">preencher</button>
      </div>
    </details>

    <p class="et-nivel">matérias da turma</p>
    <p class="muted" id="tg-capacidade"></p>
    <div id="tg-materias"></div>

    <div class="ele-form" id="tg-form-materia">
      <p class="ele-form-titulo">adicionar matéria à turma</p>
      <div class="select-wrap">
        <select class="input" id="tg-materia" aria-label="matéria"></select>
      </div>
      <div class="tg-linha">
        <label class="ele-prazo-label">aulas por semana
          <input class="input" type="number" id="tg-aulas-sem" min="1" max="20" value="3" /></label>
      </div>
      <div class="select-wrap">
        <select class="input" id="tg-prof" aria-label="professor"></select>
      </div>
      <p class="error" id="tg-erro-materia" hidden></p>
      <button class="btn btn-blue btn-inline" id="tg-add-materia">adicionar matéria</button>
    </div>
  </div>

</section>
`;
}

PAGES["turma-grade"] = telaTurmaGrade("app-bar-gestao");
PAGES["turma-grade-gestao"] = telaTurmaGrade("app-bar-gestao");

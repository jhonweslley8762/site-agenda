/* =========================================================
   PAINEL DA ESCOLA
   ---------------------------------------------------------
     escola-painel   → resumo e menu
     escola-turmas   → quais turmas a escola tem
     escola-pessoas  → CPFs de alunos, professores, gestão e
                       responsáveis + turma de cada aluno
   A lógica está em js/telas-acesso.js.
   ========================================================= */

PAGES["escola-painel"] = `
<section class="screen screen-app" id="screen-escola-painel">

  <header class="app-bar-gestao">
    <span class="app-bar-title">painel da escola</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="card-body ele-body" id="ep-menu">
    <div>
      <h2 class="title-md" id="ep-nome">escola</h2>
      <p class="muted" id="ep-local"></p>
    </div>

    <div class="data-grid" id="ep-resumo"></div>

    <div class="stack">
      <button class="nav-btn nav-blue" data-ir="escola-turmas">
        <span class="nav-icon">🏫</span>
        <span class="nav-label">turmas da escola</span>
        <span class="nav-arrow">›</span>
      </button>
      <button class="nav-btn nav-yellow" data-ir="escola-letivo">
        <span class="nav-icon">📅</span>
        <span class="nav-label">dias e matérias</span>
        <span class="nav-arrow">›</span>
      </button>
      <button class="nav-btn nav-blue" data-ir="escola-notas">
        <span class="nav-icon">📝</span>
        <span class="nav-label">notas e aprovação</span>
        <span class="nav-arrow">›</span>
      </button>
      <button class="nav-btn nav-green" data-ir="escola-pessoas">
        <span class="nav-icon">🪪</span>
        <span class="nav-label">pessoas e CPFs</span>
        <span class="nav-arrow">›</span>
      </button>
    </div>

    <div class="cred-card">
      <p class="data-label">login da escola</p>
      <div class="cred-linha"><code id="ep-login">—</code>
        <button class="btn-ghost" data-copiar="ep-login">copiar</button></div>
      <p class="com-aviso-ok" id="ep-senha-nova" hidden></p>
      <button class="btn-ghost" id="ep-nova-senha">gerar nova senha</button>
    </div>

    <button class="ele-btn ele-btn-sec ele-btn-largo" id="ep-sair">⎋ sair</button>
  </div>

</section>
`;

PAGES["escola-turmas"] = `
<section class="screen screen-app" id="screen-escola-turmas">

  <header class="app-bar-gestao">
    <span class="app-bar-title">turmas da escola</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="et-escola"></span>
  </div>

  <div class="card-body ele-body">
    <p class="error" id="et-erro" hidden></p>
    <div id="et-lista"></div>

    <div class="ele-form">
      <p class="ele-form-titulo">adicionar turma</p>
      <div class="select-wrap">
        <select class="input" id="et-nivel" aria-label="nível de ensino"></select>
      </div>
      <input class="input" type="text" id="et-nome" placeholder="nome (ex.: 6º ano C)" maxlength="40" />
      <button class="btn btn-blue btn-inline" id="et-add">adicionar</button>
    </div>

    <div class="ele-form">
      <p class="ele-form-titulo">turmas prontas (A e B)</p>
      <p class="muted">adiciona as turmas padrão de um nível, sem repetir as que já existem.</p>
      <div class="et-padrao" id="et-padrao"></div>
    </div>
  </div>

</section>
`;

PAGES["escola-pessoas"] = `
<section class="screen screen-app" id="screen-escola-pessoas">

  <header class="app-bar-gestao">
    <span class="app-bar-title">pessoas e CPFs</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="pp-contagem"></span>
  </div>

  <div class="card-body ele-body">
    <div class="select-wrap">
      <select class="input" id="pp-filtro" aria-label="filtrar por perfil"></select>
    </div>
    <p class="com-aviso-ok" id="pp-aviso" hidden></p>
    <div id="pp-lista"></div>

    <details class="pp-bloco" id="pp-bloco-um">
      <summary>adicionar uma pessoa</summary>
      <div class="ele-form">
        <div class="select-wrap">
          <select class="input" id="pp-perfil" aria-label="perfil"></select>
        </div>
        <input class="input" type="text" id="pp-cpf" placeholder="CPF" inputmode="numeric" maxlength="14" />
        <p class="muted" id="pp-cpf-nota" hidden></p>
        <input class="input" type="text" id="pp-nome" placeholder="nome completo" maxlength="80" />
        <div class="select-wrap" id="pp-turma-wrap">
          <select class="input" id="pp-turma" aria-label="turma do aluno"></select>
        </div>
        <p class="error" id="pp-erro" hidden></p>
        <button class="btn btn-green btn-inline" id="pp-add">adicionar</button>
      </div>
    </details>

    <details class="pp-bloco">
      <summary>adicionar várias de uma vez</summary>
      <div class="ele-form">
        <div class="select-wrap">
          <select class="input" id="pp-lote-perfil" aria-label="perfil do lote"></select>
        </div>
        <textarea class="com-texto" id="pp-lote" rows="5"
          placeholder="uma pessoa por linha:&#10;CPF; nome; turma&#10;(a turma é só para alunos e é opcional)&#10;com a consulta de CPF ligada, o nome pode ficar em branco"></textarea>
        <p class="error" id="pp-lote-erro" hidden></p>
        <button class="btn btn-green btn-inline" id="pp-lote-add">adicionar lista</button>
      </div>
    </details>
  </div>

</section>
`;

/* =========================================================
   TELA: MINHA ESCOLA (gestão)
   ---------------------------------------------------------
   A gestão vê os dados da escola, as turmas e quantas pessoas
   existem em cada perfil. Quem cadastra CPFs e cria turmas é o
   login da escola. A troca de turma dos alunos fica em
   "alunos e turmas".
   ========================================================= */

PAGES["gestao-escola"] = `
<section class="screen screen-app" id="screen-gestao-escola">

  <header class="app-bar-gestao">
    <span class="app-bar-title">minha escola</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
  </div>

  <div class="card-body ele-body">
    <div>
      <h2 class="title-md" id="ge-nome">escola</h2>
      <p class="muted" id="ge-local"></p>
    </div>
    <div class="data-grid" id="ge-resumo"></div>
    <div id="ge-turmas"></div>
    <button class="btn btn-blue btn-inline" data-ir-direto="alunos-turmas">mudar alunos de turma</button>
  </div>

</section>
`;

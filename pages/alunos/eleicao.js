/* =========================================================
   TELA: REPRESENTANTE DE SALA (aluno)
   ---------------------------------------------------------
   Cada turma tem direito a um representante, escolhido por
   votação dos alunos:
     1. inscrições → o aluno se inscreve JUNTO com o vice
     2. votação    → cada aluno da turma vota em uma chapa
     3. encerrada  → a chapa mais votada assume

   A gestão abre e encerra as fases. O conteúdo da tela muda
   conforme a fase e é desenhado pelo js/telas-escola.js.
   ========================================================= */

PAGES["eleicao-sala"] = `
<section class="screen screen-app" id="screen-eleicao">

  <header class="app-bar">
    <span class="app-bar-title">representante de sala</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="ele-turma"></span>
  </div>

  <div class="card-body ele-body" id="ele-conteudo"></div>

</section>
`;

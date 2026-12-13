/* =========================================================
   TELA: CHAT DA SALA
   ---------------------------------------------------------
   Chat real da turma: todos os alunos da mesma turma e escola
   enxergam as mesmas mensagens (salvas no navegador). As bolhas
   verdes são suas; as azuis, dos colegas, com o nome em cima.
   O chat começa vazio — não há mensagens de exemplo.
   ========================================================= */

PAGES["chat-sala"] = `
<section class="screen screen-app screen-chat" id="screen-chat-sala">

  <header class="app-bar">
    <span class="app-bar-title">chat de sala</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="chat-sala-turma"></span>
  </div>

  <!-- As mensagens são criadas pelo js/app.js -->
  <div class="chat-list" id="chat-sala-lista"></div>

  <div class="chat-compose">
    <input class="chat-input" id="chat-sala-campo" type="text" placeholder="escreva algo..." maxlength="500" />
    <button class="chat-send" id="chat-sala-enviar" aria-label="enviar">➤</button>
  </div>

</section>
`;

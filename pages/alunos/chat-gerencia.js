PAGES["chat-gerencia"] = `
<section class="screen screen-app screen-chat" id="screen-chat-gerencia">

  <header class="app-bar">
    <span class="app-bar-title">chat da gerência</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <!-- Mostra, em formato de chat e só para leitura, o que a
       coordenação e os professores publicaram para a turma
       (ou para a escola toda). Quem publica é pelos comunicados. -->
  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="chat-gerencia-turma"></span>
  </div>

  <div class="chat-list" id="chat-gerencia-lista"></div>

  <div class="chat-compose">
    <input class="chat-input" type="text" placeholder="apenas coordenação e professores enviam aqui" disabled />
  </div>

</section>
`;
/* =========================================================
   TELA: BOAS-VINDAS
   ---------------------------------------------------------
   Primeira tela do app. Caminhos:
     - login com usuário e senha (quem já criou a senha)
     - primeiro login (CPF cadastrado pela escola → cria a senha)
     - cadastrar escola / entrar como escola
   O HTML fica entre crases (`) — pode editar normalmente,
   como se fosse um arquivo .html comum.
   ========================================================= */
PAGES.welcome = `
<section class="screen" id="screen-welcome">

  <div class="welcome-illustration">
    <div class="bubble bubble-blue">📖</div>
    <div class="bubble bubble-green">🎓</div>
  </div>

  <h1 class="title-lg center">bem-vindo!</h1>
  <p class="subtitle center">
    quem já tem senha entra pelo login. na primeira vez, use o
    primeiro login com o CPF que a escola cadastrou.
  </p>

  <!-- Avisos (aparecem só quando necessário) -->
  <div class="hint hint-warn" id="welcome-sem-storage" hidden>
    seu navegador está bloqueando o armazenamento: os dados só valem enquanto esta aba estiver aberta.
  </div>
  <div class="hint hint-success" id="welcome-sessao" hidden>
    <span id="welcome-sessao-texto"></span>
    <button class="link-inline" id="btn-continuar-sessao">continuar</button>
  </div>

  <div class="stack">
    <button class="btn btn-blue" id="btn-go-login">login com usuário e senha</button>
    <button class="btn btn-green" id="btn-go-primeiro">primeiro login</button>
  </div>

  <div class="welcome-escola">
    <p class="muted center">é uma escola?</p>
    <div class="welcome-escola-botoes">
      <button class="btn-ghost" id="btn-go-escola-login">entrar como escola</button>
      <button class="btn-ghost" id="btn-go-escola-cadastro">cadastrar escola</button>
    </div>
  </div>

  <p class="storage-note" id="storage-note" hidden>
    <span id="storage-count"></span>
    <button class="link-inline danger" id="btn-apagar-dados">apagar dados salvos</button>
  </p>
</section>
`;

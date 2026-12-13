/* =========================================================
   TELAS DE ACESSO DA ESCOLA
   ---------------------------------------------------------
     escola-cadastro     → cadastra a escola (nome, estado, cidade)
     escola-credenciais  → mostra o login e a senha gerados
     escola-login        → entrar como escola
   A lógica está em js/telas-acesso.js.
   ========================================================= */

PAGES["escola-cadastro"] = `
<section class="screen" id="screen-escola-cadastro">
  <header class="screen-header">
    <h1 class="title-md">cadastrar escola</h1>
    <button class="link-back" id="btn-ec-back">← voltar</button>
  </header>

  <div class="stack">
    <input class="input" type="text" id="ec-nome" placeholder="nome da escola" maxlength="80" />

    <div class="select-wrap">
      <select class="input" id="ec-estado" aria-label="estado"></select>
    </div>
    <div class="select-wrap">
      <select class="input" id="ec-cidade" aria-label="cidade"></select>
    </div>
    <input class="input" type="text" id="ec-cidade-texto" placeholder="digite a cidade" hidden />

    <p class="hint hint-info" id="ec-aviso" hidden></p>
    <p class="error" id="ec-erro" hidden></p>

    <div class="center">
      <button class="btn btn-green btn-inline" id="btn-ec-cadastrar">cadastrar escola</button>
    </div>
    <p class="muted center">o sistema gera o login e a senha da escola.</p>
  </div>
</section>
`;

PAGES["escola-credenciais"] = `
<section class="screen" id="screen-escola-credenciais">
  <header class="screen-header">
    <h1 class="title-md">escola cadastrada!</h1>
  </header>

  <p class="subtitle">
    guarde o login e a senha abaixo. com eles a escola entra, cria as turmas
    e cadastra os CPFs de alunos, professores, gestão e responsáveis.
  </p>

  <div class="cred-card">
    <p class="data-label">escola</p>
    <p class="data-value" id="cred-nome">—</p>

    <p class="data-label">login da escola</p>
    <div class="cred-linha">
      <code id="cred-login">—</code>
      <button class="btn-ghost" data-copiar="cred-login">copiar</button>
    </div>

    <p class="data-label">senha</p>
    <div class="cred-linha">
      <code id="cred-senha">—</code>
      <button class="btn-ghost" data-copiar="cred-senha">copiar</button>
    </div>
  </div>

  <p class="hint hint-warn">
    anote agora: a senha só aparece nesta tela. quem entrar como escola pode gerar uma senha nova depois.
  </p>

  <div class="center">
    <button class="btn btn-blue btn-inline" id="btn-cred-entrar">entrar como escola</button>
  </div>
</section>
`;

PAGES["escola-login"] = `
<section class="screen" id="screen-escola-login">
  <header class="screen-header">
    <h1 class="title-md">login da escola</h1>
    <button class="link-back" id="btn-el-back">← voltar</button>
  </header>

  <div class="login-box" id="el-box">
    <input class="input" type="text" id="el-login" placeholder="login da escola (ex.: esc12345)" autocapitalize="off" />
    <input class="input" type="password" id="el-senha" placeholder="senha" />
    <label class="checkbox">
      <input type="checkbox" id="el-lembrar" checked />
      <span>manter conectado neste navegador</span>
    </label>
    <p class="error" id="el-erro" hidden></p>
    <button class="btn btn-blue btn-inline" id="btn-el-entrar">acessar</button>
  </div>
</section>
`;

PAGES["primeiro-login"] = `
<section class="screen" id="screen-primeiro-login">
  <header class="screen-header">
    <h1 class="title-md">primeiro login</h1>
    <button class="link-back" id="btn-pl-back">← voltar</button>
  </header>

  <!-- 1) CPF -->
  <div class="stack" id="pl-passo-cpf">
    <p class="subtitle">digite o CPF que a escola cadastrou para você.</p>
    <input class="input" type="text" id="pl-cpf" placeholder="digite o seu CPF" inputmode="numeric" maxlength="14" />
    <p class="error" id="pl-erro-cpf" hidden></p>
    <div class="center">
      <button class="btn btn-blue btn-inline" id="btn-pl-cpf">continuar</button>
    </div>
  </div>

  <!-- 1b) Mesmo CPF em mais de um perfil/escola -->
  <div class="stack" id="pl-passo-escolha" hidden>
    <p class="subtitle">esse CPF está cadastrado mais de uma vez. qual acesso você quer criar agora?</p>
    <div class="stack" id="pl-opcoes"></div>
  </div>

  <!-- 2) Senha -->
  <div class="stack" id="pl-passo-senha" hidden>
    <div class="cred-card">
      <p class="data-label">olá,</p>
      <p class="data-value" id="pl-nome">—</p>
      <p class="muted" id="pl-detalhe"></p>
    </div>
    <input class="input" type="date" id="pl-nascimento" aria-label="data de nascimento (opcional)" />
    <p class="muted">data de nascimento (opcional)</p>
    <input class="input" type="password" id="pl-senha" placeholder="crie uma senha" />
    <input class="input" type="password" id="pl-confirmar" placeholder="confirmar senha" />
    <p class="error" id="pl-erro-senha" hidden></p>
    <div class="center">
      <button class="btn btn-green btn-inline" id="btn-pl-criar">criar senha</button>
    </div>
  </div>
</section>
`;

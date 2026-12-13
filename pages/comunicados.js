/* =========================================================
   TELAS: COMUNICADOS DA ESCOLA
   ---------------------------------------------------------
   A mesma tela serve para aluno, professor e gestão — só muda
   a cor da barra de cima. O que cada perfil vê e pode fazer
   (escolher destino, publicar, apagar) é decidido pelo
   js/telas-escola.js, olhando quem está logado.

     comunicados-escola       → aluno
     comunicados-escola-prof  → professor (arquivo em /professor)
     comunicados-gestao       → gestão

   Esta função precisa carregar ANTES dos arquivos que a usam.
   ========================================================= */

function telaComunicados(classeDaBarra) {
  return `
<section class="screen screen-app screen-comunicados" id="screen-comunicados">

  <header class="${classeDaBarra}">
    <span class="app-bar-title">comunicados da escola</span>
    <button class="app-bar-menu" aria-label="menu">☰</button>
  </header>

  <div class="back-row">
    <button class="btn-voltar" data-voltar>← voltar</button>
    <span class="turma-tag" id="com-contexto"></span>
  </div>

  <!-- Os comunicados são desenhados pelo js/telas-escola.js -->
  <div class="com-lista" id="com-lista"></div>

  <!-- Caixa de publicar: só aparece para quem tem permissão -->
  <div class="com-compose" id="com-compose" hidden>
    <div class="select-wrap" id="com-destino-wrap" hidden>
      <select class="input com-destino" id="com-destino" aria-label="destino do comunicado"></select>
    </div>

    <textarea class="com-texto" id="com-texto" rows="3"
      placeholder="escreva o comunicado..."></textarea>

    <div class="com-anexos-sel" id="com-anexos-sel"></div>

    <p class="error" id="com-erro" hidden></p>

    <div class="com-acoes">
      <label class="com-anexar">
        📎 anexar
        <input type="file" id="com-arquivo" multiple hidden />
      </label>
      <button class="btn btn-blue btn-inline" id="com-enviar">publicar</button>
    </div>
  </div>

  <p class="com-somente-leitura" id="com-leitura" hidden></p>

</section>
`;
}

PAGES["comunicados-escola"] = telaComunicados("app-bar");
PAGES["comunicados-gestao"] = telaComunicados("app-bar-gestao");

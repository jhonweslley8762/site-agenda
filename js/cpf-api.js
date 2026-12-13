/* =========================================================
   CPF-API.JS
   ---------------------------------------------------------
   Busca nome e data de nascimento a partir do CPF, chamando o
   endereço configurado em config.js. Se a consulta estiver
   desligada ou falhar, o app continua funcionando: a escola só
   digita o nome à mão.
   ========================================================= */

const CpfApi = (() => {
  function config() {
    return (window.AGENDA_CONFIG && window.AGENDA_CONFIG.cpfApi) || {};
  }

  /** A consulta está ligada e com uma url que tem {cpf}? */
  function ativa() {
    const c = config();
    return Boolean(c.ativa && c.url && c.url.includes("{cpf}"));
  }

  /** Lê "dados.pessoa.nome" dentro de um objeto. */
  function pegar(objeto, caminho) {
    return String(caminho || "")
      .split(".")
      .reduce((atual, parte) => (atual == null ? undefined : atual[parte]), objeto);
  }

  /** 01011975 | 01/01/1975 | 1975-01-01 (com ou sem hora) → "1975-01-01" ou "". */
  function normalizarNascimento(valor) {
    const texto = String(valor || "").trim();
    let m;
    if ((m = texto.match(/^(\d{4})-(\d{2})-(\d{2})/))) return `${m[1]}-${m[2]}-${m[3]}`;
    if ((m = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/))) return `${m[3]}-${m[2]}-${m[1]}`;
    if ((m = texto.match(/^(\d{2})(\d{2})(\d{4})$/))) return `${m[3]}-${m[2]}-${m[1]}`;
    return "";
  }

  /**
   * Consulta o CPF (11 números). Devolve { nome, nascimento } — o
   * nascimento em "AAAA-MM-DD", ou "" se a API não informar.
   * Lança erro se a consulta estiver desligada ou der problema.
   */
  async function consultar(cpf) {
    if (!ativa()) throw new Error("A consulta de CPF não está ligada.");
    const c = config();

    const resposta = await fetch(c.url.replace("{cpf}", encodeURIComponent(cpf)), {
      headers: { Accept: "application/json", ...(c.headers || {}) },
    });
    if (resposta.status === 404) throw new Error("CPF não encontrado na consulta.");
    if (!resposta.ok) throw new Error(`A consulta respondeu com erro ${resposta.status}.`);

    const dados = await resposta.json();
    const nome = String(pegar(dados, c.campoNome || "nome") || "").trim();
    if (!nome) throw new Error("A consulta não devolveu o nome.");

    return {
      nome,
      nascimento: normalizarNascimento(pegar(dados, c.campoNascimento || "nascimento")),
    };
  }

  return { ativa, consultar, normalizarNascimento };
})();

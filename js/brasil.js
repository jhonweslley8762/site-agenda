/* =========================================================
   BRASIL.JS
   ---------------------------------------------------------
   Estados e cidades do Brasil.

   - Os 27 estados (26 + Distrito Federal) estão escritos aqui.
   - As cidades (mais de 5.500) vêm da API pública do IBGE, uma
     lista por estado, só quando o estado é escolhido:
       https://servicodados.ibge.gov.br/api/v1/localidades/estados/PE/municipios
     Depois de carregada, a lista fica guardada no navegador e
     não precisa de internet de novo para aquele estado.
   - Sem internet e sem lista guardada, a tela troca o campo de
     cidade por uma caixa de texto, e dá para digitar o nome.
   ========================================================= */

const Brasil = (() => {
  const ESTADOS = [
    ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"],
    ["BA", "Bahia"], ["CE", "Ceará"], ["DF", "Distrito Federal"],
    ["ES", "Espírito Santo"], ["GO", "Goiás"], ["MA", "Maranhão"],
    ["MT", "Mato Grosso"], ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"],
    ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"], ["PE", "Pernambuco"],
    ["PI", "Piauí"], ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"],
    ["RS", "Rio Grande do Sul"], ["RO", "Rondônia"], ["RR", "Roraima"],
    ["SC", "Santa Catarina"], ["SP", "São Paulo"], ["SE", "Sergipe"],
    ["TO", "Tocantins"],
  ].map(([uf, nome]) => ({ uf, nome }));

  const URL_IBGE = (uf) =>
    `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`;

  const emMemoria = {}; // uf → lista de nomes

  /** Lista de cidades do estado (promessa). Rejeita se não houver como obter. */
  async function cidades(uf) {
    if (emMemoria[uf]) return emMemoria[uf];

    const guardada = Storage.lerDado(`cidades:${uf}`, null);
    if (guardada && guardada.length) {
      emMemoria[uf] = guardada;
      return guardada;
    }

    const resposta = await fetch(URL_IBGE(uf));
    if (!resposta.ok) throw new Error(`IBGE respondeu ${resposta.status}`);
    const dados = await resposta.json();
    const nomes = dados.map((m) => m.nome);
    if (nomes.length === 0) throw new Error("lista vazia");

    emMemoria[uf] = nomes;
    Storage.salvarDado(`cidades:${uf}`, nomes);
    return nomes;
  }

  function nomeDoEstado(uf) {
    const e = ESTADOS.find((x) => x.uf === uf);
    return e ? e.nome : uf;
  }

  /** Preenche um <select> com os 27 estados. */
  function preencherEstados(selectEl) {
    selectEl.innerHTML =
      `<option value="" disabled selected>selecionar estado</option>` +
      ESTADOS.map((e) => `<option value="${e.uf}">${e.nome}</option>`).join("");
  }

  /**
   * Liga um par estado → cidade. Ao escolher o estado, carrega as
   * cidades no select. Se não conseguir, mostra o campo de texto.
   * Retorna uma função que devolve a cidade escolhida/digitada.
   */
  function ligarEstadoCidade(estadoEl, cidadeEl, cidadeTextoEl, avisoEl) {
    preencherEstados(estadoEl);
    cidadeEl.innerHTML = `<option value="" disabled selected>selecionar cidade</option>`;
    cidadeEl.disabled = true;
    cidadeTextoEl.hidden = true;
    let usandoTexto = false;

    estadoEl.addEventListener("change", async () => {
      const uf = estadoEl.value;
      avisoEl.hidden = true;
      usandoTexto = false;
      cidadeTextoEl.hidden = true;
      cidadeEl.parentElement.hidden = false;
      cidadeEl.disabled = true;
      cidadeEl.innerHTML = `<option value="" disabled selected>carregando cidades...</option>`;

      try {
        const lista = await cidades(uf);
        if (estadoEl.value !== uf) return; // trocou de estado enquanto carregava
        cidadeEl.innerHTML =
          `<option value="" disabled selected>selecionar cidade</option>` +
          lista.map((c) => `<option>${c}</option>`).join("");
        cidadeEl.disabled = false;
      } catch (erro) {
        if (estadoEl.value !== uf) return;
        usandoTexto = true;
        cidadeEl.parentElement.hidden = true;
        cidadeTextoEl.hidden = false;
        avisoEl.textContent =
          "Não consegui carregar a lista de cidades (sem internet?). Digite o nome da cidade.";
        avisoEl.hidden = false;
      }
    });

    return () => (usandoTexto ? cidadeTextoEl.value.trim() : cidadeEl.value);
  }

  return { ESTADOS, nomeDoEstado, ligarEstadoCidade };
})();

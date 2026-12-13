/* =========================================================
   CONFIG.JS — configurações do app
   ---------------------------------------------------------
   CONSULTA DE CPF (nome e data de nascimento)

   Quando ligada, ao cadastrar um CPF a escola recebe o nome e a
   data de nascimento automaticamente. Vem DESLIGADA, porque não
   existe API pública e gratuita que devolva esses dados: eles são
   pessoais (LGPD) e os serviços sérios exigem contrato e
   credenciais. Exemplos: Consulta CPF do Serpro (Receita Federal),
   NFE.io, Didit e outros.

   IMPORTANTE: a chave desses serviços NÃO pode ficar neste arquivo
   em um site de verdade, porque qualquer pessoa consegue ver o
   código no navegador. O caminho certo é ter um servidor seu, que
   guarda a chave e responde a este app. Aponte "url" para ele:

     url: "https://meu-servidor.com.br/api/cpf/{cpf}"

   O {cpf} é trocado pelos 11 números. O servidor deve responder
   um JSON com o nome e a data de nascimento, por exemplo:

     { "nome": "Maria da Silva", "nascimento": "01011975" }

   Se o JSON tiver outros nomes de campos (o Serpro usa "nome" e
   "nascimento" em DDMMAAAA), ajuste campoNome e campoNascimento.
   Caminhos com ponto funcionam: "dados.pessoa.nome".
   Aceita datas como 01011975, 01/01/1975 ou 1975-01-01.
   ========================================================= */

window.AGENDA_CONFIG = {
  cpfApi: {
    ativa: false,                 // troque para true depois de preencher a url
    url: "",                      // ex.: "https://meu-servidor.com.br/api/cpf/{cpf}"
    headers: {},                  // ex.: { "x-api-key": "..." } (veja o aviso acima)
    campoNome: "nome",
    campoNascimento: "nascimento",
  },
};

/* =========================================================
   APP.JS
   ---------------------------------------------------------
   Lógica de cada tela do app.

   Como o router.js troca o HTML de #app-content a cada
   navegação, os elementos de uma tela só existem enquanto
   ela está visível. Por isso cada tela tem sua própria
   função "init", chamada toda vez que a tela é carregada.

   Os dados permanentes (contas e sessão) ficam no
   localStorage, acessados pelo módulo Storage (js/storage.js).
   O objeto `state` abaixo guarda só o que é temporário.
   ========================================================= */

function atualizarHora() {
    const agora = new Date();
    const horas = String(agora.getHours()).padStart(2, "0");
    const minutos = String(agora.getMinutes()).padStart(2, "0");

    document.querySelectorAll(".clock").forEach((clockEl) => {
        clockEl.textContent = `${horas}:${minutos}`;
    });
}

/* ---------------------------------------------------------
   ESTADO TEMPORÁRIO (perdido ao recarregar — de propósito)
   --------------------------------------------------------- */
const state = {
    mode: null,          // "login" (usado só para chegar à escolha de perfil)
    pendingRole: null,   // perfil escolhido na tela de seleção
    cadastroDados: null, // CPF que vai preenchido no login após o primeiro login
    justCreated: false,  // true logo após criar a senha no primeiro login
    contaAtual: null,    // conta exibida no painel
    refresh: null,       // função que redesenha a tela aberta (chats, comunicados...)
    tick: null,          // conferência periódica (prazo da votação)
    repTurma: "",        // turma escolhida na tela de representantes (gestão)
    filtroAlunos: "",    // filtro da tela de alunos e turmas (gestão)
    filtroPessoas: "",   // filtro da tela de pessoas (escola)
    escolaAtual: null,   // id da escola logada (login da escola)
    turmaEditando: "",   // turma aberta nas telas de aulas e matérias / notas
    professorEditando: "", // professor aberto pela gestão em "disponibilidade-gestao"
    periodoNotas: undefined, // último período escolhido ao lançar notas
    credenciais: null,   // login/senha recém-gerados, para mostrar uma vez
};

/* Perfis disponíveis, com a cor (tone) usada nos botões */
/* ---------------------------------------------------------
   DESPACHANTE DE TELAS
   O router.js chama esta função assim que injeta uma tela.
   --------------------------------------------------------- */
window.onScreenLoaded = function (name) {
    atualizarHora();

    // GUARDA DE NAVEGAÇÃO
    // Se alguém recarregar a página em #login ou #escola-credenciais, o estado
    // temporário terá se perdido e a tela quebraria. Nesse caso,
    // voltamos ao começo em vez de mostrar uma tela sem dados.
    if (!podeAbrir(name)) {
        Router.replace("welcome");
        return;
    }

    updateSteps(name);
    state.refresh = null; // cada tela que se atualiza sozinha registra a sua
    state.tick = null;

    switch (name) {
        case "welcome": (window.AGENDA_INIT_WELCOME || initWelcome)(); break;
        case "role": initRole(); break;
        case "login": initLogin(); break;
        case "primeiro-login": initPrimeiroLogin(); break;
        case "escola-cadastro": initEscolaCadastro(); break;
        case "escola-credenciais": initEscolaCredenciais(); break;
        case "escola-login": initEscolaLogin(); break;
        case "escola-painel": initEscolaPainel(); break;
        case "escola-turmas": initEscolaTurmas(); break;
        case "escola-pessoas": initEscolaPessoas(); break;
        case "gestao-escola": initGestaoEscola(); break;
        case "dashboard": initDashboard(); break;

        // ---- Área do estudante ----
        case "estudante": initEstudante(); break;
        case "pagina-pessoal": initPaginaPessoal(); break;
        case "boletim": initBoletim(); break;
        case "anotacoes": initTextoLivre("anotacoes"); break;
        case "informacoes": initTextoLivre("informacoes"); break;
        case "grupos": initGrupos(); break;
        case "sala-aluno": initSalaAluno(); break;
        case "calendario": initCalendario(); break;
        case "chat-sala": initChatSala(); break;
        case "chat-gerencia": initChatGerencia(); break;
        case "pagina-escolar": initPaginaEscolar(); break;
        case "horario-turmas": initHorarioTurmas(); break;
        case "horario-professor": initHorarioProfessor(); break;
        case "escola-notas": initEscolaNotas(); break;
        case "professor-notas": initProfessorNotas(); break;
        case "professor-videos": initProfessorVideos(); break;
        case "notas-gestao": initNotasGestao(); break;
        case "reforco": initReforco(); break;
        case "professor-disponibilidade": initProfessorDisponibilidade(); break;
        case "horario-gestao": initHorarioGestao(); break;
        case "letivo-gestao": initLetivoGestao(); break;
        case "disponibilidade-gestao": initDisponibilidadeGestao(); break;
        case "escola-letivo": initEscolaLetivo(); break;
        case "turma-grade": initTurmaGrade(); break;
        case "turma-grade-gestao": initTurmaGradeGestao(); break;
        case "atividades": initAtividadesAluno(); break;
        case "professor": initPaginaProfessor(); break;
        case "gestao": initPaginaGestao(); break;
        case "curriculo-professor": initCurriculo(); break;
        case "pagina-pessoal-professor": initPaginaPessoalProfessores(); break;
        case "pagina-escolas": initPaginaEscolas(); break;
        case "comunicados-escola-prof": iniciarComunicados(); break;
        case "comunicados-escola": iniciarComunicados(); break;
        case "comunicados-gestao": iniciarComunicados(); break;
        case "eleicao-sala": initEleicaoSala(); break;
        case "representantes-gestao": initRepresentantesGestao(); break;
        case "alunos-turmas": initAlunosTurmas(); break;


        default: Router.replace("welcome");
    }

    marcarNovosNosMenus(); // bolinha com a quantidade de comunicados novos
};

/** Verifica se a tela tem o estado mínimo necessário para abrir. */
// Telas que só um perfil deve abrir (quem digitar o #endereço de
// outra área é mandado de volta ao início).
const TELAS_EXCLUSIVAS = {
    professor: ["professor", "curriculo-professor", "pagina-pessoal-professor",
                "pagina-escolas", "comunicados-escola-prof",
                "professor-disponibilidade", "horario-professor",
                "professor-notas", "professor-videos"],
    gestao: ["gestao", "gestao-escola", "comunicados-gestao",
             "representantes-gestao", "alunos-turmas",
             "horario-gestao", "turma-grade-gestao", "notas-gestao",
             "letivo-gestao", "disponibilidade-gestao"],
};

function podeAbrir(name) {
    const dono = Object.keys(TELAS_EXCLUSIVAS).find((p) => TELAS_EXCLUSIVAS[p].includes(name));
    if (dono) {
        const conta = state.contaAtual || Storage.contaLogada();
        return Boolean(conta && conta.role.id === dono);
    }
    switch (name) {
        case "role":
            return Boolean(state.mode);
        case "login":
            return Boolean(state.pendingRole);
        case "escola-credenciais":
            return Boolean(state.credenciais);
        case "escola-painel":
        case "escola-turmas":
        case "escola-pessoas":
        case "escola-letivo":
        case "escola-notas":
        case "turma-grade":
            return Boolean(escolaDaSessao());
        case "dashboard":
        // Todas as telas da área do estudante exigem estar logado
        case "estudante":
        case "pagina-pessoal":
        case "boletim":
        case "anotacoes":
        case "informacoes":
        case "grupos":
        case "sala-aluno":
        case "calendario":
        case "chat-sala":
        case "chat-gerencia":
        case "pagina-escolar":
        case "horario-turmas":
        case "atividades":
        case "comunicados-escola":
        case "eleicao-sala":
            // Aqui vale a conta em memória OU a sessão salva no navegador
            return Boolean(state.contaAtual || Storage.contaLogada());
        default:
            return true; // welcome sempre pode
    }
}

/** Atualiza o indicador de progresso do painel lateral (desktop). */
function updateSteps(screenName) {
    const order = {
        welcome: 0, role: 1, "primeiro-login": 1, "escola-cadastro": 1, "escola-login": 1, login: 2, dashboard: 3,
    };
    // Telas da área do estudante ficam todas no último passo
    const current = order[screenName] ?? 3;

    document.querySelectorAll(".step").forEach((stepEl) => {
        stepEl.classList.toggle("done", Number(stepEl.dataset.step) <= current);
    });
}

/* =========================================================
   TELA: BOAS-VINDAS
   ========================================================= */
function initWelcome() {
    // Voltar ao início limpa o fluxo pela metade que tenha ficado
    state.mode = null;
    state.pendingRole = null;
    state.cadastroDados = null;
    state.credenciais = null;

    document.getElementById("btn-go-login").addEventListener("click", () => {
        state.mode = "login";
        Router.navigate("role");
    });
    document.getElementById("btn-go-primeiro").addEventListener("click", () => Router.navigate("primeiro-login"));
    document.getElementById("btn-go-escola-login").addEventListener("click", () => Router.navigate("escola-login"));
    document.getElementById("btn-go-escola-cadastro").addEventListener("click", () => Router.navigate("escola-cadastro"));

    // --- Aviso se o navegador estiver bloqueando o armazenamento ---
    if (!Storage.persistente()) {
        document.getElementById("welcome-sem-storage").hidden = false;
    }

    // --- Sessão salva: permite entrar direto, sem digitar a senha ---
    const conta = Storage.contaLogada();
    const escolaSalva = Escola.sessaoEscola() ? Escola.buscarEscola(Escola.sessaoEscola()) : null;
    if (conta || escolaSalva) {
        document.getElementById("welcome-sessao").hidden = false;
        document.getElementById("welcome-sessao-texto").textContent = conta
            ? `você está conectado como ${conta.username}. `
            : `a escola ${escolaSalva.nome} está conectada. `;

        document.getElementById("btn-continuar-sessao").addEventListener("click", () => {
            if (conta) {
                state.contaAtual = conta;
                state.justCreated = false;
                Router.navigate("dashboard");
            } else {
                state.escolaAtual = escolaSalva.id;
                Router.navigate("escola-painel");
            }
        });
    }

    // --- Contagem de contas e escolas + botão de apagar tudo ---
    const nContas = Storage.listarContas().length;
    const nEscolas = Escola.listarEscolas().length;
    if (nContas + nEscolas > 0) {
        document.getElementById("storage-note").hidden = false;
        document.getElementById("storage-count").textContent =
            `${nEscolas} escola(s) e ${nContas} conta(s) salva(s) neste navegador · `;

        document.getElementById("btn-apagar-dados").addEventListener("click", () => {
            const confirmar = confirm(
                "Isso vai apagar escolas, contas, chats e comunicados salvos neste navegador. Deseja continuar?"
            );
            if (confirmar) {
                Storage.apagarTudo();
                state.contaAtual = null;
                state.escolaAtual = null;
                Router.navigate("welcome"); // recarrega a tela já sem os dados
            }
        });
    }
}

/* =========================================================
   TELA: ESCOLHA DE PERFIL
   ========================================================= */
function initRole() {
    document.getElementById("role-title").textContent =
        "área de login";

    document.getElementById("btn-role-back").addEventListener("click", () => Router.back());

    // Um listener só para os 4 botões (delegação de evento)
    document.getElementById("role-list").addEventListener("click", (event) => {
        const button = event.target.closest(".role-btn");
        if (!button) return;

        state.pendingRole = ROLES[button.dataset.role];
        Router.navigate("login");
    });
}

/* =========================================================
   TELA: LOGIN
   ========================================================= */
function initLogin() {
    const role = state.pendingRole;
    document.getElementById("login-title").textContent = `login do ${role.label}`;

    // Aviso "conta criada" só aparece se viemos direto do primeiro login
    document.getElementById("login-hint").hidden = !state.justCreated;

    // Pinta a caixa e o botão com a cor do perfil escolhido
    applyTone(document.getElementById("login-box"), role.tone);
    applyTone(document.getElementById("btn-login-submit"), role.tone);

    // Recém-cadastrado: já deixa o CPF preenchido
    if (state.justCreated && state.cadastroDados) {
        document.getElementById("login-identifier").value = state.cadastroDados.cpf;
    }

    document.getElementById("btn-login-back").addEventListener("click", () => Router.back());

    // Enter em qualquer campo também faz login
    document.querySelectorAll("#login-box .input").forEach((campo) => {
        campo.addEventListener("keydown", (e) => {
            if (e.key === "Enter") fazerLogin();
        });
    });

    document.getElementById("btn-login-submit").addEventListener("click", fazerLogin);

    function fazerLogin() {
        const identifier = document.getElementById("login-identifier").value.trim();
        const senha = document.getElementById("login-senha").value;
        const lembrar = document.getElementById("login-lembrar").checked;
        const errorEl = document.getElementById("login-error");

        if (!identifier || !senha) {
            showError(errorEl, "Preencha o Nome/CPF e a senha.");
            return;
        }

        // Procura a conta salva para este perfil
        // CPF pode ser digitado com pontos e traço
        const cpfDigitos = Escola.soDigitos(identifier);
        const conta = Storage.buscarConta(
            cpfDigitos.length === 11 ? cpfDigitos : identifier,
            role.id
        );

        if (!conta) {
            showError(errorEl, "Conta não encontrada para esse perfil. Se é a sua primeira vez, use o primeiro login.");
            return;
        }
        if (conta.senha !== senha) {
            showError(errorEl, "Nome/CPF ou senha incorretos.");
            return;
        }

        errorEl.hidden = true;

        // "Manter conectado" grava a sessão; caso contrário, limpa
        if (lembrar) {
            Storage.salvarSessao(conta.cpf, conta.role.id);
        } else {
            Storage.limparSessao();
        }

        state.contaAtual = conta;
        state.justCreated = false;
        Router.navigate("dashboard");
    }
}

/* =========================================================
   TELA: PAINEL (mostra os dados salvos)
   ========================================================= */
function initDashboard() {
    const conta = state.contaAtual || Storage.contaLogada();
    state.contaAtual = conta;

    document.getElementById("dash-username").textContent = conta.username;
    document.getElementById("dash-role-badge").textContent = `conta de ${conta.role.label}`;
    document.getElementById("dash-cpf").textContent = conta.cpf || "—";
    document.getElementById("dash-nascimento").textContent = formatDate(conta.nascimento);
    document.getElementById("dash-estado").textContent = conta.estado || "—";
    document.getElementById("dash-cidade").textContent = conta.cidade || "—";
    document.getElementById("dash-escola").textContent = conta.escolaNome || Escola.nomeDaEscola(conta.escola) || "—";
    document.getElementById("dash-escolaridade").textContent = conta.escolaridade || "—";

    if (conta.criadoEm) {
        document.getElementById("dash-criado-em").textContent =
            `conta salva neste navegador em ${formatDateTime(conta.criadoEm)}`;
    }

    // Rótulo do botão, de acordo com quem está logado
    const LABEL_POR_PERFIL = {
        aluno: "área do estudante",
        professor: "área do professor",
        gestao: "área da gestão",
        responsaveis: "área dos responsáveis",
    };
    document.getElementById("btn-abrir-estudante").textContent =
        `entrar na ${LABEL_POR_PERFIL[conta.role.id] || "área do estudante"}`;

    document.getElementById("btn-abrir-estudante").addEventListener("click", () => {
        const TELA_POR_PERFIL = {
            aluno: "estudante",
            professor: "professor",
            gestao: "gestao",
            // responsaveis: "pagina-responsavel",
        };
        const destino = TELA_POR_PERFIL[conta.role.id] || "estudante";
        Router.navigate(destino);
    });

    document.getElementById("btn-sair").addEventListener("click", () => {
        Storage.limparSessao();   // encerra a sessão, mantendo a conta salva
        state.contaAtual = null;
        state.justCreated = false;
        Router.navigate("welcome");
    });
}

/* =========================================================
   ÁREA DO ESTUDANTE
   ---------------------------------------------------------
   Telas tiradas do protótipo do Figma. Todas usam os mesmos
   três ajudantes abaixo, para não repetir código:

     ligarNavegacao()  → botões "← voltar" e a casinha
     ligarMenu()       → botões com data-ir="nome-da-tela"
     chaveDaConta()    → identifica a conta nos dados salvos
   ========================================================= */

/** Liga os botões de voltar e o botão de início (casinha). */
function ligarNavegacao() {
    document.querySelectorAll("[data-voltar]").forEach((botao) => {
        botao.addEventListener("click", () => Router.back());
    });

    document.querySelectorAll("[data-home]").forEach((botao) => {
        botao.addEventListener("click", () => Router.navigate("estudante"));
    });
}

/**
 * Liga uma lista de botões de menu com um listener só.
 * Botões com data-em-breve="1" ainda não têm tela: em vez de
 * navegar, mostram um aviso.
 */
function ligarMenu(containerId, avisoId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.addEventListener("click", (event) => {
        const botao = event.target.closest("[data-ir]");
        if (!botao) return;

        const destino = botao.dataset.ir;
        const nome = botao.querySelector(".nav-label").textContent.trim();

        if (botao.dataset.emBreve === "1") {
            const aviso = document.getElementById(avisoId);
            if (aviso) {
                aviso.textContent = `a tela de "${nome}" ainda não foi feita.`;
                aviso.hidden = false;
            }
            return;
        }

        Router.navigate(destino);
    });
}

/** Chave usada para separar os dados salvos por conta. */
function chaveDaConta() {
    const conta = state.contaAtual || Storage.contaLogada();
    return conta ? `${conta.cpf}:${conta.role.id}` : "convidado";
}

/* ---------------------------------------------------------
   TELA: ÁREA DO ESTUDANTE (menu principal)
   --------------------------------------------------------- */
function initEstudante() {
    ligarMenu("estudante-menu", "estudante-aviso");

    // Aqui a casinha volta para o painel com os dados da conta
    document.getElementById("btn-home-estudante").addEventListener("click", () => {
        Router.navigate("dashboard");
    });
}

/* ---------------------------------------------------------
   TELA: PÁGINA PESSOAL
   --------------------------------------------------------- */
function initPaginaPessoal() {
    ligarNavegacao();
    ligarMenu("pessoal-menu", null);
}

/* ---------------------------------------------------------
   TELA: SALA DO ALUNO
   --------------------------------------------------------- */
function initSalaAluno() {
    ligarNavegacao();
    const c = contaAgora();
    document.getElementById("sala-turma").textContent =
        c && c.role.id === "aluno" ? c.turma || "sem turma" : "";
    ligarMenu("sala-menu", "sala-aviso");
}

/* ---------------------------------------------------------
   TELA: GRUPOS ESTUDANTIS
   --------------------------------------------------------- */
function initGrupos() {
    ligarNavegacao();
    ligarMenu("grupos-menu", "grupos-aviso");

    document.getElementById("btn-novo-grupo").addEventListener("click", () => {
        const aviso = document.getElementById("grupos-aviso");
        aviso.textContent = "a tela de criar grupo ainda não foi feita.";
        aviso.hidden = false;
    });
}

/* ---------------------------------------------------------
   TELA: BOLETIM
   --------------------------------------------------------- */
/* ---------------------------------------------------------
   TELAS: ANOTAÇÕES E INFORMAÇÕES
   As duas são iguais, só muda onde o texto é salvo.
   --------------------------------------------------------- */
function initTextoLivre(nome) {
    ligarNavegacao();

    const campo = document.getElementById(`campo-${nome}`);
    const aviso = document.getElementById(`${nome}-salvo`);
    const chave = `${nome}:${chaveDaConta()}`;

    // Traz de volta o que já tinha sido escrito
    campo.value = Storage.lerDado(chave, "");

    // Salva enquanto digita (com uma pausa, para não gravar a
    // cada tecla)
    let timer = null;
    campo.addEventListener("input", () => {
        clearTimeout(timer);
        aviso.textContent = "escrevendo...";
        timer = setTimeout(() => {
            Storage.salvarDado(chave, campo.value);
            aviso.textContent = "salvo automaticamente neste navegador";
        }, 400);
    });
}

/* ---------------------------------------------------------
   TELA: CALENDÁRIO DE ATIVIDADES
   --------------------------------------------------------- */
function initCalendario() {
    ligarNavegacao();

    const lista = document.getElementById("lista-meses");
    const aviso = document.getElementById("calendario-aviso");

    lista.addEventListener("click", (event) => {
        const botao = event.target.closest(".month-btn");
        if (!botao) return;

        lista.querySelectorAll(".month-btn").forEach((b) => b.classList.remove("ativo"));
        botao.classList.add("ativo");

        aviso.textContent = `a tela de ${botao.textContent} ainda não foi feita.`;
        aviso.hidden = false;
    });
}

/* ---------------------------------------------------------
   CHATS
   As mensagens ficam salvas por conta, como uma lista:
   [{ texto, minha }, ...]
   --------------------------------------------------------- */

/** Troca < e > por código, para o texto digitado não virar HTML. */
function escaparTexto(texto) {
    return String(texto).replace(/[&<>"']/g, (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
}

/* initChatSala e initChatGerencia ficam em js/telas-escola.js */

/* =========================================================
   FUNÇÕES AUXILIARES
   ========================================================= */

/** Mostra uma mensagem em um elemento <p class="error">. */
function showError(element, message) {
    element.textContent = message;
    element.hidden = false;
}

/** Aplica a cor (azul/verde) do perfil escolhido a um elemento. */
function applyTone(element, tone) {
    element.classList.remove("btn-blue", "btn-green");
    if (element.id === "login-box") {
        element.style.borderColor = tone === "blue" ? "#2563eb" : "#047857";
    } else {
        element.classList.add(tone === "blue" ? "btn-blue" : "btn-green");
    }
}

/** Converte "AAAA-MM-DD" (do <input type="date">) para "DD/MM/AAAA". */
function formatDate(isoDate) {
    if (!isoDate) return "—";
    const [ano, mes, dia] = isoDate.split("-");
    return `${dia}/${mes}/${ano}`;
}

/** Formata a data/hora de criação da conta em português. */
function formatDateTime(isoString) {
    const d = new Date(isoString);
    return d.toLocaleString("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

/* =========================================================
   PONTO DE PARTIDA
   Se já existe uma sessão salva, abre direto no painel.
   Caso contrário, começa pela tela de boas-vindas.
   ========================================================= */
atualizarHora();
setInterval(atualizarHora, 60000);

const contaSalva = Storage.contaLogada();
if (contaSalva) {
    state.contaAtual = contaSalva;
    Router.start("dashboard");
} else {
    Router.start("welcome");
}

function initPaginaEscolar() {
    ligarNavegacao();
    ligarMenu("estudante-menu", "estudante-aviso");
}

function initAtividadesAluno() {
    ligarNavegacao()
    ligarMenu("estudante-menu", "estudante-aviso")
}

// paginas professor

function initPaginaProfessor() {
    ligarMenu("professor-menu", "professor-aviso");

    document.getElementById("btn-home-professor").addEventListener("click", () => {
        Router.navigate("dashboard");
    });
}

function initPaginaPessoalProfessores() {
    ligarNavegacao()
    ligarMenu("professor-menu", "professor-aviso");
    document.getElementById("btn-home-professor").addEventListener("click", () => {
        Router.navigate("professor");
    });
}

function initPaginaEscolas() {
    ligarNavegacao()
    ligarMenu("professor-menu", "professor-aviso");
    document.getElementById("btn-home-professor").addEventListener("click", () => {
        Router.navigate("professor");
    });
}

function initCurriculo() {
    ligarNavegacao()
    ligarMenu("professor-menu", "professor-aviso");
    document.getElementById("btn-home-professor").addEventListener("click", () => {
        Router.navigate("professor");
    });
}

/* comunicados: js/telas-escola.js */


function initPaginaGestao() {
    ligarMenu("gestao-menu", "gestao-aviso");

    document.getElementById("btn-home-gestao").addEventListener("click", () => {
        Router.navigate("dashboard");
    });
}

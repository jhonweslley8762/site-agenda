PAGES["gestao"] = `
<section class="screen screen-app" id="screen-gestao">

    <header class="app-bar-gestao">
        <span class="app-bar-title">página da gestão</span>
        <button class="app-bar-menu" aria-label="menu">☰</button>
    </header>

    <div class="hero-illustration">
        <span class="hero-emoji hero-emoji-1">📐</span>
        <span class="hero-emoji hero-emoji-2">✏️</span>
        <span class="hero-emoji hero-emoji-3">🍎</span>
        <span class="hero-emoji hero-emoji-4">🎨</span>
        <span class="hero-student">👩🏽‍🎓</span>
        <span class="hero-emoji hero-emoji-5">📚</span>
        <span class="hero-emoji hero-emoji-6">🔤</span>
    </div>

    <div class="card-body" id="gestao-menu">
        <div class="stack">
            <button class="nav-btn nav-yellow" data-ir="horario-gestao">
                <span class="nav-icon">📅</span>
                <span class="nav-label">criar horário automático</span>
                <span class="nav-arrow">›</span>
            </button>

            <button class="nav-btn nav-blue" data-ir="gestao-escola">
                <span class="nav-icon">👤</span>
                <span class="nav-label">minha escola</span>
                <span class="nav-arrow">›</span>
            </button>

            <button class="nav-btn nav-green" data-ir="comunicados-gestao">
                <span class="nav-icon">💬</span>
                <span class="nav-label">comunicados da escola</span>
                <span class="nav-arrow">›</span>
            </button>

            <button class="nav-btn nav-green" data-ir="notas-gestao">
                <span class="nav-icon">📝</span>
                <span class="nav-label">notas das turmas</span>
                <span class="nav-arrow">›</span>
            </button>

            <button class="nav-btn nav-blue" data-ir="alunos-turmas">
                <span class="nav-icon">👥</span>
                <span class="nav-label">alunos e turmas</span>
                <span class="nav-arrow">›</span>
            </button>

            <button class="nav-btn nav-yellow" data-ir="representantes-gestao">
                <span class="nav-icon">🗳️</span>
                <span class="nav-label">representantes de sala</span>
                <span class="nav-arrow">›</span>
            </button>
        </div>

        <p class="em-breve" id="gestao-aviso" hidden></p>

        <div class="home-bar">
            <button class="home-btn" id="btn-home-gestao" aria-label="início">⌂</button>
        </div>
    </div>

</section>
`;
// Contextual Study Drawer (key `J`) — sits side-by-side with the active slide
// so group members can study the paper and IHC concepts while viewing each slide.

const STUDY_BY_ID = {
  cover: {
    part: 'Participante 1 · Capa',
    what: 'Abre a apresentação com o tema do artigo do IHC 2025 e já mostra, no comparativo visual, como um mesmo chat de IA muda quando sai de um cinza fraco (#8F8F8F, 3,07:1) para contraste acessível (≥ 4,5:1).',
    why: 'Estabelece a pergunta central do trabalho: se todo mundo usa IA generativa hoje, essas interfaces realmente funcionam para pessoas com deficiência?',
    terms: [
      ['IA Generativa', 'Ferramentas que geram texto, código ou imagens a partir de prompts (ChatGPT, Copilot, Gemini, Claude).'],
      ['IHC 2025', 'XXIV Simpósio Brasileiro sobre Fatores Humanos em Sistemas Computacionais, onde o artigo de referência foi publicado.'],
    ],
    qa: 'O estudo analisou a qualidade das respostas da IA? Não — o foco é 100% na acessibilidade da interface web (botões, contraste, teclado, leitores de tela).',
  },
  'tema-ihc': {
    part: 'Participante 1 · Tema & IHC',
    what: 'Conecta o artigo ao que foi estudado no semestre: acessibilidade web (WCAG 2.2 / POUR) e métodos de avaliação de interfaces (inspeção automática vs. testes com usuários).',
    why: 'A rubrica da disciplina pede explicitamente essa ponte. Mostra que o artigo não é "só um teste técnico", mas a aplicação prática dos pilares de IHC.',
    terms: [
      ['WCAG 2.2 (Nível AA)', 'Conjunto internacional de regras do W3C para tornar sites acessíveis. Nível AA é o padrão adotado na prática.'],
      ['POUR', 'Os 4 princípios da WCAG: Perceptível (ver/ouvir), Operável (navegar/clicar), Compreensível (entender) e Robusto (funcionar com leitor de tela).'],
      ['Inspeção automatizada', 'Teste feito por software no código da página. É rápido e replicável, mas não substitui testar com pessoas reais.'],
    ],
    qa: 'Qual a diferença entre usabilidade e acessibilidade? Usabilidade é ser fácil de usar para quem já consegue acessar; acessibilidade garante que pessoas com deficiência também consigam usar.',
  },
  contexto: {
    part: 'Participante 1 · Contexto & Problema',
    what: 'Mostra as telas das 4 plataformas em 2025 (Internet Archive) passando pelo feixe de scanner até as telas atuais, junto com três estudos anteriores que motivam a pesquisa.',
    why: 'Prova que o problema existe antes mesmo dos autores rodarem os testes: embora milhões usem essas ferramentas, a literatura já apontava falhas sérias em apps de IA e chatbots.',
    terms: [
      ['Acosta-Vargas et al. (2024)', 'Avaliaram 50 aplicações de IA e encontraram barreiras significativas de acessibilidade.'],
      ['Sarangam (2024)', 'Mostrou que a maioria dos chatbots generativos não tem suporte nativo adequado a leitores de tela.'],
      ['Vigo et al. (2013) & Brajnik (2009)', 'Clássicos de IHC que alertam: ferramentas automáticas divergem entre si e não pegam tudo.'],
    ],
    qa: 'As telas de 2025 são exatamente as que os autores auditaram? Não — são cópias públicas do Internet Archive da mesma época, usadas só para contextualizar visualmente.',
  },
  objetivo: {
    part: 'Participante 2 · Objetivo',
    what: 'Define o recorte exato do artigo: comparar as páginas iniciais públicas das 4 plataformas líderes (ChatGPT, Copilot, Gemini e Claude) frente à WCAG 2.1 e 2.2.',
    why: 'Deixa claro o escopo para a turma não achar que os autores testaram o app inteiro logado — o foco foi o primeiro ponto de contato web e propor ajustes práticos de front-end.',
    terms: [
      ['Página inicial pública', 'A primeira tela que abre antes do login — se ela já bloqueia o usuário, a pessoa nem consegue começar a usar o serviço.'],
      ['Nível mínimo de conformidade', 'O piso básico medido automaticamente: passar nele não garante perfeição, mas falhar nele já indica barreira real.'],
    ],
    qa: 'Por que escolheram essas 4 plataformas? Por serem os quatro serviços de IA generativa mais populares disponíveis no período da coleta (junho de 2025).',
  },
  metodo: {
    part: 'Participante 2 · Método',
    what: 'Explica o passo a passo da auditoria em 3 etapas: ambiente de teste (08/06/2025, Chrome 125, 100%), ferramenta (Accessibility Insights v2.46 + axe-core 4.10) e as 4 métricas registradas.',
    why: 'Mostra rigor metodológico: qualquer pessoa pode repetir o mesmo protocolo e verificar como os números da Tabela 1 foram obtidos. Também justifica a isenção de comitê de ética.',
    terms: [
      ['Accessibility Insights for Web', 'Extensão gratuita da Microsoft para Chrome que audita acessibilidade usando o motor axe-core.'],
      ['axe-core 4.10', 'Motor de testes automáticos (Deque) que roda 35 regras baseadas na WCAG 2.2 direto no DOM da página.'],
      ['Isento de CEP', 'Como não houve participantes humanos nem dados pessoais (só páginas públicas), não exigiu aprovação em comitê de ética.'],
    ],
    qa: 'Por que a data (08/06/2025) é tão destacada? Porque interfaces web mudam toda semana; os números refletem exatamente o estado daquele dia.',
  },
  resultados: {
    part: 'Participante 3 · Resultados',
    what: 'Apresenta a Tabela 1 do artigo (118 verificações totais) com o ranking de conformidade, os recortes reais das barras dos relatórios e os 3 números mais impactantes.',
    why: 'É o coração quantitativo do estudo: mesmo com o Gemini liderando em 92%, 100% das 4 plataformas tiveram pelo menos uma falha crítica, e ~63% dos erros ficaram em Perceptível + Operável.',
    terms: [
      ['Taxa de conformidade', 'Fórmula simples: (testes aprovados ÷ total analisado) × 100%. Ex.: Gemini = 24 ÷ 26 = 92%.'],
      ['Severidade axe-core', 'Classifica o impacto da falha: crítica (13%), grave (54%) e moderada (33%). Crítica pode impedir totalmente o uso.'],
    ],
    qa: 'Por que o "Total analisado" muda de 26 a 34 entre plataformas? Porque o axe-core só contabiliza regras aplicáveis aos elementos HTML que existem naquela página específica.',
  },
  violacoes: {
    part: 'Participante 3 · Discussão & Violações',
    what: 'Traduz os números em exemplos reais: botões fora do alcance do Tab (#upload-file-btn), contraste fraco (#8F8F8F = 3,07:1 vs. #727272 = 4,57:1), saltos de foco e HTML/ARIA mal usado.',
    why: 'Faz a turma entender o impacto humano real: sem teclado não dá para anexar arquivo; sem contraste, quem tem baixa visão mal lê; e um design token ruim espalha o erro por todo o site.',
    terms: [
      ['WCAG 2.1.1 (Teclado)', 'Todo botão ou função precisa ser alcançável e acionável usando apenas o teclado (Tab / Enter / Espaço).'],
      ['WCAG 1.4.3 (Contraste)', 'Texto normal exige contraste mínimo de 4,5:1 contra o fundo. O cinza #8F8F8F ficou em 3,07:1 (“Chats”) e 3,23:1.'],
      ['focus-guard 28 → 1', 'Quando o foco do teclado "pula" fora de ordem lógica (do 28º item direto para o 1º), desorientando o usuário.'],
      ['Design token', 'Variável de cor/estilo reutilizada em vários componentes; se um token nasce sem contraste, quebra várias telas juntas.'],
    ],
    qa: 'Atenção (veja o backup B2): nos relatórios brutos, a falha automática de contraste aparece no ChatGPT e no Claude; já o texto do artigo menciona o cinza #8F8F8F também em Copilot e Gemini.',
  },
  recomendacoes: {
    part: 'Participante 4 · Recomendações',
    what: 'Mostra as 3 correções imediatas propostas pelos autores (contraste ≥ 4,5:1, rotulagem acessível e navegação por teclado), comparando evidências de 2025 com exemplos corrigidos de hoje.',
    why: 'É a virada otimista da apresentação: prova que não precisa mexer na IA nem reescrever o back-end — ajustes simples de HTML, CSS e ARIA resolvem a maior parte das barreiras críticas e graves.',
    terms: [
      ['aria-label', 'Atributo HTML que dá um nome falado por leitores de tela para botões que só têm ícone (ex.: “Anexar arquivo”).'],
      ['tabindex="0"', 'Coloca um controle personalizado na sequência natural da tecla Tab (melhor ainda é usar <button> nativo).'],
      ['Foco visível', 'O contorno colorido que mostra onde o cursor do teclado está — essencial para quem não usa mouse.'],
    ],
    qa: 'As capturas de "hoje" provam que todas as plataformas já estão 100% conformes? Não — são exemplos ilustrativos pontuais (em contas logadas), não uma reexecução formal do teste de 2025.',
  },
  conclusao: {
    part: 'Participante 4 · Considerações Finais',
    what: 'Fecha as conclusões do artigo (alta tecnologia ≠ inclusão automática; validação contínua no front-end) e lista os 3 próximos passos planejados pelos autores.',
    why: 'Mostra maturidade científica: reconhece o que o estudo conseguiu responder e o que ainda precisa ser investigado com usuários reais e critérios mais novos da WCAG 2.2.',
    terms: [
      ['NVDA / JAWS / VoiceOver / TalkBack', 'Principais leitores de tela usados por pessoas cegas ou com baixa visão no Windows, macOS/iOS e Android.'],
      ['WCAG 2.2 (2.4.11, 2.5.8, 3.3.8)', 'Critérios novos cobrindo foco não encoberto por barras fixas, tamanho mínimo de clique (24×24 px) e login acessível.'],
    ],
    qa: 'Por que integrar testes automáticos no fluxo de desenvolvimento (CI/CD)? Para impedir que uma atualização futura quebre de novo o contraste ou o teclado (regressão).',
  },
  licoes: {
    part: 'Participante 4 · Lições Aprendidas',
    what: 'Sintetiza os 3 aprendizados práticos do grupo: acessibilidade desde o primeiro protótipo, cuidado com design tokens e enxergar automação como ponto de partida (não linha de chegada).',
    why: 'Atende diretamente ao item "Lições aprendidas" da rubrica da professora, conectando o artigo ao dia a dia de quem projeta e programa interfaces.',
    terms: [
      ['HTML semântico', 'Usar a tag certa para cada função (<button>, <nav>, <main>) em vez de empilhar <div> genéricas.'],
      ['Piso, não teto', 'Passar no teste automático é o mínimo aceitável; garantir boa experiência exige testar sem mouse e com usuários.'],
    ],
    qa: 'Se perguntarem o que vocês aplicariam já no próximo trabalho da faculdade: começar com <button> nativo, checar contraste ≥ 4,5:1 e testar o site inteiro só no Tab.',
  },
  referencias: {
    part: 'Participante 4 · Referências & Encerramento',
    what: 'Exibe a referência principal do artigo em formato ABNT, as obras-chave citadas ao longo da apresentação e a identificação final dos 4 integrantes do grupo.',
    why: 'Cumpre rigorosamente os requisitos formais de entrega da disciplina (ABNT + identificação completa do grupo).',
    terms: [
      ['DOI', 'Identificador permanente do artigo científico (10.5753/ihc_estendido.2025.13268), hospedado na SBC OpenLib.'],
    ],
    qa: 'Deixe este slide aberto durante as perguntas; se a turma perguntar sobre critérios WCAG ou dados por plataforma, pule para os backups (slides 12 e 13).',
  },
  'bk-wcag': {
    part: 'Guia WCAG 2.2',
    what: 'Cola rápida dos códigos WCAG 2.2 mencionados no artigo — à esquerda os que falharam na auditoria; à direita os previstos para trabalhos futuros.',
    why: 'Serve de apoio imediato se a professora ou algum colega perguntar o significado exato de um número como "2.1.1", "4.1.2" ou "2.5.8".',
    terms: [
      ['Nível A vs. AA', 'Nível A são requisitos básicos essenciais (teclado, nome de botão); Nível AA adiciona exigências como contraste 4,5:1.'],
    ],
    qa: 'Você não precisa decorar todos os códigos: basta saber que 1.4.3 é contraste, 2.1.1 é teclado, 2.4.3 é ordem do foco e 4.1.2 é nome/ARIA.',
  },
  'bk-evidencias': {
    part: 'Evidências Brutas',
    what: 'Detalha o que apareceu especificamente em cada relatório bruto publicado pelos autores em 08/06/2025 (ChatGPT, Claude, Copilot e Gemini).',
    why: 'Protege o grupo caso alguém faça uma pergunta bem técnica sobre diferenças entre o resumo do artigo e os arquivos individuais do axe-core.',
    terms: [
      ['Tab stops', 'Etapa do Accessibility Insights que mapeia visualmente a ordem de foco e sinaliza elementos inalcançáveis para revisão manual.'],
      ['nested-interactive', 'Erro de colocar um elemento clicável dentro de outro clicável (encontrado no Gemini).'],
    ],
    qa: 'Excelente carta na manga se a professora perguntar "mas qual foi exatamente o erro do Copilot ou do Gemini?".',
  },
};

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export function createStudyController(slides, mainCount, onToggle) {
  const drawer = document.getElementById('study-drawer');
  if (!drawer) {
    return {
      isOpen: () => false,
      toggle: () => false,
      close: () => {},
      update: () => {},
    };
  }

  const headTitle = drawer.querySelector('#study-slide-title');
  const headPart = drawer.querySelector('#study-part');
  const body = drawer.querySelector('#study-body');
  const closeBtn = drawer.querySelector('#study-close');
  let lastSlideId = null;

  const isOpen = () => document.body.classList.contains('study-open');

  function setOpen(open) {
    document.body.classList.toggle('study-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    drawer.inert = !open;
    onToggle?.(open);
    return open;
  }

  drawer.inert = true;
  closeBtn?.addEventListener('click', () => setOpen(false));

  function update(slideEl, idx) {
    if (slideEl.id === lastSlideId) return;
    lastSlideId = slideEl.id;
    const info = STUDY_BY_ID[slideEl.id];
    const numLabel = idx < mainCount ? `Slide ${idx + 1} de ${mainCount}` : `Backup ${idx - mainCount + 1}`;
    const headingEl = slideEl.querySelector('h2, h1');
    const rawHeading = headingEl
      ? headingEl.innerHTML.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
      : slideEl.id;

    if (headPart) headPart.textContent = info ? `${numLabel} · ${info.part}` : numLabel;
    if (headTitle) headTitle.textContent = rawHeading;
    if (!body) return;

    if (!info) {
      body.innerHTML = `<p class="study-p">Use as setas <b>←</b> e <b>→</b> para navegar pelos slides enquanto acompanha este guia.</p>`;
      return;
    }

    const termsHtml = info.terms
      .map(([t, d]) => `<li><strong>${esc(t)}:</strong> ${esc(d)}</li>`)
      .join('');

    body.innerHTML = `
      <section class="study-sec">
        <h3>O que este slide mostra</h3>
        <p class="study-p">${esc(info.what)}</p>
      </section>
      <section class="study-sec">
        <h3>Por que isso importa</h3>
        <p class="study-p">${esc(info.why)}</p>
      </section>
      <section class="study-sec">
        <h3>Termos explicados fácil</h3>
        <ul class="study-terms">${termsHtml}</ul>
      </section>
      <section class="study-sec study-qa">
        <h3>Se perguntarem na aula</h3>
        <p class="study-p">${esc(info.qa)}</p>
      </section>
      <details class="study-overview">
        <summary>Resumo geral do trabalho (30s)</summary>
        <p>O artigo do <b>IHC 2025</b> (De Souza, Silveira &amp; Monteiro) auditou as páginas iniciais de <b>ChatGPT, Copilot, Gemini e Claude</b> em 08/06/2025 com <b>Accessibility Insights + axe-core 4.10</b> (35 regras WCAG 2.2).</p>
        <p><b>Placar (118 testes):</b> Gemini 92% · Copilot 79% · Claude 77% · ChatGPT 75% — mas <b>100%</b> tiveram ≥ 1 falha crítica e <b>~63%</b> ficaram em contraste e teclado. A boa notícia: <b>3 ajustes simples de front-end</b> resolvem a maioria das falhas.</p>
      </details>
    `;
    body.scrollTop = 0;
  }

  return {
    isOpen,
    toggle: () => setOpen(!isOpen()),
    close: () => (isOpen() ? setOpen(false) : false),
    update,
  };
}

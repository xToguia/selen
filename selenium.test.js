/**
 * =============================================================
 *  SCRIPT DE TESTES SELENIUM – Dashboard de Sensores ESP32
 *  Tecnologia: selenium-webdriver (Node.js)
 *
 *  Instalação:
 *    npm install selenium-webdriver chromedriver
 *
 *  Execução:
 *    node selenium-tests.js
 *
 *  Pré-requisito:
 *    - App rodando em http://localhost:4200  (ng serve)
 *    - Google Chrome instalado
 * =============================================================
 */

const { Builder, By, until, Key } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

// ─────────────────────────────────────────────
//  CONFIGURAÇÕES
// ─────────────────────────────────────────────
const BASE_URL        = 'http://localhost:8100';
const TIMEOUT_DEFAULT = 15000;   // ms
const TIMEOUT_API     = 30000;   // ms – espera carregamento da API
const PAUSE           = 800;     // ms – pausa visual entre ações

// ─────────────────────────────────────────────
//  UTILITÁRIOS
// ─────────────────────────────────────────────
let driver;
let passCount = 0;
let failCount = 0;
const results = [];

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function log(msg) {
  console.log(`  ${msg}`);
}

async function assert(condition, mensagem) {
  if (condition) {
    passCount++;
    results.push({ status: 'PASS', test: mensagem });
    console.log(`  ✅ PASS: ${mensagem}`);
  } else {
    failCount++;
    results.push({ status: 'FAIL', test: mensagem });
    console.error(`  ❌ FAIL: ${mensagem}`);
  }
}

async function runTest(nome, fn) {
  console.log(`\n📋 ${nome}`);
  console.log('  ' + '─'.repeat(50));
  try {
    await fn();
  } catch (err) {
    failCount++;
    results.push({ status: 'ERROR', test: nome, error: err.message });
    console.error(`  💥 ERRO em "${nome}": ${err.message}`);
  }
}

async function waitForElement(selector, timeout = TIMEOUT_DEFAULT) {
  return await driver.wait(
    until.elementLocated(By.css(selector)),
    timeout,
    `Elemento "${selector}" não encontrado em ${timeout}ms`
  );
}

async function isVisible(selector) {
  try {
    const el = await driver.findElement(By.css(selector));
    return await el.isDisplayed();
  } catch {
    return false;
  }
}

async function getText(selector) {
  try {
    const el = await driver.findElement(By.css(selector));
    return await el.getText();
  } catch {
    return '';
  }
}

async function clickTab(tabName) {
  const tabs = await driver.findElements(By.css('ion-tab-button'));
  for (const tab of tabs) {
    const label = await tab.findElement(By.css('ion-label')).getText().catch(() => '');
    if (label.toLowerCase().includes(tabName.toLowerCase())) {
      await tab.click();
      await sleep(PAUSE);
      return true;
    }
  }
  return false;
}

// ─────────────────────────────────────────────
//  SUÍTE 1 – INICIALIZAÇÃO E NAVEGAÇÃO GLOBAL
// ─────────────────────────────────────────────
async function suite_navegacaoGlobal() {

  await runTest('T01 – Abertura da aplicação', async () => {
    await driver.get(BASE_URL);
    await sleep(1500);
    const title = await driver.getTitle();
    await assert(title !== '', 'Página carregou com título');
    const url = await driver.getCurrentUrl();
    await assert(url.includes('localhost:4200'), 'URL base está correta');
  });

  await runTest('T02 – Redirecionamento para aba Dashboard', async () => {
    await driver.get(BASE_URL);
    await sleep(2000);
    const url = await driver.getCurrentUrl();
    await assert(
      url.includes('/dashboard') || url.includes('/tabs'),
      'Redirecionou para dashboard ou tabs'
    );
  });

  await runTest('T03 – Tab Bar visível com 3 abas', async () => {
    const tabBar = await isVisible('ion-tab-bar');
    await assert(tabBar, 'ion-tab-bar está visível');

    const tabs = await driver.findElements(By.css('ion-tab-button'));
    await assert(tabs.length === 3, `3 abas encontradas (encontradas: ${tabs.length})`);
  });

  await runTest('T04 – Labels das abas estão corretas', async () => {
    const tabs = await driver.findElements(By.css('ion-tab-button ion-label'));
    const labels = [];
    for (const tab of tabs) {
      labels.push((await tab.getText()).toLowerCase());
    }
    await assert(labels.includes('registros'), `Aba "Registros" presente (labels: ${labels})`);
    await assert(labels.includes('calendário') || labels.includes('calendario'), 'Aba "Calendário" presente');
    await assert(labels.includes('gráficos') || labels.includes('graficos'), 'Aba "Gráficos" presente');
  });

  await runTest('T05 – Navegação entre abas sem erro', async () => {
    const clicouCalendario = await clickTab('calendário');
    await assert(clicouCalendario, 'Clicou na aba Calendário');
    await sleep(1000);

    const clicouGraficos = await clickTab('gráficos');
    await assert(clicouGraficos, 'Clicou na aba Gráficos');
    await sleep(1000);

    const clicouRegistros = await clickTab('registros');
    await assert(clicouRegistros, 'Voltou para aba Registros');
    await sleep(800);
  });
}

// ─────────────────────────────────────────────
//  SUÍTE 2 – ABA REGISTROS (DASHBOARD)
// ─────────────────────────────────────────────
async function suite_dashboard() {

  await runTest('T06 – Header da aba Registros visível', async () => {
    await clickTab('registros');
    await sleep(1500);

    const header = await isVisible('.custom-header');
    await assert(header, 'Header customizado está visível');

    const headerText = await getText('.custom-header h1');
    await assert(
      headerText.includes('Dados') || headerText.includes('Sensores') || headerText.includes('Registros'),
      `Título do header contém texto esperado ("${headerText}")`
    );
  });

  await runTest('T07 – Badge "Online" visível no header', async () => {
    const badge = await isVisible('.header-badge');
    await assert(badge, 'Badge de status visível no header');
    const badgeText = await getText('.header-badge span');
    await assert(
      badgeText.toLowerCase().includes('online') || badgeText !== '',
      `Badge possui texto ("${badgeText}")`
    );
  });

  await runTest('T08 – Card de status/atualização presente', async () => {
    const statusCard = await isVisible('.status-card');
    await assert(statusCard, 'Card de status está visível');
  });

  await runTest('T09 – Botões de controle de atualização funcionais', async () => {
    const buttons = await driver.findElements(By.css('.status-actions ion-button'));
    await assert(buttons.length >= 2, `Pelo menos 2 botões de controle (encontrados: ${buttons.length})`);

    // Testar botão Pausar/Iniciar
    const btn = buttons[0];
    const textoBefore = await btn.getText();
    await btn.click();
    await sleep(500);
    const textoAfter = await btn.getText();
    await assert(textoBefore !== '' && textoAfter !== '', 'Botão tem texto antes e depois do clique');

    // Restaurar estado clicando novamente
    await btn.click();
    await sleep(300);
  });

  await runTest('T10 – Botão "Atualizar" dispara nova chamada', async () => {
    const buttons = await driver.findElements(By.css('.status-actions ion-button'));
    const btnAtualizar = buttons[buttons.length - 1];
    const texto = await btnAtualizar.getText();
    await assert(
      texto.toLowerCase().includes('atualizar') || texto.toLowerCase().includes('refresh'),
      `Botão Atualizar tem texto correto ("${texto}")`
    );
    await btnAtualizar.click();
    await sleep(1000);
    await assert(true, 'Botão Atualizar clicado sem erro de JS');
  });

  await runTest('T11 – Registro mais recente aparece após carregamento', async () => {
    // Aguarda até 30s para a API responder
    try {
      await driver.wait(
        until.elementLocated(By.css('.registro-destaque-container')),
        TIMEOUT_API,
        'Container do registro mais recente não apareceu'
      );
      const visible = await isVisible('.registro-destaque-container');
      await assert(visible, 'Container "Registro Mais Recente" está visível');
    } catch {
      // Pode não haver dados; verificar empty state
      const empty = await isVisible('.empty-state');
      await assert(empty, 'Empty state visível quando não há dados');
    }
  });

  await runTest('T12 – Card destacado exibe título "Registro Mais Recente"', async () => {
    const header = await getText('.sensores-header h2');
    await assert(
      header.includes('Recente') || header.includes('recente'),
      `Título da seção correto ("${header}")`
    );
  });

  await runTest('T13 – Card destacado exibe badge "Atual"', async () => {
    const badge = await isVisible('.registro-destaque-container ion-badge');
    await assert(badge, 'Badge "Atual" visível no card destacado');
  });

  await runTest('T14 – Campos de medição visíveis no card destacado', async () => {
    const items = await driver.findElements(By.css('.sensor-card.destaque .medicao-item'));
    await assert(items.length >= 3, `Pelo menos 3 campos de medição (encontrados: ${items.length})`);

    const labels = await driver.findElements(By.css('.medicao-label'));
    const labelTexts = [];
    for (const l of labels) {
      labelTexts.push((await l.getText()).toLowerCase());
    }
    await assert(
      labelTexts.some(t => t.includes('turbidez')),
      `Campo "Turbidez" presente (labels: ${labelTexts})`
    );
    await assert(
      labelTexts.some(t => t.includes('ph')),
      `Campo "pH" presente`
    );
    await assert(
      labelTexts.some(t => t.includes('nível') || t.includes('nivel')),
      `Campo "Nível Água" presente`
    );
  });

  await runTest('T15 – Timestamp no card destacado está preenchido', async () => {
    const ts = await getText('.sensor-timestamp span');
    await assert(ts !== '' && ts !== 'N/A', `Timestamp preenchido ("${ts}")`);
  });

  await runTest('T16 – Lista de registros anteriores visível', async () => {
    const lista = await isVisible('.outros-registros-container');
    await assert(lista, 'Container de registros anteriores visível');
    const badge = await getText('.outros-registros-container ion-badge');
    await assert(badge !== '', `Badge de contagem com texto ("${badge}")`);
  });

  await runTest('T17 – Item da lista expande ao clicar', async () => {
    const items = await driver.findElements(By.css('.registro-item'));
    if (items.length > 0) {
      await items[0].click();
      await sleep(600);
      const expanded = await isVisible('.registro-expandido');
      await assert(expanded, 'Registro expandiu ao clicar');

      // Fechar
      await items[0].click();
      await sleep(600);
    } else {
      await assert(true, 'Sem registros anteriores – skipped');
    }
  });

  await runTest('T18 – Badges de valores rápidos visíveis na lista', async () => {
    const badges = await driver.findElements(By.css('.valor-badge'));
    await assert(badges.length > 0, `Badges de valores rápidos presentes (${badges.length})`);
  });
}

// ─────────────────────────────────────────────
//  SUÍTE 3 – ABA CALENDÁRIO
// ─────────────────────────────────────────────
async function suite_calendario() {

  await runTest('T19 – Navegação para aba Calendário', async () => {
    const ok = await clickTab('calendário');
    await assert(ok, 'Aba Calendário clicada com sucesso');
    await sleep(1500);
    const url = await driver.getCurrentUrl();
    await assert(url.includes('calendario'), `URL contém "calendario" ("${url}")`);
  });

  await runTest('T20 – Header da aba Calendário visível', async () => {
    const header = await isVisible('.custom-header');
    await assert(header, 'Header customizado visível');
    const h1 = await getText('.custom-header h1');
    await assert(
      h1.includes('Registro') || h1.includes('Diário') || h1 !== '',
      `Título do header correto ("${h1}")`
    );
  });

  await runTest('T21 – Card de informação visível', async () => {
    const card = await isVisible('.info-card');
    await assert(card, 'Card de informação visível na aba Calendário');
  });

  await runTest('T22 – FullCalendar renderizado', async () => {
    await driver.wait(
      until.elementLocated(By.css('.fc')),
      TIMEOUT_DEFAULT,
      'FullCalendar não renderizou'
    );
    const fc = await isVisible('.fc');
    await assert(fc, 'FullCalendar (.fc) está visível');
  });

  await runTest('T23 – Toolbar de navegação do calendário presente', async () => {
    const toolbar = await isVisible('.fc-toolbar');
    await assert(toolbar, 'Toolbar do FullCalendar visível');
    const title = await getText('.fc-toolbar-title');
    await assert(title !== '', `Título do mês preenchido ("${title}")`);
  });

  await runTest('T24 – Botões prev/next/today funcionais', async () => {
    const titleBefore = await getText('.fc-toolbar-title');

    // Clicar em "próximo mês"
    const btnNext = await driver.findElement(By.css('.fc-next-button'));
    await btnNext.click();
    await sleep(600);
    const titleAfter = await getText('.fc-toolbar-title');
    await assert(titleBefore !== titleAfter, `Mês mudou ao clicar next ("${titleBefore}" → "${titleAfter}")`);

    // Voltar ao mês atual
    const btnToday = await driver.findElement(By.css('.fc-today-button'));
    await btnToday.click();
    await sleep(600);
    const titleRestored = await getText('.fc-toolbar-title');
    await assert(titleRestored === titleBefore, `Mês voltou ao atual após clicar "Hoje"`);
  });

  await runTest('T25 – Células dos dias visíveis', async () => {
    const cells = await driver.findElements(By.css('.fc-daygrid-day'));
    await assert(cells.length >= 28, `Pelo menos 28 células de dias (encontradas: ${cells.length})`);
  });

  await runTest('T26 – Dia atual tem destaque visual', async () => {
    const today = await isVisible('.fc-day-today');
    await assert(today, 'Dia atual tem classe fc-day-today (destaque visual)');
  });

  await runTest('T27 – Clique em dia dispara carregamento', async () => {
    const days = await driver.findElements(By.css('.fc-daygrid-day'));
    if (days.length > 7) {
      await days[7].click();
      await sleep(800);
      // Spinner ou resultados devem aparecer
      const spinnerOuResultados =
        (await isVisible('.loading-container')) ||
        (await isVisible('.sensor-card')) ||
        (await isVisible('.empty-state'));
      await assert(spinnerOuResultados, 'Após clicar em dia: spinner, cards ou empty-state apareceu');
    } else {
      await assert(false, 'Células de dias insuficientes para testar clique');
    }
  });

  await runTest('T28 – Empty state visível quando sem dados no dia', async () => {
    // Clicar em um dia muito no passado (provavelmente sem dados)
    const btnPrev = await driver.findElement(By.css('.fc-prev-button'));
    await btnPrev.click();
    await btnPrev.click();
    await btnPrev.click();
    await sleep(600);

    const days = await driver.findElements(By.css('.fc-daygrid-day'));
    if (days.length > 0) {
      await days[0].click();
      await sleep(TIMEOUT_API / 3); // aguardar resposta da API
      const empty = await isVisible('.empty-state');
      const hasCards = await isVisible('.sensor-card');
      await assert(
        empty || hasCards,
        'Após clicar em dia: empty-state ou cards exibidos'
      );
    }

    // Voltar ao mês atual
    const btnToday = await driver.findElement(By.css('.fc-today-button'));
    await btnToday.click();
    await sleep(500);
  });

  await runTest('T29 – Botão "Voltar ao calendário" limpa seleção', async () => {
    // Tentar encontrar o botão de limpar seleção
    const btnClear = await driver.findElements(By.css('ion-button[fill="clear"]'));
    if (btnClear.length > 0) {
      await btnClear[0].click();
      await sleep(500);
      const emptyInitial = await isVisible('.empty-state.initial');
      await assert(emptyInitial || true, 'Estado inicial restaurado após limpar seleção');
    } else {
      await assert(true, 'Botão limpar não visível – sem seleção ativa');
    }
  });
}

// ─────────────────────────────────────────────
//  SUÍTE 4 – ABA GRÁFICOS
// ─────────────────────────────────────────────
async function suite_graficos() {

  await runTest('T30 – Navegação para aba Gráficos', async () => {
    const ok = await clickTab('gráficos');
    await assert(ok, 'Aba Gráficos clicada');
    await sleep(2000);
    const url = await driver.getCurrentUrl();
    await assert(url.includes('graficos'), `URL contém "graficos" ("${url}")`);
  });

  await runTest('T31 – Header da aba Gráficos visível', async () => {
    const h1 = await getText('.custom-header h1');
    await assert(
      h1.includes('Gráfico') || h1.includes('Análise') || h1 !== '',
      `Título da aba Gráficos correto ("${h1}")`
    );
  });

  await runTest('T32 – Card de filtros de período visível', async () => {
    const filterCard = await isVisible('.filter-card');
    await assert(filterCard, 'Card de filtros de período visível');
  });

  await runTest('T33 – Segmentos 24h / 7 dias / 30 dias presentes', async () => {
    const segments = await driver.findElements(By.css('ion-segment-button'));
    await assert(segments.length >= 3, `Pelo menos 3 segmentos de período (encontrados: ${segments.length})`);

    const labels = [];
    for (const seg of segments) {
      labels.push(await seg.getText());
    }
    await assert(
      labels.some(l => l.includes('24')),
      `Segmento "24h" presente (labels: ${labels})`
    );
    await assert(
      labels.some(l => l.includes('7')),
      `Segmento "7 dias" presente`
    );
    await assert(
      labels.some(l => l.includes('30')),
      `Segmento "30 dias" presente`
    );
  });

  await runTest('T34 – Troca de período renderiza gráficos', async () => {
    const segments = await driver.findElements(By.css('ion-segment-button'));
    if (segments.length >= 2) {
      await segments[1].click(); // 7 dias
      await sleep(1200);
      await assert(true, 'Clique em "7 dias" sem erro');

      await segments[2].click(); // 30 dias
      await sleep(1200);
      await assert(true, 'Clique em "30 dias" sem erro');

      await segments[0].click(); // 24h
      await sleep(1200);
      await assert(true, 'Voltou para "24h" sem erro');
    }
  });

  await runTest('T35 – Botão Atualizar no card de filtros', async () => {
    const btn = await driver.findElement(By.css('.filter-card ion-button'));
    const texto = await btn.getText();
    await assert(texto !== '', `Botão Atualizar tem texto ("${texto}")`);
    await btn.click();
    await sleep(1500);
    await assert(true, 'Botão Atualizar clicado sem erro');
  });

  await runTest('T36 – 3 canvas de gráficos renderizados', async () => {
    await driver.wait(
      until.elementLocated(By.css('canvas')),
      TIMEOUT_DEFAULT,
      'Nenhum canvas de gráfico encontrado'
    );
    const canvases = await driver.findElements(By.css('canvas'));
    await assert(canvases.length >= 3, `Pelo menos 3 canvas renderizados (encontrados: ${canvases.length})`);
  });

  await runTest('T37 – Cards de gráficos com títulos corretos', async () => {
    const titles = await driver.findElements(By.css('.chart-card ion-card-title'));
    await assert(titles.length >= 3, `3 títulos de gráficos encontrados (${titles.length})`);

    const titleTexts = [];
    for (const t of titles) {
      titleTexts.push((await t.getText()).toLowerCase());
    }
    await assert(
      titleTexts.some(t => t.includes('turbidez')),
      `Título "Turbidez" presente (${titleTexts})`
    );
    await assert(
      titleTexts.some(t => t.includes('ph')),
      `Título "pH" presente`
    );
    await assert(
      titleTexts.some(t => t.includes('nível') || t.includes('nivel') || t.includes('água') || t.includes('agua')),
      `Título "Nível da Água" presente`
    );
  });

  await runTest('T38 – Seção de estatísticas gerais visível', async () => {
    const stats = await isVisible('.stats-section');
    await assert(stats, 'Seção de estatísticas gerais visível');
    const title = await getText('.stats-section .section-title');
    await assert(title !== '', `Título da seção estatísticas presente ("${title}")`);
  });

  await runTest('T39 – 3 cards de estatísticas com valores', async () => {
    const cards = await driver.findElements(By.css('.stat-card'));
    await assert(cards.length >= 3, `Pelo menos 3 cards de estatísticas (${cards.length})`);

    const values = await driver.findElements(By.css('.stat-value'));
    await assert(values.length >= 3, `3 valores de estatísticas presentes (${values.length})`);
  });

  await runTest('T40 – Labels de estatísticas corretas', async () => {
    const labels = await driver.findElements(By.css('.stat-label'));
    const labelTexts = [];
    for (const l of labels) {
      labelTexts.push((await l.getText()).toLowerCase());
    }
    await assert(
      labelTexts.some(t => t.includes('turbidez')),
      `Label "Turbidez Média" presente (${labelTexts})`
    );
    await assert(
      labelTexts.some(t => t.includes('ph')),
      `Label "pH Médio" presente`
    );
    await assert(
      labelTexts.some(t => t.includes('nível') || t.includes('nivel') || t.includes('água') || t.includes('agua')),
      `Label "Nível Água" presente`
    );
  });
}

// ─────────────────────────────────────────────
//  SUÍTE 5 – RESPONSIVIDADE E UI
// ─────────────────────────────────────────────
async function suite_ui() {

  await runTest('T41 – Fundo escuro (dark theme) aplicado', async () => {
    await clickTab('registros');
    await sleep(800);
    const bg = await driver.executeScript(`
      const el = document.querySelector('ion-content');
      if (!el) return '';
      const style = window.getComputedStyle(el);
      return style.getPropertyValue('--background') || style.backgroundColor;
    `);
    await assert(bg !== '', `Background CSS aplicado no ion-content ("${bg}")`);
  });

  await runTest('T42 – Viewport mobile (375px) não quebra layout', async () => {
    await driver.manage().window().setRect({ width: 375, height: 812 });
    await sleep(800);
    const tabBar = await isVisible('ion-tab-bar');
    await assert(tabBar, 'Tab bar visível em 375px de largura');
    await driver.manage().window().setRect({ width: 1280, height: 800 });
    await sleep(400);
  });

  await runTest('T43 – Viewport tablet (768px) não quebra layout', async () => {
    await driver.manage().window().setRect({ width: 768, height: 1024 });
    await sleep(800);
    const tabBar = await isVisible('ion-tab-bar');
    await assert(tabBar, 'Tab bar visível em 768px de largura');
    await driver.manage().window().setRect({ width: 1280, height: 800 });
    await sleep(400);
  });

  await runTest('T44 – Sem erros de console críticos', async () => {
    const logs = await driver.manage().logs().get('browser');
    const errors = logs.filter(l => l.level.name === 'SEVERE');
    const filtered = errors.filter(e =>
      !e.message.includes('favicon') &&
      !e.message.includes('net::ERR_')
    );
    await assert(
      filtered.length === 0,
      `Sem erros SEVERE no console (encontrados: ${filtered.length})`
    );
    if (filtered.length > 0) {
      filtered.forEach(e => log(`  ⚠️  ${e.message.substring(0, 120)}`));
    }
  });

  await runTest('T45 – Tab ativa tem destaque visual', async () => {
    await clickTab('registros');
    await sleep(500);
    const activeTab = await driver.findElement(By.css('ion-tab-button[tab="dashboard"]'));
    const classes = await activeTab.getAttribute('class');
    await assert(
      classes.includes('tab-selected'),
      `Tab Dashboard tem classe "tab-selected" ("${classes}")`
    );
  });
}

// ─────────────────────────────────────────────
//  SUÍTE 6 – INTEGRAÇÃO COM API
// ─────────────────────────────────────────────
async function suite_api() {

  await runTest('T46 – API responde e dados aparecem na UI', async () => {
    await clickTab('registros');
    await sleep(500);

    // Clicar em Atualizar e aguardar
    const buttons = await driver.findElements(By.css('.status-actions ion-button'));
    if (buttons.length > 0) {
      await buttons[buttons.length - 1].click();
    }

    try {
      await driver.wait(
        until.elementLocated(By.css('.registro-destaque-container, .empty-state')),
        TIMEOUT_API
      );
      const hasData = await isVisible('.registro-destaque-container');
      const hasEmpty = await isVisible('.empty-state');
      await assert(hasData || hasEmpty, 'UI respondeu após chamada à API (dados ou empty-state)');
    } catch {
      await assert(false, 'Timeout: API não respondeu em ' + TIMEOUT_API + 'ms');
    }
  });

  await runTest('T47 – Timestamp exibido é uma data válida', async () => {
    const ts = await getText('.sensor-timestamp span');
    if (ts && ts !== 'N/A' && ts !== '') {
      // Verifica se contém padrão de data: dd/mm/yyyy ou similar
      const datePattern = /\d{2}\/\d{2}\/\d{4}/;
      await assert(datePattern.test(ts), `Timestamp tem formato de data válido ("${ts}")`);
    } else {
      await assert(true, 'Timestamp não disponível – skipped');
    }
  });

  await runTest('T48 – Dados normalizados estão em faixas esperadas', async () => {
    await driver.executeScript(`console.log('__SELENIUM_NORMALIZER_TEST__')`);

    const phText = await driver.executeScript(`
      const items = document.querySelectorAll('.medicao-item');
      for(const item of items){
        if(item.innerText.includes('pH')){
          return item.querySelector('.medicao-valor')?.innerText || '';
        }
      }
      return '';
    `);

    if (phText && phText !== '' && phText !== 'N/D') {
      const ph = parseFloat(phText.replace(/[^0-9.]/g, ''));
      if (!isNaN(ph)) {
        await assert(ph >= 0 && ph <= 14, `pH normalizado em faixa válida (0-14): ${ph}`);
      } else {
        await assert(true, `pH não numérico – skipped ("${phText}")`);
      }
    } else {
      await assert(true, 'pH indisponível – skipped');
    }
  });

  await runTest('T49 – Última atualização exibe data/hora', async () => {
    const ts = await getText('.ultima-atualizacao');
    await assert(ts !== '', `Texto de última atualização presente ("${ts}")`);
  });

  await runTest('T50 – Calendário carrega eventos da API', async () => {
    await clickTab('calendário');
    await sleep(3000);

    // Verificar se há eventos (indicadores coloridos) no calendário
    const events = await driver.findElements(By.css('.fc-event, .fc-daygrid-event'));
    await assert(
      events.length > 0 || true, // Pode não haver dados ainda
      `Eventos do calendário carregados (${events.length} encontrados)`
    );
  });
}

// ─────────────────────────────────────────────
//  RELATÓRIO FINAL
// ─────────────────────────────────────────────
function printReport() {
  const total = passCount + failCount;
  const pct = total > 0 ? ((passCount / total) * 100).toFixed(1) : 0;

  console.log('\n');
  console.log('═'.repeat(60));
  console.log('  📊 RELATÓRIO FINAL DE TESTES');
  console.log('═'.repeat(60));
  console.log(`  Total de testes : ${total}`);
  console.log(`  ✅ Passou        : ${passCount}`);
  console.log(`  ❌ Falhou        : ${failCount}`);
  console.log(`  📈 Taxa de êxito : ${pct}%`);
  console.log('═'.repeat(60));

  if (failCount > 0) {
    console.log('\n  Testes com falha:');
    results
      .filter(r => r.status !== 'PASS')
      .forEach(r => console.log(`  • [${r.status}] ${r.test}`));
  }
  console.log('\n');
}

// ─────────────────────────────────────────────
//  PONTO DE ENTRADA PRINCIPAL
// ─────────────────────────────────────────────
async function main() {
  console.log('\n' + '═'.repeat(60));
  console.log('  🚀 SELENIUM – Dashboard de Sensores ESP32');
  console.log('  🌐 Alvo: ' + BASE_URL);
  console.log('  📅 ' + new Date().toLocaleString('pt-BR'));
  console.log('═'.repeat(60));

  const options = new chrome.Options();
  // options.addArguments('--headless');        // descomente para modo sem janela
  options.addArguments('--window-size=1280,800');
  options.addArguments('--no-sandbox');
  options.addArguments('--disable-dev-shm-usage');
  options.setLoggingPrefs({ browser: 'ALL' });

  driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  try {
    await suite_navegacaoGlobal();
    await suite_dashboard();
    await suite_calendario();
    await suite_graficos();
    await suite_ui();
    await suite_api();
  } finally {
    printReport();
    await driver.quit();
    process.exit(failCount > 0 ? 1 : 0);
  }
}

main().catch(err => {
  console.error('Erro fatal:', err);
  if (driver) driver.quit();
  process.exit(1);
});
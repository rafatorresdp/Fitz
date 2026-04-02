// =======================================================
// Meu App • script.js
// Dica: como você está aprendendo, eu deixei comentários
// claros e simples. A ideia é você conseguir editar depois.
// =======================================================

// -------------------------------
// 0) Funções pequenas para facilitar
// -------------------------------
function byId(id){ return document.getElementById(id); }
function qs(sel){ return document.querySelector(sel); }
function qsa(sel){ return document.querySelectorAll(sel); }

// -------------------------------
// 1) Pegando elementos da tela (DOM)
// -------------------------------
const inputPeso   = byId("inputPeso");
const btnAdicionar = byId("btnAdicionar");
const pesoAtualEl = byId("pesoAtual");
const listaPesosEl = byId("listaPesos");

const inputMeta = byId("inputMeta");
const btnMeta   = byId("btnMeta");
const pesoMetaEl = byId("pesoMeta");
const difSemanaEl = byId("difSemana");
const difMetaEl   = byId("difMeta");

const canvasGrafico = byId("graficoPeso"); // canvas (Chart.js usa ele)
const menuItems = qsa(".sidebar li");
const sections  = qsa(".section");

// -------------------------------
// 2) Estado da aplicação (memória)
// -------------------------------
let pesos = [];
let meta  = null;
let grafico = null;

// Corpo
let dadosCorpo = {
  altura: null,
  idade: null,
  sexo: null,
  atividade: null,
  pescoco: null,
  cintura: null
};

let historicoCorpo = JSON.parse(localStorage.getItem("historicoCorpo") || "[]");

// Hábitos (mais abaixo)
let habitos = JSON.parse(localStorage.getItem("habitos")) || [
  // exemplos iniciais (você pode apagar)
  { id: cryptoRandomId(), nome: "Beber 2L de água", icone: "💧" },
  { id: cryptoRandomId(), nome: "Treinar", icone: "💪" },
  { id: cryptoRandomId(), nome: "Dormir 7h+", icone: "🌙" }
];
let habitosLog = JSON.parse(localStorage.getItem("habitosLog") || "{}");

// Data de hoje no formato estável
const hojeKey = getDateKey(new Date());

// Garante que existe um log para hoje
if (!habitosLog[hojeKey]) habitosLog[hojeKey] = {};

// -------------------------------
// 3) Init (roda quando a página está pronta)
// Observação: como o HTML usa "defer", isso já roda com DOM pronto.
// -------------------------------
init();

function init(){
  // Menu lateral (troca de seções)
  setupMenu();

  // Botão do menu (mobile)
  setupMenuMobile();

  // Carrega dados salvos (peso/meta)
  carregarPesoDoLocalStorage();

  // Corpo: ativa cálculo automático
  setupCorpo();

  // Renderiza histórico corpo (se tiver)
  atualizarHistoricoCorpo();

  // Hábitos: render inicial
  setupHabitos();

  // Dieta (aba alimentação)
  setTimeout(() => setupDieta(), 0);

  // Relógio/topbar
  atualizarTopbarHora();
  setInterval(atualizarTopbarHora, 30 * 1000);
}

// =======================================================
// MENU LATERAL
// =======================================================
function setupMenu(){
  menuItems.forEach(item => {
    item.addEventListener("click", () => {
      menuItems.forEach(i => i.classList.remove("active"));
      sections.forEach(s => s.classList.remove("active"));

      item.classList.add("active");

      const sectionId = item.getAttribute("data-section");
      const sec = byId(sectionId);
      if (sec) sec.classList.add("active");
    });
  });
}

function setupMenuMobile(){
  const btnMenu = byId("btnMenu");
  const sidebar = qs(".sidebar");
  const overlay = byId("sidebarOverlay");

  if (!btnMenu || !sidebar) return;

  function abrirFechar(){
    sidebar.classList.toggle("active");

    // overlay (se existir) ajuda a fechar clicando fora
    if (overlay){
      const aberto = sidebar.classList.contains("active");
      overlay.hidden = !aberto;
    }
  }

  btnMenu.addEventListener("click", abrirFechar);

  // Clicar no overlay fecha o menu
  overlay?.addEventListener("click", () => {
    sidebar.classList.remove("active");
    overlay.hidden = true;
  });

  // Quando clicar em uma opção do menu no mobile, fecha o menu
  menuItems.forEach(item => {
    item.addEventListener("click", () => {
      sidebar.classList.remove("active");
      if (overlay) overlay.hidden = true;
    });
  });
}

// =======================================================
// PESO + META
// =======================================================
function carregarPesoDoLocalStorage(){
  const dadosSalvos = localStorage.getItem("pesos");
  if (dadosSalvos) {
    pesos = JSON.parse(dadosSalvos);
  }

  const metaSalva = localStorage.getItem("meta");
  if (metaSalva) {
    meta = Number(metaSalva);
    pesoMetaEl.textContent = meta + " kg";
  }

  // Atualiza a tela depois de carregar
  atualizarTelaPeso();

  // Eventos
  btnAdicionar?.addEventListener("click", adicionarPeso);
  btnMeta?.addEventListener("click", salvarMeta);
  byId("btnLimpar")?.addEventListener("click", exportarBackupJSON);
  setupRestaurarBackup();
}

function salvarMeta(){
  const valorMeta = inputMeta.value;
  if (valorMeta === "") {
    alert("Digite uma meta!");
    return;
  }

  meta = Number(valorMeta);
  localStorage.setItem("meta", String(meta));
  pesoMetaEl.textContent = meta + " kg";
  inputMeta.value = "";

  // Atualiza texto da diferença pra meta
  calcularEstatisticasPeso();
}

function adicionarPeso(){
  const valor = inputPeso.value;

  if (valor === "") {
    alert("Digite um peso!");
    return;
  }

  const pesoNumero = Number(valor);

  const novoPeso = {
    valor: pesoNumero,
    data: new Date().toLocaleString()
  };

  pesos.push(novoPeso);
  localStorage.setItem("pesos", JSON.stringify(pesos));

  atualizarTelaPeso();
  inputPeso.value = "";
}

function exportarBackupJSON(){
  // ✅ Backup simples: baixa um arquivo .json com seus dados do app
  const backup = {
    versao: "1.4",
    geradoEm: new Date().toISOString(),
    pesos,
    meta,
    historicoCorpo,
    corpoPerfil: JSON.parse(localStorage.getItem("corpoPerfil") || "null"),
    habitos,
    habitosLog,
    dietConfig: JSON.parse(localStorage.getItem("dietConfig") || "null"),
    foodsCustom: JSON.parse(localStorage.getItem("foodsCustom") || "[]"),
    foodsSelected: JSON.parse(localStorage.getItem("foodsSelected") || "[]")
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `backup_meu_app_${getDateKey(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

function setupRestaurarBackup(){
  const btn = byId("btnRestaurar");
  const input = byId("inputRestore");
  if (!btn || !input) return;

  btn.addEventListener("click", () => input.click());

  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;

    const ok = confirm("Restaurar este backup vai SUBSTITUIR TODOS os dados do app. Continuar?");
    if (!ok) {
      input.value = "";
      return;
    }

    try{
      const text = await file.text();
      const data = JSON.parse(text);
      restaurarBackupSubstituirTudo(data);
      alert("Backup restaurado! A página vai recarregar.");
      location.reload();
    }catch(err){
      console.error(err);
      alert("Não consegui restaurar. Esse arquivo parece inválido.");
    }finally{
      input.value = "";
    }
  });
}

function restaurarBackupSubstituirTudo(data){
  if (!data || typeof data !== "object") throw new Error("backup inválido");

  const pesosNovo = Array.isArray(data.pesos) ? data.pesos : [];
  const metaNovo  = (data.meta === null || data.meta === undefined) ? null : Number(data.meta);

  const historicoCorpoNovo = Array.isArray(data.historicoCorpo) ? data.historicoCorpo : [];
  const corpoPerfilNovo = (data.corpoPerfil && typeof data.corpoPerfil === "object") ? data.corpoPerfil : null;

  const habitosNovo = Array.isArray(data.habitos) ? data.habitos : [];
  const habitosLogNovo = (data.habitosLog && typeof data.habitosLog === "object") ? data.habitosLog : {};

  const dietConfigNovo = (data.dietConfig && typeof data.dietConfig === "object") ? data.dietConfig : null;
  const foodsCustomNovo = Array.isArray(data.foodsCustom) ? data.foodsCustom : null;
  const foodsSelectedNovo = Array.isArray(data.foodsSelected) ? data.foodsSelected : null;

  ["pesos","meta","historicoCorpo","corpoPerfil","habitos","habitosLog","dietConfig","foodsCustom","foodsSelected"].forEach(k => localStorage.removeItem(k));

  localStorage.setItem("pesos", JSON.stringify(pesosNovo));
  if (metaNovo !== null && !Number.isNaN(metaNovo)) localStorage.setItem("meta", String(metaNovo));

  localStorage.setItem("historicoCorpo", JSON.stringify(historicoCorpoNovo));
  if (corpoPerfilNovo) localStorage.setItem("corpoPerfil", JSON.stringify(corpoPerfilNovo));

  localStorage.setItem("habitos", JSON.stringify(habitosNovo));
  localStorage.setItem("habitosLog", JSON.stringify(habitosLogNovo));

  if (dietConfigNovo) localStorage.setItem("dietConfig", JSON.stringify(dietConfigNovo));
  if (foodsCustomNovo) localStorage.setItem("foodsCustom", JSON.stringify(foodsCustomNovo));
  if (foodsSelectedNovo) localStorage.setItem("foodsSelected", JSON.stringify(foodsSelectedNovo));
}

function atualizarTelaPeso(){
  // Histórico
  listaPesosEl.innerHTML = "";

  pesos.forEach((peso, index) => {
    const li = document.createElement("li");
    li.textContent = `${peso.valor} kg - ${peso.data}`;

    // (Melhoria simples) botão excluir item do histórico
    const btn = document.createElement("button");
    btn.className = "btn-excluir";
    btn.type = "button";
    btn.textContent = "X";
    btn.title = "Excluir registro";

    btn.addEventListener("click", () => {
      if (!confirm("Excluir esse registro?")) return;
      pesos.splice(index, 1);
      localStorage.setItem("pesos", JSON.stringify(pesos));
      atualizarTelaPeso();
    });

    li.appendChild(btn);
    listaPesosEl.appendChild(li);
  });

  // Peso atual
  if (pesos.length > 0) {
    const ultimo = pesos[pesos.length - 1];
    pesoAtualEl.textContent = ultimo.valor + " kg";
  } else {
    pesoAtualEl.textContent = "-- kg";
  }

  // Estatísticas + gráfico
  calcularEstatisticasPeso();
  atualizarGraficoPeso();
}

// -------------------------------
// Estatísticas do peso (diferença semanal / meta)
// -------------------------------
function calcularEstatisticasPeso(){
  // Diferença pra meta
  if (meta !== null && pesos.length > 0) {
    const ultimo = pesos[pesos.length - 1].valor;
    const dif = ultimo - meta;

    // Melhor texto: positivo significa "acima da meta"
    if (dif > 0) difMetaEl.textContent = `Você está ${dif.toFixed(1)} kg acima da meta`;
    else difMetaEl.textContent = "Meta atingida! 🎯";
  } else {
    difMetaEl.textContent = "--";
  }

  // Diferença do último registro
  if (pesos.length > 1) {
    const ultimo = pesos[pesos.length - 1].valor;
    const penultimo = pesos[pesos.length - 2].valor;
    const dif = ultimo - penultimo;

    if (dif > 0) difSemanaEl.textContent = `Você ganhou ${dif.toFixed(1)} kg desde o último registro`;
    else if (dif < 0) difSemanaEl.textContent = `Você perdeu ${Math.abs(dif).toFixed(1)} kg desde o último registro 💪`;
    else difSemanaEl.textContent = "Seu peso se manteve igual";
  } else {
    difSemanaEl.textContent = "--";
  }
}

// -------------------------------
// Gráfico (Chart.js)
// -------------------------------
function atualizarGraficoPeso(){
  if (!canvasGrafico) return;

  // Se já existir gráfico, destruir antes de criar outro
  if (grafico) grafico.destroy();

  const labels = pesos.map(p => p.data.split(",")[0]); // fica só a data
  const dados  = pesos.map(p => p.valor);

  // Se não tiver dados, não cria gráfico
  if (dados.length === 0) return;

  grafico = new Chart(canvasGrafico, {
    type: "line",
    data: {
      labels,
      datasets: [{
        data: dados,
        borderWidth: 3,
        borderColor: "#107bb9",
        backgroundColor: "rgba(16, 47, 185, 0.1)",
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: "#1089b9",
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          ticks: { maxTicksLimit: 6, autoSkip: true }
        },
        y: {
          beginAtZero: false,
          grid: { color: "rgba(0,0,0,0.05)" }
        }
      }
    }
  });
}

// =======================================================
// CORPO (IMC/TMB/BF etc.)
// =======================================================
function setupCorpo(){
  // ✅ 1) Carregar "perfil corporal" salvo (altura/idade/sexo/atividade etc.)
  carregarPerfilCorpo();

  // ✅ 2) Ativar cálculo automático + salvar perfil a cada mudança
  qsa("#corpo input, #corpo select").forEach(el => {
    el.addEventListener("input", () => {
      salvarPerfilCorpo();
      atualizarDadosCorpo();
    });
  });

  // Botão salvar avaliação (vai pro histórico)
  byId("salvarCorpo")?.addEventListener("click", salvarAvaliacaoCorpo);

  // Atualiza a tela uma primeira vez (caso já tenha dados salvos)
  atualizarDadosCorpo();
}

function carregarPerfilCorpo(){
  const perfil = JSON.parse(localStorage.getItem("corpoPerfil") || "null");
  if (!perfil) return;

  if (byId("altura")) byId("altura").value = perfil.altura ?? "";
  if (byId("idade")) byId("idade").value = perfil.idade ?? "";
  if (byId("sexo")) byId("sexo").value = perfil.sexo ?? "";
  if (byId("atividade")) byId("atividade").value = perfil.atividade ?? "";
  if (byId("pescoco")) byId("pescoco").value = perfil.pescoco ?? "";
  if (byId("cintura")) byId("cintura").value = perfil.cintura ?? "";
}

function salvarPerfilCorpo(){
  const perfil = {
    altura: byId("altura")?.value ? Number(byId("altura").value) : null,
    idade: byId("idade")?.value ? Number(byId("idade").value) : null,
    sexo: byId("sexo")?.value || null,
    atividade: byId("atividade")?.value ? Number(byId("atividade").value) : null,
    pescoco: byId("pescoco")?.value ? Number(byId("pescoco").value) : null,
    cintura: byId("cintura")?.value ? Number(byId("cintura").value) : null
  };
  localStorage.setItem("corpoPerfil", JSON.stringify(perfil));
}

function atualizarDadosCorpo(){
  dadosCorpo.altura = parseFloat(byId("altura")?.value);
  dadosCorpo.idade = parseInt(byId("idade")?.value);
  dadosCorpo.sexo = byId("sexo")?.value;
  dadosCorpo.atividade = parseFloat(byId("atividade")?.value);
  dadosCorpo.pescoco = parseFloat(byId("pescoco")?.value);
  dadosCorpo.cintura = parseFloat(byId("cintura")?.value);

  atualizarTelaCorpo();
}

function obterResultadosCorpo(){
  if (pesos.length === 0) return null;

  const peso = pesos[pesos.length - 1].valor;
  const { altura, idade, sexo, atividade, pescoco, cintura } = dadosCorpo;

  if (!peso || !altura || !idade || !sexo) return null;

  const resultados = {};

  // IMC
  const alturaM = altura / 100;
  resultados.imc = peso / (alturaM * alturaM);

  // TMB (Mifflin-St Jeor)
  let tmb;
  if (sexo === "masculino") tmb = (10 * peso) + (6.25 * altura) - (5 * idade) + 5;
  else tmb = (10 * peso) + (6.25 * altura) - (5 * idade) - 161;
  resultados.tmb = tmb;

  // Gasto calórico diário
  if (atividade) resultados.gcd = tmb * atividade;

  // Percentual de gordura (fórmula Navy) — aqui só está completo para masculino
  if (sexo === "masculino" && pescoco && cintura) {
    resultados.bf =
      86.010 * Math.log10(cintura - pescoco)
      - 70.041 * Math.log10(altura)
      + 36.76;
  }

  // Frequência cardíaca
  const fcMax = 220 - idade;
  resultados.fcMax = fcMax;
  resultados.zonaGordura = { min: fcMax * 0.5, max: fcMax * 0.7 };
  resultados.zonaCardio  = { min: fcMax * 0.7, max: fcMax * 0.85 };

  // Água (regra simples: 35ml por kg)
  resultados.aguaLitros = (peso * 35) / 1000;

  return resultados;
}

function atualizarTelaCorpo(){
  const resultados = obterResultadosCorpo();
  if (!resultados) return;

  byId("resultadoIMC").textContent = `${resultados.imc.toFixed(2)}`;
  byId("resultadoTMB").textContent = `${resultados.tmb.toFixed(0)} kcal`;

  if (resultados.gcd) byId("resultadoGCD").textContent = `${resultados.gcd.toFixed(0)} kcal`;
  else byId("resultadoGCD").textContent = `--`;

  if (resultados.bf) byId("resultadoBF").textContent = `${resultados.bf.toFixed(2)}%`;
  else byId("resultadoBF").textContent = `--`;

  byId("resultadoFC").textContent = `${resultados.fcMax.toFixed(0)} bpm`;
  byId("resultadoZonaGordura").textContent = `${resultados.zonaGordura.min.toFixed(0)} - ${resultados.zonaGordura.max.toFixed(0)} bpm`;
  byId("resultadoZonaCardio").textContent = `${resultados.zonaCardio.min.toFixed(0)} - ${resultados.zonaCardio.max.toFixed(0)} bpm`;
  byId("resultadoAgua").textContent = `${resultados.aguaLitros.toFixed(2)} L`;
}

function salvarAvaliacaoCorpo(){
  const resultados = obterResultadosCorpo();

  if (!resultados) {
    alert("Preencha todos os dados corretamente (e tenha ao menos 1 peso cadastrado).");
    return;
  }

  const pesoAtual = pesos[pesos.length - 1].valor;
  const hoje = new Date().toLocaleDateString("pt-BR");

  const avaliacao = {
    data: hoje,
    peso: pesoAtual,
    imc: resultados.imc,
    bf: resultados.bf,
    cintura: dadosCorpo.cintura,
    pescoco: dadosCorpo.pescoco
  };

  historicoCorpo.push(avaliacao);
  localStorage.setItem("historicoCorpo", JSON.stringify(historicoCorpo));
  atualizarHistoricoCorpo();
}

function atualizarHistoricoCorpo(){
  const lista = byId("listaHistoricoCorpo");
  if (!lista) return;

  lista.innerHTML = "";

  historicoCorpo.forEach((item, index) => {
    const li = document.createElement("li");

    const texto = document.createElement("span");
    texto.textContent =
      `${item.data} | Peso: ${item.peso}kg | IMC: ${item.imc.toFixed(2)} | BF: ${item.bf ? item.bf.toFixed(2) + "%" : "--"}`;

    const btnExcluir = document.createElement("button");
    btnExcluir.classList.add("btn-excluir");
    btnExcluir.type = "button";
    btnExcluir.textContent = "X";

    btnExcluir.addEventListener("click", () => {
      if (!confirm("Excluir essa avaliação?")) return;
      historicoCorpo.splice(index, 1);
      // 🔥 Correção importante: salvar no localStorage ao excluir
      localStorage.setItem("historicoCorpo", JSON.stringify(historicoCorpo));
      atualizarHistoricoCorpo();
    });

    li.appendChild(texto);
    li.appendChild(btnExcluir);
    lista.appendChild(li);
  });
}

// =======================================================
// HÁBITOS (CRUD + LOG diário + calendário)
// =======================================================
function setupHabitos(){
  // Cache dos elementos (DOM)
  const habitosListaEl = byId("habitosLista");
  const habitosResumoEl = byId("habitosResumo");
  const habitosBarEl = byId("habitosBar");
  const btnNovoHabito = byId("btnNovoHabito");

  // Se a seção não existir, não roda
  if (!habitosListaEl || !habitosResumoEl || !habitosBarEl) return;

  // Modal "Novo Hábito"
  const HABITO_ICONES = ["💧","🏃","🍎","🌙","💪","❤️","☕","📚","🧘","🧠","🎯","🧼","🧊","🥗"];
  const habitoModal = byId("habitoModal");
  const habitoModalClose = byId("habitoModalClose");
  const habitoNomeInput = byId("habitoNomeInput");
  const habitoIconGrid = byId("habitoIconGrid");
  const habitoAdicionarBtn = byId("habitoAdicionarBtn");

  let iconeSelecionado = HABITO_ICONES[0];

  function abrirHabitoModal(){
    habitoModal.style.display = "flex";
    habitoNomeInput.value = "";
    iconeSelecionado = HABITO_ICONES[0];
    renderIconesModal();
    habitoNomeInput.focus();
  }

  function fecharHabitoModal(){
    habitoModal.style.display = "none";
  }

  function renderIconesModal(){
    habitoIconGrid.innerHTML = "";
    HABITO_ICONES.forEach((ic) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "icon-btn";
      btn.textContent = ic;
      if (ic === iconeSelecionado) btn.classList.add("selected");

      btn.addEventListener("click", () => {
        iconeSelecionado = ic;
        renderIconesModal();
      });

      habitoIconGrid.appendChild(btn);
    });
  }

  btnNovoHabito?.addEventListener("click", abrirHabitoModal);
  habitoModalClose?.addEventListener("click", fecharHabitoModal);
  habitoModal?.addEventListener("click", (e) => {
    if (e.target === habitoModal) fecharHabitoModal();
  });

  habitoAdicionarBtn?.addEventListener("click", () => {
    const nome = habitoNomeInput.value.trim();
    if (!nome) {
      alert("Digite o nome do hábito.");
      return;
    }

    habitos.push({ id: cryptoRandomId(), nome, icone: iconeSelecionado });
    salvarHabitos();
    renderHabitos();
    renderCalendarioHabitos();
    fecharHabitoModal();
  });

  // Resumo e streak
  function atualizarResumoHabitos(){
    const total = habitos.length;
    const feitos = habitos.filter(h => !!habitosLog[hojeKey]?.[h.id]).length;
    const pct = total === 0 ? 0 : Math.round((feitos / total) * 100);

    habitosResumoEl.textContent = `${feitos}/${total} (${pct}%)`;
    habitosBarEl.style.width = pct + "%";
  }

  function getLastNDaysKeys(n){
    const arr = [];
    const base = new Date();
    for (let i = 0; i < n; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      arr.push(getDateKey(d));
    }
    return arr;
  }

  function calcularStreak100(){
    if (habitos.length === 0) return 0;

    let streak = 0;
    const dias = getLastNDaysKeys(365);

    for (let i = 0; i < dias.length; i++) {
      const key = dias[i];
      const logDia = habitosLog[key] || {};

      const feitos = habitos.reduce((acc, h) => acc + (logDia[h.id] ? 1 : 0), 0);
      const pct = habitos.length === 0 ? 0 : Math.round((feitos / habitos.length) * 100);

      if (pct === 100) streak++;
      else break;
    }
    return streak;
  }

  function atualizarStreakUI(){
    const streakEl = byId("streakTexto");
    const badgeEl = byId("streakBadge");
    if (!streakEl || !badgeEl) return;

    const streak = calcularStreak100();
    streakEl.textContent = `🔥 Streak: ${streak} dia${streak === 1 ? "" : "s"} (100%)`;

    if (streak >= 30) badgeEl.textContent = "🏆 Lenda! 30+ dias 100%";
    else if (streak >= 10) badgeEl.textContent = "🚀 Foguete! 10+ dias 100%";
    else if (streak >= 3) badgeEl.textContent = "🔥 Aquecido! 3+ dias 100%";
    else badgeEl.textContent = "—";
  }

  // Render principal
  function renderHabitos(){
    habitosListaEl.innerHTML = "";

    if (habitos.length === 0) {
      habitosListaEl.innerHTML = "<p>Nenhum hábito criado ainda. Clique em + Novo.</p>";
      atualizarResumoHabitos();
      atualizarStreakUI();
      return;
    }

    habitos.forEach((h) => {
      const feito = !!habitosLog[hojeKey]?.[h.id];

      const item = document.createElement("div");
      item.className = "habito-item" + (feito ? " is-done" : "");

      // esquerda: ícone + texto
      const main = document.createElement("div");
      main.className = "habito-main";

      const icon = document.createElement("div");
      icon.className = "icon-pill";
      icon.textContent = h.icone;

      const nome = document.createElement("div");
      nome.className = "habito-text";
      nome.textContent = h.nome;

      main.appendChild(icon);
      main.appendChild(nome);

      // direita: checkbox + botões
      const right = document.createElement("div");
      right.className = "habito-right";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "habito-check";
      checkbox.checked = feito;

      checkbox.addEventListener("change", () => {
        habitosLog[hojeKey][h.id] = checkbox.checked;
        item.classList.toggle("is-done", checkbox.checked);

        salvarLog();
        atualizarResumoHabitos();
        renderCalendarioHabitos();
        atualizarStreakUI();
      });

      const actions = document.createElement("div");
      actions.className = "habito-actions";

      const btnEdit = document.createElement("button");
      btnEdit.className = "btn-icon";
      btnEdit.type = "button";
      btnEdit.textContent = "🖉";
      btnEdit.title = "Editar";

      btnEdit.addEventListener("click", () => {
        const novoNome = prompt("Editar nome do hábito:", h.nome);
        if (!novoNome) return;
        const novoIcone = prompt("Editar ícone (emoji):", h.icone) || h.icone;

        h.nome = novoNome;
        h.icone = novoIcone;

        salvarHabitos();
        renderHabitos();
        renderCalendarioHabitos();
        atualizarStreakUI();
      });

      const btnDel = document.createElement("button");
      btnDel.className = "btn-icon";
      btnDel.type = "button";
      btnDel.textContent = "X";
      btnDel.title = "Excluir";

      btnDel.addEventListener("click", () => {
        if (!confirm(`Excluir o hábito "${h.nome}"?`)) return;

        habitos = habitos.filter(x => x.id !== h.id);

        // remove do log do dia atual e do histórico também
        Object.keys(habitosLog).forEach(k => {
          if (habitosLog[k] && habitosLog[k][h.id] !== undefined) {
            delete habitosLog[k][h.id];
          }
        });

        salvarHabitos();
        salvarLog();
        renderHabitos();
        renderCalendarioHabitos();
        atualizarResumoHabitos();
        atualizarStreakUI();
      });

      actions.appendChild(btnEdit);
      actions.appendChild(btnDel);

      right.appendChild(actions);
      right.appendChild(checkbox);

      item.appendChild(main);
      item.appendChild(right);

      habitosListaEl.appendChild(item);
    });

    atualizarResumoHabitos();
    atualizarStreakUI();
  }

  // Calendário mensal
  const calGrid = byId("calGrid");
  const calTitle = byId("calTitle");
  const calPrev = byId("calPrev");
  const calNext = byId("calNext");

  let calView = new Date();
  calView.setDate(1);

  calPrev?.addEventListener("click", () => {
    calView.setMonth(calView.getMonth() - 1);
    renderCalendarioHabitos();
  });

  calNext?.addEventListener("click", () => {
    calView.setMonth(calView.getMonth() + 1);
    renderCalendarioHabitos();
  });

  function renderCalendarioHabitos(){
    if (!calGrid || !calTitle) return;

    calGrid.innerHTML = "";

    const year = calView.getFullYear();
    const month = calView.getMonth();

    const meses = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
    calTitle.textContent = `${meses[month]} de ${year}`;

    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

    for (let cell = 0; cell < totalCells; cell++) {
      const dayBox = document.createElement("div");
      dayBox.className = "day";

      const dayNumber = cell - startWeekday + 1;

      let dateObj;
      let muted = false;

      if (dayNumber < 1) {
        muted = true;
        const d = daysInPrevMonth + dayNumber;
        dateObj = new Date(year, month - 1, d);
      } else if (dayNumber > daysInMonth) {
        muted = true;
        const d = dayNumber - daysInMonth;
        dateObj = new Date(year, month + 1, d);
      } else {
        dateObj = new Date(year, month, dayNumber);
      }

      if (muted) dayBox.classList.add("muted");

      const key = getDateKey(dateObj);

      const total = habitos.length;
      const logDia = habitosLog[key] || {};
      const feitos = habitos.reduce((acc, h) => acc + (logDia[h.id] ? 1 : 0), 0);

      let pct = total === 0 ? 0 : Math.round((feitos / total) * 100);
      pct = Math.max(0, Math.min(100, pct));

      if (pct === 0) dayBox.classList.add("p0");
      else if (pct < 40) dayBox.classList.add("p1");
      else if (pct < 80) dayBox.classList.add("p40");
      else dayBox.classList.add("p80");

      const num = document.createElement("div");
      num.className = "num";
      num.textContent = dateObj.getDate();

      const percent = document.createElement("div");
      percent.className = "pct";
      percent.textContent = `${pct}%`;

      dayBox.appendChild(num);
      dayBox.appendChild(percent);

      calGrid.appendChild(dayBox);
    }
  }

  function salvarHabitos(){ localStorage.setItem("habitos", JSON.stringify(habitos)); }
  function salvarLog(){ localStorage.setItem("habitosLog", JSON.stringify(habitosLog)); }

  // Render inicial
  renderHabitos();
  renderCalendarioHabitos();
}

// =======================================================
// ALIMENTAÇÃO / DIETA (MVP v1)
// =======================================================
var dietConfig = JSON.parse(localStorage.getItem("dietConfig") || "null") || { deltaKcal: 0, macroPct: { p:30, c:40, f:30 } };
var foodsCustom = JSON.parse(localStorage.getItem("foodsCustom") || "[]");
var foodsSelected = JSON.parse(localStorage.getItem("foodsSelected") || "[]"); // array de ids

function mkFood({ name, group, type, gramsPerUnit, kcal, p, c, f, min, max, unitIsCount }){
  return {
    id: cryptoRandomId(),
    name,
    group,          // "proteina" | "carbo" | "gordura"
    type,           // "100g" | "unit"
    gramsPerUnit: gramsPerUnit || null,
    kcal: Number(kcal) || 0,
    p: Number(p) || 0,
    c: Number(c) || 0,
    f: Number(f) || 0,
    min: (min === null || min === undefined) ? null : Number(min),
    max: (max === null || max === undefined) ? null : Number(max),
    unitIsCount: !!unitIsCount,
    isCustom: false
  };
}

const foodsBase = [
  // Proteínas
  { ...mkFood({ name:"Frango (cozido)", group:"proteina", type:"100g", kcal:165, p:31, c:0, f:3.6, min:100, max:800 }), id:"base_frango" },
  { ...mkFood({ name:"Ovo", group:"proteina", type:"unit", gramsPerUnit:50, kcal:70, p:6, c:0.6, f:5, min:1, max:6, unitIsCount:true }), id:"base_ovo" },
  { ...mkFood({ name:"Whey", group:"proteina", type:"unit", gramsPerUnit:30, kcal:120, p:24, c:3, f:2, min:1, max:3, unitIsCount:true }), id:"base_whey" },
  { ...mkFood({ name:"Carne bovina (patinho grelhado)", group:"proteina", type:"100g", kcal:217, p:26, c:0, f:12, min:50, max:1000 }), id:"base_patinho" },
  { ...mkFood({ name:"Clara de ovo", group:"proteina", type:"100g", kcal:52, p:11, c:0.7, f:0.2, min:50, max:1000 }), id:"base_clara" },
  { ...mkFood({ name:"Atum (em água)", group:"proteina", type:"100g", kcal:132, p:29, c:0, f:1, min:50, max:1000 }), id:"base_atum" },
  { ...mkFood({ name:"Salmão grelhado", group:"proteina", type:"100g", kcal:208, p:20, c:0, f:13, min:50, max:1000 }), id:"base_salmao" },
  { ...mkFood({ name:"Tilápia grelhada", group:"proteina", type:"100g", kcal:128, p:26, c:0, f:2.7, min:50, max:1000 }), id:"base_tilapia" },
  { ...mkFood({ name:"Iogurte natural integral", group:"proteina", type:"100g", kcal:61, p:3.5, c:4.7, f:3.3, min:50 }), max:1000, id:"base_iogurte" },
  { ...mkFood({ name:"Queijo cottage", group:"proteina", type:"100g", kcal:98, p:11, c:3.4, f:4.3, min:50, max:1000 }), id:"base_cottage" },
  { ...mkFood({ name:"Queijo muçarela", group:"proteina", type:"100g", kcal:280, p:22, c:2, f:22, min:100, max:1000 }), id:"base_mucarela" },

  // Carbos
  { ...mkFood({ name:"Arroz (cozido)", group:"carbo", type:"100g", kcal:130, p:2.4, c:28, f:0.3, min:100, max:500 }), id:"base_arroz" },
  { ...mkFood({ name:"Batata (cozida)", group:"carbo", type:"100g", kcal:87, p:1.9, c:20, f:0.1, min:100, max:600 }), id:"base_batata" },
  { ...mkFood({ name:"Aveia", group:"carbo", type:"100g", kcal:389, p:16.9, c:66.3, f:6.9, min:20, max:120 }), id:"base_aveia" },
  { ...mkFood({ name:"Batata doce cozida", group:"carbo", type:"100g", kcal:86, p:1.6, c:20, f:0.1, min:50, max:1000 }), id:"base_batata_doce" },
  { ...mkFood({ name:"Macarrão cozido", group:"carbo", type:"100g", kcal:131, p:5, c:25, f:1.1, min:50, max:1000 }), id:"base_macarrao" },
  { ...mkFood({ name:"Pão francês", group:"carbo", type:"100g", kcal:265, p:9, c:49, f:3.2, min:50, max:1000 }), id:"base_pao_frances" },
  { ...mkFood({ name:"Banana", group:"carbo", type:"100g", kcal:89, p:1.1, c:23, f:0.3, min:50, max:1000 }), id:"base_banana" },
  { ...mkFood({ name:"Mandioca cozida", group:"carbo", type:"100g", kcal:125, p:1, c:30, f:0.3, min:50, max:1000 }), id:"base_mandioca" },
  { ...mkFood({ name:"Feijão cozido", group:"carbo", type:"100g", kcal:76, p:4.8, c:14, f:0.5, min:50, max:1000 }), id:"base_feijao" },

  // Gorduras
  { ...mkFood({ name:"Azeite", group:"gordura", type:"unit", gramsPerUnit:10, kcal:90, p:0, c:0, f:10, min:1, max:6, unitIsCount:true }), id:"base_azeite" },
  { ...mkFood({ name:"Pasta de amendoim", group:"gordura", type:"100g", kcal:588, p:25, c:20, f:50, min:10, max:80 }), id:"base_pasta" },
  { ...mkFood({ name:"Castanhas", group:"gordura", type:"100g", kcal:607, p:20, c:21, f:54, min:10, max:60 }), id:"base_castanhas" },
  { ...mkFood({ name:"Abacate", group:"gordura", type:"100g", kcal:160, p:2, c:9, f:15, min:100, max:1000 }), id:"base_abacate" },
  
];

function getAllFoods(){
  return [...foodsBase, ...foodsCustom.map(f => ({ ...f, isCustom: true }))];
}
function groupLabel(g){
  if (g === "proteina") return "Proteína";
  if (g === "carbo") return "Carbo";
  if (g === "gordura") return "Gordura";
  return g;
}
function foodBasisText(food){ return (food.type === "100g") ? "100g" : `1 un (${food.gramsPerUnit}g)`; }
function foodMetaText(food){ return `${foodBasisText(food)} • ${food.kcal}kcal • P${food.p} C${food.c} G${food.f}`; }

function setupDieta(){
  const gcdEl = byId("dietGcd");
  const deltaEl = byId("dietDelta");
  const targetEl = byId("dietTarget");
  const slider = byId("dietSlider");
  const btnSave = byId("dietSaveConfig");
  const btnReset = byId("dietResetConfig");

  const proteinEl = byId("dietProtein");
  const carbEl = byId("dietCarb");
  const fatEl = byId("dietFat");
  const noteEl = byId("dietNote");

  // % Macros editável
  const pctP = byId("dietPctP");
  const pctC = byId("dietPctC");
  const pctF = byId("dietPctF");
  const btnSaveMacros = byId("dietSaveMacros");
  const btnResetMacros = byId("dietResetMacros");

  const foodListEl = byId("dietFoodList");
  const groupFilterEl = byId("dietGroupFilter");
  const searchEl = byId("dietFoodSearch");

  const btnAddFood = byId("dietAddFoodBtn");
  const btnClearSel = byId("dietClearSelection");
  const btnSaveSel = byId("dietSaveSelection");
  const btnGenerate = byId("dietGenerateBtn");
  const planEl = byId("dietPlan");
  // =========================
  // Dieta salva (por dia)
  // =========================
  const DIET_PLANS_KEY = "dietPlans";
  let dietPlans = JSON.parse(localStorage.getItem(DIET_PLANS_KEY) || "{}");

  // Plano atual na tela (itens editáveis)
  let currentPlanItems = [];

  const btnSavePlan  = byId("dietSaveDietBtn");
  const btnLoadPlan  = byId("dietLoadPlanBtn");   // não existe no HTML, fica null sem erro
  const btnClearPlan = byId("dietClearDietBtn");

  const modal = byId("dietFoodModal");
  const modalClose = byId("dietFoodModalClose");
  const modalTitle = byId("dietFoodModalTitle");
  const fName = byId("dietFoodName");
  const fGroup = byId("dietFoodGroup");
  const fType = byId("dietFoodType");
  const fUnitGrams = byId("dietFoodUnitGrams");
  const fKcal = byId("dietFoodKcal");
  const fP = byId("dietFoodP");
  const fC = byId("dietFoodC");
  const fF = byId("dietFoodF");
  const fMin = byId("dietFoodMin");
  const fMax = byId("dietFoodMax");
  const fSave = byId("dietFoodSaveBtn");

  if (!gcdEl || !slider || !foodListEl || !planEl) return;

  slider.value = String(dietConfig.deltaKcal || 0);

  // Normaliza config antiga
  if (!dietConfig.macroPct) dietConfig.macroPct = { p:30, c:40, f:30 };

  function getGcd(){
    try{
      const r = obterResultadosCorpo();
      if (r && r.gcd) return Math.round(r.gcd);
    }catch(e){}
    return null;
  }

  function computeTarget(){
    const gcd = getGcd();
    const delta = Number(slider.value || 0);
    const target = (gcd !== null) ? (gcd + delta) : null;
    return { gcd, delta, target };
  }

  function updateUI(){
    const { gcd, delta, target } = computeTarget();
    gcdEl.textContent = (gcd !== null) ? `${gcd} kcal` : "--";
    deltaEl.textContent = `${delta} kcal`;
    targetEl.textContent = (target !== null) ? `${target} kcal` : "--";

    if (target !== null){
      const mp = dietConfig.macroPct || { p:30, c:40, f:30 };
      const p = Math.round((target * (mp.p/100)) / 4);
      const c = Math.round((target * (mp.c/100)) / 4);
      const f = Math.round((target * (mp.f/100)) / 9);

      proteinEl.textContent = `${p} g`;
      carbEl.textContent = `${c} g`;
      fatEl.textContent = `${f} g`;

      if (delta < 0) noteEl.textContent = "Déficit (cut)";
      else if (delta > 0) noteEl.textContent = "Superávit (bulk)";
      else noteEl.textContent = "Manutenção";
    } else {
      proteinEl.textContent = "-- g";
      carbEl.textContent = "-- g";
      fatEl.textContent = "-- g";
      noteEl.textContent = "Preencha o GCD na aba Corpo";
    }
  }

  slider.addEventListener("input", updateUI);

  // Inicializa inputs de % macros
  if (pctP && pctC && pctF){
    pctP.value = String(dietConfig.macroPct?.p ?? 30);
    pctC.value = String(dietConfig.macroPct?.c ?? 40);
    pctF.value = String(dietConfig.macroPct?.f ?? 30);

    function syncPct(changed){
      const p = clampInt(pctP.value, 0, 100);
      const c = clampInt(pctC.value, 0, 100);
      if (changed === "p" || changed === "c"){
        const newF = Math.max(0, 100 - p - c);
        pctF.value = String(newF);
      }
    }

    pctP.addEventListener("input", () => { syncPct("p"); updateUI(); });
    pctC.addEventListener("input", () => { syncPct("c"); updateUI(); });
    pctF.addEventListener("input", () => { updateUI(); });
  }

  btnSaveMacros?.addEventListener("click", () => {
    const p = clampInt(pctP?.value ?? 30, 0, 100);
    const c = clampInt(pctC?.value ?? 40, 0, 100);
    const f = clampInt(pctF?.value ?? 30, 0, 100);

    if (p + c + f !== 100){
      alert("As porcentagens precisam somar 100%.");
      return;
    }

    dietConfig.macroPct = { p, c, f };
    localStorage.setItem("dietConfig", JSON.stringify(dietConfig));
    updateUI();
    alert("Macros salvos!");
  });

  btnResetMacros?.addEventListener("click", () => {
    if (pctP) pctP.value = "30";
    if (pctC) pctC.value = "40";
    if (pctF) pctF.value = "30";
    dietConfig.macroPct = { p:30, c:40, f:30 };
    localStorage.setItem("dietConfig", JSON.stringify(dietConfig));
    updateUI();
  });


  btnSave?.addEventListener("click", () => {
    dietConfig.deltaKcal = Number(slider.value || 0);
    localStorage.setItem("dietConfig", JSON.stringify(dietConfig));
    alert("Ajuste salvo!");
  });

  btnReset?.addEventListener("click", () => {
    slider.value = "0";
    dietConfig.deltaKcal = 0;
    localStorage.setItem("dietConfig", JSON.stringify(dietConfig));
    updateUI();
  });

  function renderFoods(){
    const filter = groupFilterEl?.value || "todos";
    const foods = getAllFoods().filter(f => (filter === "todos") ? true : f.group === filter);

    const q = (searchEl?.value || "").trim().toLowerCase();
    const foodsFiltered = (q ? foods.filter(f => f.name.toLowerCase().includes(q)) : foods);

    foodListEl.innerHTML = "";

    if (foodsFiltered.length === 0){
      foodListEl.innerHTML = "<p class='muted'>Nenhum alimento nesse grupo.</p>";
      return;
    }

    foodsFiltered.forEach(food => {
      // --- CHIP compacto ---
      const row = document.createElement("div");
      row.className = "food-row" + (foodsSelected.includes(food.id) ? " selected" : "");
      row.title = foodMetaText(food); // tooltip com dados nutricionais

      // Bolinha indicadora de seleção
      const dot = document.createElement("span");
      dot.className = "food-chip-dot";
      row.appendChild(dot);

      // Nome
      const nameEl = document.createElement("span");
      nameEl.className = "food-chip-name";
      nameEl.textContent = food.name;
      row.appendChild(nameEl);

      // Kcal discreta
      const kcalEl = document.createElement("span");
      kcalEl.className = "food-chip-kcal";
      kcalEl.textContent = `${food.kcal} kcal`;
      row.appendChild(kcalEl);

      // Checkbox escondido (mantém lógica original intacta)
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = foodsSelected.includes(food.id);
      chk.addEventListener("change", () => {
        if (chk.checked){
          if (!foodsSelected.includes(food.id)) foodsSelected.push(food.id);
        } else {
          foodsSelected = foodsSelected.filter(id => id !== food.id);
        }
        row.classList.toggle("selected", chk.checked);
      });
      row.appendChild(chk);

      // Clique no chip seleciona/deseleciona
      row.addEventListener("click", (ev) => {
        if (ev.target.closest(".food-actions")) return;
        if (ev.target === chk) return;
        chk.checked = !chk.checked;
        chk.dispatchEvent(new Event("change"));
      });

      // Botões edit/del apenas para alimentos custom (discretos)
      if (food.isCustom){
        const actions = document.createElement("div");
        actions.className = "food-actions";

        const btnEdit = document.createElement("button");
        btnEdit.className = "btn-icon";
        btnEdit.type = "button";
        btnEdit.textContent = "✎";
        btnEdit.title = "Editar";
        btnEdit.addEventListener("click", () => abrirModalFood(food));

        const btnDel = document.createElement("button");
        btnDel.className = "btn-icon";
        btnDel.type = "button";
        btnDel.textContent = "✕";
        btnDel.title = "Excluir";
        btnDel.addEventListener("click", () => {
          if (!confirm(`Excluir "${food.name}"?`)) return;
          foodsCustom = foodsCustom.filter(f => f.id !== food.id);
          foodsSelected = foodsSelected.filter(id => id !== food.id);
          localStorage.setItem("foodsCustom", JSON.stringify(foodsCustom));
          renderFoods();
          try{ if (dietPlans && dietPlans[todayKey()]) loadSavedPlanUI(); }catch(e){}
        });

        actions.appendChild(btnEdit);
        actions.appendChild(btnDel);
        row.appendChild(actions);
      }

      foodListEl.appendChild(row);
    });
  }

  groupFilterEl?.addEventListener("change", renderFoods);
  searchEl?.addEventListener("input", renderFoods);

  btnClearSel?.addEventListener("click", () => {
    foodsSelected = [];
    renderFoods();
  // tenta carregar dieta salva de hoje
  try{ if (dietPlans && dietPlans[todayKey()]) loadSavedPlanUI(); }catch(e){}
    planEl.innerHTML = "";
  });

  btnSaveSel?.addEventListener("click", () => {
    localStorage.setItem("foodsSelected", JSON.stringify(foodsSelected));
    alert("Seleção salva!");
  });

  function getTargetsMacros(){
    const { target } = computeTarget();
    if (target === null) return null;

    const mp = dietConfig.macroPct || { p:30, c:40, f:30 };
    return {
      kcal: target,
      p: (target * (mp.p/100)) / 4,
      c: (target * (mp.c/100)) / 4,
      f: (target * (mp.f/100)) / 9,
    };
  }

  function todayKey(){
    return (typeof getDateKey === "function") ? getDateKey(new Date()) : (new Date().toISOString().slice(0,10));
  }

  function savePlanObject(key, obj){
    dietPlans[key] = obj;
    localStorage.setItem(DIET_PLANS_KEY, JSON.stringify(dietPlans));
  }

  function loadPlanObject(key){
    return dietPlans[key] || null;
  }

  function clearPlanObject(key){
    delete dietPlans[key];
    localStorage.setItem(DIET_PLANS_KEY, JSON.stringify(dietPlans));
  }

  // Soma total de kcal/macros de um plano [{food, qty}]
  // (Usado tanto pelo gerador quanto pelo editor/salvar)
  function calcTotals(plan){
    return plan.reduce((acc, it) => {
      const m = estimateMacros(it.food, it.qty);
      acc.kcal += m.kcal; acc.p += m.p; acc.c += m.c; acc.f += m.f;
      return acc;
    }, { kcal:0, p:0, c:0, f:0 });
  }

  function normalizeQtyInput(food, raw){
    const step = (food.type === "100g") ? 50 : 1;
    const v = Number(raw);
    if (!Number.isFinite(v)) return null;
    return roundToStep(v, step);
  }

  function renderPlanFromItems(items, targets){
    // items: [{id, qty}]
    const all = getAllFoods();
    const plan = items.map(it => ({ food: all.find(f => f.id === it.id), qty: it.qty })).filter(x => x.food);

    const total = calcTotals(plan);

    planEl.innerHTML = "";

    // Header + resumo
    const header = document.createElement("div");
    header.className = "mini-card";
    header.innerHTML = `
      <div class="mini-label">Resumo (estimado)</div>
      <div class="mini-value">${Math.round(total.kcal)} kcal • P ${Math.round(total.p)}g • C ${Math.round(total.c)}g • G ${Math.round(total.f)}g</div>
      <div class="food-meta">Alvo: ${Math.round(targets.kcal)} kcal • P ${Math.round(targets.p)}g • C ${Math.round(targets.c)}g • G ${Math.round(targets.f)}g</div>
    `;
    planEl.appendChild(header);

    // Lista editável
    plan.forEach(({ food, qty }) => {
      const item = document.createElement("div");
      item.className = "plan-item";

      const left = document.createElement("div");
      const title = document.createElement("div");
      title.style.fontWeight = "900";
      title.textContent = food.name;

      const sub = document.createElement("div");
      sub.className = "plan-sub";
      sub.textContent = foodMetaText(food);

      left.appendChild(title);
      left.appendChild(sub);

      const right = document.createElement("div");
      right.className = "plan-qty";

      const step = (food.type === "100g") ? 50 : 1;

      const btnMinus = document.createElement("button");
      btnMinus.type = "button";
      btnMinus.className = "btn-step";
      btnMinus.textContent = "−";
      btnMinus.title = "Diminuir";

      const inp = document.createElement("input");
      inp.type = "number";
      inp.inputMode = "numeric";
      inp.step = String(step);
      inp.value = String(qty);
      inp.title = (food.type === "100g") ? "Quantidade (g)" : "Quantidade (un)";

      const btnPlus = document.createElement("button");
      btnPlus.type = "button";
      btnPlus.className = "btn-step";
      btnPlus.textContent = "+";
      btnPlus.title = "Aumentar";

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn-del";
      btnDel.textContent = "✕";
      btnDel.title = "Remover item";

      function setQty(newQty){
        // respeita min/max (se existirem)
        const min = (food.min !== null && food.min !== undefined) ? Number(food.min) : 0;
        const max = (food.max !== null && food.max !== undefined) ? Number(food.max) : null;

        let q = newQty;
        if (q === null) return;

        if (q < min) q = min;
        if (max !== null && q > max) q = max;

        q = roundToStep(q, step);

        // atualiza estado
        const idx = currentPlanItems.findIndex(x => x.id === food.id);
        if (idx >= 0){
          currentPlanItems[idx].qty = q;
        }

        // re-render (simples e confiável)
        renderPlanFromItems(currentPlanItems, targets);

        // autosave
        const key = todayKey();
        savePlanObject(key, {
          items: currentPlanItems,
          targets,
          savedAt: Date.now(),
        });
      }

      btnMinus.addEventListener("click", (ev) => {
        ev.preventDefault();
        setQty(Number(inp.value) - step);
      });

      btnPlus.addEventListener("click", (ev) => {
        ev.preventDefault();
        setQty(Number(inp.value) + step);
      });

      inp.addEventListener("change", () => {
        setQty(normalizeQtyInput(food, inp.value));
      });

      btnDel.addEventListener("click", () => {
        currentPlanItems = currentPlanItems.filter(x => x.id !== food.id);
        renderPlanFromItems(currentPlanItems, targets);
        const key = todayKey();
        savePlanObject(key, { items: currentPlanItems, targets, savedAt: Date.now() });
      });

      right.appendChild(btnMinus);
      right.appendChild(inp);
      right.appendChild(btnPlus);
      right.appendChild(btnDel);

      item.appendChild(left);
      item.appendChild(right);

      planEl.appendChild(item);
    });
  }

  function loadSavedPlanUI(){
    const targets = getTargetsMacros();
    if (!targets){
      alert("Preencha o GCD na aba Corpo para carregar a dieta.");
      return;
    }

    const key = todayKey();
    const saved = loadPlanObject(key);
    if (!saved || !Array.isArray(saved.items) || saved.items.length === 0){
      alert("Nenhuma dieta salva para hoje.");
      return;
    }

    currentPlanItems = saved.items;
    renderPlanFromItems(currentPlanItems, targets);
  }

  btnLoadPlan?.addEventListener("click", loadSavedPlanUI);

  btnClearPlan?.addEventListener("click", () => {
    const key = todayKey();
    if (!confirm("Limpar a dieta atual da tela?")) return;
    currentPlanItems = [];
    planEl.innerHTML = "";
  });

  btnSavePlan?.addEventListener("click", () => {
    const targets = getTargetsMacros();
    if (!targets){
      alert("Preencha o GCD na aba Corpo para salvar a dieta.");
      return;
    }
    if (!currentPlanItems || currentPlanItems.length === 0){
      alert("Gere uma dieta antes de salvar.");
      return;
    }
    const key = todayKey();
    savePlanObject(key, { items: currentPlanItems, targets, savedAt: Date.now() });
    renderSavedDietCard(key);
  });

  function renderSavedDietCard(key){
    const savedCard = byId("dietSavedCard");
    if (!savedCard) return;

    const saved = loadPlanObject(key);
    if (!saved || !Array.isArray(saved.items) || saved.items.length === 0){
      savedCard.style.display = "none";
      return;
    }

    const all = getAllFoods();
    const plan = saved.items
      .map(it => ({ food: all.find(f => f.id === it.id), qty: it.qty }))
      .filter(x => x.food);

    if (plan.length === 0){ savedCard.style.display = "none"; return; }

    const total = plan.reduce((acc, { food, qty }) => {
      const m = estimateMacros(food, qty);
      acc.kcal += m.kcal; acc.p += m.p; acc.c += m.c; acc.f += m.f;
      return acc;
    }, { kcal:0, p:0, c:0, f:0 });

    const savedAt = saved.savedAt
      ? new Date(saved.savedAt).toLocaleTimeString("pt-BR", { hour:"2-digit", minute:"2-digit" })
      : "--";

    const itemsHTML = plan.map(({ food, qty }) => {
      const m = estimateMacros(food, qty);
      return `
        <div class="saved-item">
          <div>
            <div class="name">${food.name}</div>
            <div class="sub">${Math.round(m.kcal)} kcal &bull; P ${Math.round(m.p)}g &bull; C ${Math.round(m.c)}g &bull; G ${Math.round(m.f)}g</div>
          </div>
          <div class="qty">${qtyToText(food, qty)}</div>
        </div>`;
    }).join("");

    savedCard.style.display = "block";
    savedCard.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px;">
        <div>
          <div class="saved-title">✅ Dieta salva &mdash; ${new Date().toLocaleDateString("pt-BR")}</div>
          <div class="saved-meta">Salva às ${savedAt} &bull; ${Math.round(total.kcal)} kcal &bull; P ${Math.round(total.p)}g &bull; C ${Math.round(total.c)}g &bull; G ${Math.round(total.f)}g</div>
        </div>
        <button id="dietDeleteSavedBtn" type="button" class="btn-excluir" style="flex-shrink:0; margin-top:0;">Apagar</button>
      </div>
      <div class="saved-list">${itemsHTML}</div>
    `;

    byId("dietDeleteSavedBtn")?.addEventListener("click", () => {
      if (!confirm("Apagar dieta salva de hoje?")) return;
      clearPlanObject(key);
      savedCard.style.display = "none";
    });
  }

  // Carrega card de dieta salva ao abrir a aba
  try { renderSavedDietCard(todayKey()); } catch(e) {}



  function clampInt(v, min, max){
    const n = Math.round(Number(v || 0));
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function clamp(n, min, max){
    if (min !== null && n < min) return min;
    if (max !== null && n > max) return max;
    return n;
  }

  function roundToStep(qty, step){
    if (!step || step <= 0) return qty;
    return Math.round(qty / step) * step;
  }

  function qtyToText(food, qty){
    if (food.type === "100g") return `${Math.round(qty)} g`;
    const un = Math.round(qty * 10) / 10;
    return `${un} un`;
  }

  function estimateMacros(food, qty){
    const mult = (food.type === "100g") ? (qty / 100) : qty;
    return { kcal: food.kcal*mult, p: food.p*mult, c: food.c*mult, f: food.f*mult };
  }

  function allocateByGroup(group, targetGrams, foods){
    if (foods.length === 0) return [];
    const share = targetGrams / foods.length;

    return foods.map(food => {
      const macroPerBase = (group === "proteina") ? food.p : (group === "carbo") ? food.c : food.f;
      if (!macroPerBase || macroPerBase <= 0) return { food, qty: 0 };

      // Passo mínimo:
      // - alimentos em gramas: 50g por padrão (evita 321g, 427g etc.)
      // - alimentos em unidade: 1 unidade por padrão
      const step = (food.type === "100g") ? 50 : 1;

      let qty;
      if (food.type === "100g"){
        qty = (share / macroPerBase) * 100; // gramas
        qty = roundToStep(qty, step);
        qty = clamp(qty, food.min ?? null, food.max ?? null);
        qty = roundToStep(qty, step);
      }else{
        qty = (share / macroPerBase); // unidades
        qty = roundToStep(qty, step);
        qty = clamp(qty, food.min ?? null, food.max ?? null);
        qty = roundToStep(qty, step);
      }
      return { food, qty };
    });
  }

  function renderPlan(){
    const targets = getTargetsMacros();
    if (!targets){
      alert("Preencha o GCD na aba Corpo para gerar a dieta.");
      return;
    }

    const all = getAllFoods();
    const selectedFoods = all.filter(f => foodsSelected.includes(f.id));

    const selP = selectedFoods.filter(f => f.group === "proteina");
    const selC = selectedFoods.filter(f => f.group === "carbo");
    const selF = selectedFoods.filter(f => f.group === "gordura");

    if (selP.length === 0 || selC.length === 0 || selF.length === 0){
      alert("Selecione pelo menos 1 alimento em cada grupo: proteína, carbo e gordura.");
      return;
    }

    // =========================================================
    // SOLVER (MVP): busca a melhor combinação de quantidades
    // - Trabalha em passos (50g / 1 un)
    // - Respeita min/max
    // - Minimiza um "custo" com prioridade: Proteína > Carbo > Gordura > Kcal
    // =========================================================
    function getStep(food){ return (food.type === "100g") ? 50 : 1; }

    function bounds(food){
      // se min/max não definido, cria limites razoáveis
      // (pra não explodir quantidades)
      const step = getStep(food);

      let min = (food.min !== null && food.min !== undefined) ? Number(food.min) : 0;
      let max = (food.max !== null && food.max !== undefined) ? Number(food.max) : null;

      if (max === null){
        // limites default (MVP)
        max = (food.type === "100g") ? 800 : 12;
      }

      // normaliza para múltiplos de step
      min = roundToStep(min, step);
      max = roundToStep(max, step);

      return { min, max, step };
    }

    function clampQty(food, qty){
      const { min, max, step } = bounds(food);
      qty = roundToStep(qty, step);
      if (qty < min) qty = min;
      if (qty > max) qty = max;
      return roundToStep(qty, step);
    }

    function calcTotals(plan){
      return plan.reduce((acc, it) => {
        const m = estimateMacros(it.food, it.qty);
        acc.kcal += m.kcal; acc.p += m.p; acc.c += m.c; acc.f += m.f;
        return acc;
      }, { kcal:0, p:0, c:0, f:0 });
    }

    function cost(tot){
      // pesos altos pra priorizar proteína, depois carbo, depois gordura, depois kcal
      const dp = Math.abs(targets.p - tot.p);
      const dc = Math.abs(targets.c - tot.c);
      const df = Math.abs(targets.f - tot.f);
      const dk = Math.abs(targets.kcal - tot.kcal);

      return dp*1000 + dc*100 + df*10 + dk*1;
    }

    // chute inicial: usa a alocação simples por grupo (boa pra começar)
    let plan0 = [
      ...allocateByGroup("proteina", targets.p, selP),
      ...allocateByGroup("carbo", targets.c, selC),
      ...allocateByGroup("gordura", targets.f, selF),
    ].filter(x => x.qty > 0);

    // Garante clamp e passo
    plan0 = plan0.map(it => ({ food: it.food, qty: clampQty(it.food, it.qty) }));

    function solve(planStart){
      // "hill climb" com reinícios aleatórios (rápido e funciona bem aqui)
      const MAX_RESTARTS = 8;
      const MAX_ITERS = 1200;

      let bestPlan = planStart.map(x => ({...x}));
      let bestCost = cost(calcTotals(bestPlan));

      const items = planStart.map(x => x.food);

      for (let r = 0; r < MAX_RESTARTS; r++){
        // estado atual
        let plan = planStart.map(x => ({...x}));

        // reinício: dá uma pequena aleatorizada
        if (r > 0){
          plan = plan.map(it => {
            const { min, max, step } = bounds(it.food);
            // random entre min e max, mas sem exagerar
            const span = Math.max(step, (max - min));
            const rand = min + Math.random() * span;
            return { food: it.food, qty: clampQty(it.food, rand) };
          });
        }

        let currentTot = calcTotals(plan);
        let currentCost = cost(currentTot);

        for (let i = 0; i < MAX_ITERS; i++){
          // escolhe um item aleatório e tenta +/- 1 passo
          const idx = Math.floor(Math.random() * plan.length);
          const it = plan[idx];
          const step = getStep(it.food);

          const dir = (Math.random() < 0.5) ? -1 : 1;
          const newQty = clampQty(it.food, it.qty + dir * step);

          if (newQty === it.qty) continue;

          // testa custo
          const oldQty = it.qty;
          it.qty = newQty;

          const tot2 = calcTotals(plan);
          const cost2 = cost(tot2);

          // aceita se melhor; ou aceita levemente pior às vezes (escape local)
          const accept = (cost2 <= currentCost) || (Math.random() < 0.03);

          if (accept){
            currentTot = tot2;
            currentCost = cost2;
            if (cost2 < bestCost){
              bestCost = cost2;
              bestPlan = plan.map(x => ({...x}));
            }
          }else{
            it.qty = oldQty; // desfaz
          }
        }
      }

      return bestPlan;
    }

    const plan = solve(plan0);

    // salva no estado atual (para edição)
    currentPlanItems = plan.map(({ food, qty }) => ({ id: food.id, qty }));

    // render editável + autosave
    const targetsNow = getTargetsMacros();
    renderPlanFromItems(currentPlanItems, targetsNow);

    const key = todayKey();
    savePlanObject(key, { items: currentPlanItems, targets: targetsNow, savedAt: Date.now() });
  }

  btnGenerate?.addEventListener("click", renderPlan);


  // Modal add/edit
  let editingId = null;

  function abrirModalFood(food){
    modal.style.display = "flex";
    editingId = food ? food.id : null;

    modalTitle.textContent = food ? "Editar alimento" : "Novo alimento";

    fName.value = food ? food.name : "";
    fGroup.value = food ? food.group : "proteina";
    fType.value = food ? food.type : "100g";
    fUnitGrams.value = (food && food.gramsPerUnit) ? food.gramsPerUnit : "";
    fKcal.value = food ? food.kcal : "";
    fP.value = food ? food.p : "";
    fC.value = food ? food.c : "";
    fF.value = food ? food.f : "";
    fMin.value = (food && food.min !== null && food.min !== undefined) ? food.min : "";
    fMax.value = (food && food.max !== null && food.max !== undefined) ? food.max : "";

    fName.focus();
  }

  function fecharModalFood(){
    modal.style.display = "none";
    editingId = null;
  }

  btnAddFood?.addEventListener("click", () => abrirModalFood(null));
  modalClose?.addEventListener("click", fecharModalFood);
  modal?.addEventListener("click", (e) => { if (e.target === modal) fecharModalFood(); });

  fSave?.addEventListener("click", () => {
    const name = fName.value.trim();
    if (!name){ alert("Digite o nome do alimento."); return; }

    const group = fGroup.value;
    const type = fType.value;
    const gramsPerUnit = (type === "unit") ? Number(fUnitGrams.value || 0) : null;

    if (type === "unit" && (!gramsPerUnit || gramsPerUnit <= 0)){
      alert("Para 'unidade', informe quantas gramas tem 1 unidade.");
      return;
    }

    const kcal = Number(fKcal.value || 0);
    const p = Number(fP.value || 0);
    const c = Number(fC.value || 0);
    const f = Number(fF.value || 0);

    const min = (fMin.value === "") ? null : Number(fMin.value);
    const max = (fMax.value === "") ? null : Number(fMax.value);

    const obj = {
      id: editingId || cryptoRandomId(),
      name, group, type,
      gramsPerUnit,
      kcal, p, c, f,
      min, max,
      unitIsCount: (type === "unit"),
      isCustom: true
    };

    if (editingId) foodsCustom = foodsCustom.map(x => x.id === editingId ? obj : x);
    else foodsCustom.push(obj);

    localStorage.setItem("foodsCustom", JSON.stringify(foodsCustom));
    fecharModalFood();
    renderFoods();
  // tenta carregar dieta salva de hoje
  try{ if (dietPlans && dietPlans[todayKey()]) loadSavedPlanUI(); }catch(e){}
  });

  // init
  renderFoods();
  // tenta carregar dieta salva de hoje
  try{ if (dietPlans && dietPlans[todayKey()]) loadSavedPlanUI(); }catch(e){}
  updateUI();
}


// =======================================================
// UTILITÁRIOS GERAIS
// =======================================================
function getDateKey(d){
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function cryptoRandomId(){
  if (window.crypto && crypto.getRandomValues) {
    const buf = new Uint32Array(2);
    crypto.getRandomValues(buf);
    return buf[0].toString(16) + buf[1].toString(16);
  }
  return String(Date.now()) + Math.random().toString(16).slice(2);
}

// =======================================================
// TOPBAR (data/hora)
// =======================================================
function atualizarTopbarHora(){
  const el = byId("topbarDate");
  if (!el) return;

  const agora = new Date();
  const data = agora.toLocaleDateString("pt-BR");
  const hora = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  el.textContent = `${data} ${hora}`;
}

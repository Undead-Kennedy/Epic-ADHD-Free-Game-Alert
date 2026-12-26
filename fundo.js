"use strict";
const API = "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=pt-BR&country=BR&allowCountries=BR";
const INSISTIR = 5 * MINUTO;       // o alerta volta a cada 5 min
const APOS_ABRIR = 15 * MINUTO;    // tempo para resgatar com calma
const ADIAR = HORA;
const PADRAO = {
  jogos: [], resolvidos: {}, vistos: {}, silencioAte: 0,
  ultimaConsulta: 0, erro: null, som: true, teste: false,
};

const ler = () => browser.storage.local.get(PADRAO);
const gravar = (dados) => browser.storage.local.set(dados);

// Uma operação por vez, para que duas mensagens não sobrescrevam o estado uma da outra.
let fila = Promise.resolve();
function emFila(tarefa) {
  const resultado = fila.then(tarefa);
  fila = resultado.catch((e) => console.error(e));
  return resultado;
}

async function consultar() {
  const estado = await ler();
  let { jogos } = estado;
  let erro = null;
  try {
    const r = await fetch(API, { credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error(`A Epic respondeu com erro ${r.status}.`);
    jogos = extrairJogos(await r.json());
  } catch (e) {
    erro = e.name === "TypeError" || e.name === "TimeoutError" ? "Sem conexão com a Epic." : e.message;
  }
  const agora = Date.now();
  if (!erro) {
    // Guarda só o que ainda pode aparecer na lista.
    const atuais = new Set(jogos.map((j) => j.chave));
    const limpar = (mapa) => Object.fromEntries(Object.entries(mapa).filter(([c]) => atuais.has(c)));
    await gravar({ jogos, resolvidos: limpar(estado.resolvidos), vistos: limpar(estado.vistos), ultimaConsulta: agora });
  }
  await gravar({ erro });
  browser.alarms.create("consulta", { when: proximaConsulta(jogos, agora, Boolean(erro)) });
  await avisar();
}

function listaDoAlerta(estado) {
  const lista = pendentes(estado.jogos, estado.resolvidos, Date.now());
  if (estado.teste) {
    lista.push({
      chave: "teste", titulo: "Alerta de teste", teste: true, url: PAGINA_GERAL, imagem: null,
      inicio: Date.now(), fim: Date.now() + 24 * HORA,
    });
  }
  return lista;
}

/** Mostra, insiste ou encerra o alerta conforme os jogos pendentes. */
async function avisar() {
  const estado = await ler();
  const lista = listaDoAlerta(estado);
  await browser.action.setBadgeBackgroundColor({ color: "#ff3b30" });
  await browser.action.setBadgeText({ text: lista.length ? String(lista.length) : "" });

  if (!lista.length) {
    await browser.alarms.clear("lembrete");
    await browser.notifications.clear("jogo-gratis");
    await fecharAlerta();
    return;
  }
  const agora = Date.now();
  let { silencioAte } = estado;
  // Jogo novo fura o adiamento pedido para um jogo anterior.
  if (lista.some((j) => !estado.vistos[j.chave])) silencioAte = 0;
  if (silencioAte > agora) {
    browser.alarms.create("lembrete", { when: silencioAte });
    return;
  }
  const vistos = { ...estado.vistos };
  for (const j of lista) vistos[j.chave] = true;
  await gravar({ vistos, silencioAte: 0, alertadoEm: agora });
  browser.alarms.create("lembrete", { when: agora + INSISTIR });
  await mostrarAlerta();
  await browser.notifications.create("jogo-gratis", {
    type: "basic",
    iconUrl: browser.runtime.getURL("icones/icone.svg"),
    title: "🎁 JOGO GRÁTIS NA EPIC!",
    message: `${lista.map((j) => j.titulo).join(", ")}: clique para resgatar.`,
  });
}

async function janelaDoAlerta() {
  const { alertaId } = await browser.storage.session.get("alertaId");
  if (alertaId === undefined) return null;
  return browser.windows.get(alertaId).catch(() => null);
}

async function mostrarAlerta() {
  const aberta = await janelaDoAlerta();
  if (aberta) {
    await browser.windows.update(aberta.id, { state: "normal" });
    await browser.windows.update(aberta.id, { focused: true, drawAttention: true });
    return;
  }
  const nova = await browser.windows.create({ url: "alerta.html", type: "popup", width: 760, height: 680 });
  await browser.storage.session.set({ alertaId: nova.id });
  await browser.windows.update(nova.id, { focused: true, drawAttention: true });
}

async function fecharAlerta() {
  const aberta = await janelaDoAlerta();
  if (aberta) await browser.windows.remove(aberta.id);
  await browser.storage.session.remove("alertaId");
}

async function abrirPagina(url) {
  const janelas = await browser.windows.getAll({ windowTypes: ["normal"] });
  const publicas = janelas.filter((j) => !j.incognito);
  const janela = publicas.find((j) => j.focused) || publicas[0];
  if (!janela) return browser.windows.create({ url });
  await browser.tabs.create({ url, windowId: janela.id, active: true });
  if (janela.state === "minimized") await browser.windows.update(janela.id, { state: "normal" });
  await browser.windows.update(janela.id, { focused: true });
}

const acoes = {
  async estado() {
    const estado = await ler();
    const agora = Date.now();
    return {
      alerta: listaDoAlerta(estado),
      ativos: ativos(estado.jogos, agora).map((j) => ({ ...j, resolvido: Boolean(estado.resolvidos[j.chave]) })),
      futuros: futuros(estado.jogos, agora),
      proximaTroca: proximaTroca(estado.jogos, agora),
      ultimaConsulta: estado.ultimaConsulta, erro: estado.erro, som: estado.som,
    };
  },
  async abrir({ chave }) {
    const estado = await ler();
    const jogo = [...listaDoAlerta(estado), ...estado.jogos].find((j) => j.chave === chave);
    if (!jogo) return;
    await gravar({ silencioAte: Date.now() + APOS_ABRIR });
    await abrirPagina(jogo.url);
    await avisar();
  },
  async resolver({ chave, valor = true }) {
    if (chave === "teste") {
      await gravar({ teste: false });
    } else {
      const { resolvidos } = await ler();
      if (valor) resolvidos[chave] = true;
      else delete resolvidos[chave];
      await gravar({ resolvidos });
    }
    await avisar();
  },
  async adiar() {
    await gravar({ silencioAte: Date.now() + ADIAR });
    await avisar();
    await fecharAlerta();
  },
  async testar() {
    const { vistos } = await ler();
    delete vistos.teste;
    await gravar({ teste: true, vistos });
    await avisar();
  },
  som: ({ valor }) => gravar({ som: Boolean(valor) }),
  consultar,
};

browser.runtime.onMessage.addListener((msg, remetente) => {
  if (remetente.id !== browser.runtime.id || !Object.hasOwn(acoes, msg?.acao)) return;
  return emFila(() => acoes[msg.acao](msg));
});
browser.alarms.onAlarm.addListener(({ name }) => emFila(name === "consulta" ? consultar : avisar));
browser.notifications.onClicked.addListener(() => emFila(mostrarAlerta));
// O Firefox apaga os alarmes ao fechar: refaz tudo a cada início.
browser.runtime.onStartup.addListener(() => emFila(consultar));
browser.runtime.onInstalled.addListener(() => emFila(consultar));

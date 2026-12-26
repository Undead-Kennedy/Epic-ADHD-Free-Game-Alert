"use strict";
// Regras puras (sem API do navegador), para poderem ser testadas no Node.
const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const PAGINA_GERAL = "https://store.epicgames.com/pt-BR/free-games";

const slugValido = (s) => typeof s === "string" && /^[a-z0-9][a-z0-9-]*$/i.test(s);

function acharSlug(oferta) {
  const candidatos = [
    // Ofertas antigas vêm como "nome/home"; sem página, a API manda o texto "[]".
    typeof oferta.productSlug === "string" ? oferta.productSlug.replace(/\/home$/, "") : null,
    ...(oferta.offerMappings || []).map((m) => m.pageSlug),
    ...(oferta.catalogNs?.mappings || []).map((m) => m.pageSlug),
  ];
  return candidatos.find(slugValido) || null;
}

function acharImagem(oferta) {
  const imagens = oferta.keyImages || [];
  for (const tipo of ["OfferImageWide", "DieselStoreFrontWide", "Thumbnail"]) {
    const url = imagens.find((i) => i.type === tipo)?.url;
    if (typeof url === "string" && url.startsWith("https://")) return url;
  }
  return null;
}

/** Converte a resposta da Epic em uma lista de promoções 100% grátis, ordenada por início. */
function extrairJogos(resposta) {
  const ofertas = resposta?.data?.Catalog?.searchStore?.elements;
  if (!Array.isArray(ofertas)) throw new Error("A resposta da Epic mudou de formato.");
  const jogos = new Map();
  for (const oferta of ofertas) {
    const grupos = [
      ...(oferta.promotions?.promotionalOffers || []),
      ...(oferta.promotions?.upcomingPromotionalOffers || []),
    ];
    for (const promo of grupos.flatMap((g) => g.promotionalOffers || [])) {
      // Aqui 0 é o percentual que se PAGA, ou seja, grátis.
      if (promo.discountSetting?.discountPercentage !== 0) continue;
      const inicio = Date.parse(promo.startDate);
      const fim = Date.parse(promo.endDate);
      if (!Number.isFinite(inicio) || !Number.isFinite(fim) || fim <= inicio) continue;
      const slug = acharSlug(oferta);
      const caminho = oferta.offerType === "BUNDLE" ? "bundles" : "p";
      const chave = `${oferta.id}|${inicio}`;
      jogos.set(chave, {
        chave, inicio, fim,
        titulo: String(oferta.title || "Jogo sem nome"),
        temPagina: Boolean(slug),
        url: slug ? `https://store.epicgames.com/pt-BR/${caminho}/${slug}` : PAGINA_GERAL,
        imagem: acharImagem(oferta),
      });
    }
  }
  return [...jogos.values()].sort((a, b) => a.inicio - b.inicio);
}

const ativos = (jogos, agora) => jogos.filter((j) => j.inicio <= agora && agora < j.fim);
const futuros = (jogos, agora) => jogos.filter((j) => j.inicio > agora);

/** Próximo instante em que algum jogo entra ou sai, ou null. */
function proximaTroca(jogos, agora) {
  const datas = jogos.flatMap((j) => [j.inicio, j.fim]).filter((t) => t > agora);
  return datas.length ? Math.min(...datas) : null;
}

/** Logo após a troca a Epic pode ainda não ter revelado o jogo misterioso. */
const aindaNaoRevelado = (jogo, agora) => !jogo.temPagina && agora - jogo.inicio < HORA;

const pendentes = (jogos, resolvidos, agora) =>
  ativos(jogos, agora).filter((j) => !resolvidos[j.chave] && !aindaNaoRevelado(j, agora));

/** Quando consultar a API de novo. */
function proximaConsulta(jogos, agora, falhou) {
  const limite = agora + 6 * HORA; // garantia, caso a Epic mude as datas
  if (falhou || ativos(jogos, agora).some((j) => aindaNaoRevelado(j, agora))) return agora + 10 * MINUTO;
  const troca = proximaTroca(jogos, agora);
  return troca ? Math.min(limite, troca + 2 * MINUTO) : limite;
}

if (typeof module !== "undefined") {
  module.exports = { MINUTO, HORA, PAGINA_GERAL, extrairJogos, ativos, futuros, proximaTroca, pendentes, proximaConsulta };
}

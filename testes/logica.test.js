"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../logica.js");
const T0 = Date.parse("2026-12-26T16:00:00Z");
const DIA = 24 * L.HORA;
const iso = (t) => new Date(t).toISOString();
const oferta = (id, inicio, fim, extra = {}, pct = 0, grupo = "promotionalOffers") => ({
  id, title: id, productSlug: `${id}-pagina`, offerType: "OTHERS",
  promotions: { promotionalOffers: [], upcomingPromotionalOffers: [], [grupo]: [{ promotionalOffers: [{ startDate: iso(inicio), endDate: iso(fim), discountSetting: { discountPercentage: pct } }] }] },
  ...extra,
});
const resposta = (...elements) => ({ data: { Catalog: { searchStore: { elements } } } });

test("aceita só promoção 100% grátis", () => {
  const jogos = L.extrairJogos(resposta(oferta("a", T0, T0 + DIA), oferta("b", T0, T0 + DIA, {}, 50), oferta("c", T0, T0 + DIA, { promotions: null })));
  assert.deepEqual(jogos.map((j) => j.titulo), ["a"]);
});
test("monta o link; '[]' cai na página geral", () => {
  const url = (extra) => L.extrairJogos(resposta(oferta("a", T0, T0 + DIA, extra)))[0].url;
  assert.equal(url({ productSlug: "x-1/home" }), "https://store.epicgames.com/pt-BR/p/x-1");
  assert.equal(url({ productSlug: "[]" }), L.PAGINA_GERAL);
  assert.equal(url({ productSlug: null, offerMappings: [{ pageSlug: "y-2" }] }), "https://store.epicgames.com/pt-BR/p/y-2");
  assert.equal(url({ offerType: "BUNDLE" }), "https://store.epicgames.com/pt-BR/bundles/a-pagina");
  assert.equal(url({ productSlug: "../../golpe" }), L.PAGINA_GERAL);
});
test("jogo futuro vira ativo pela data, mesmo com resposta antiga", () => {
  const jogos = L.extrairJogos(resposta(oferta("a", T0, T0 + DIA), oferta("b", T0 + DIA, T0 + 2 * DIA, {}, 0, "upcomingPromotionalOffers")));
  assert.deepEqual(L.ativos(jogos, T0).map((j) => j.titulo), ["a"]);
  assert.equal(L.proximaTroca(jogos, T0), T0 + DIA);
  assert.deepEqual(L.ativos(jogos, T0 + DIA).map((j) => j.titulo), ["b"]);
});
test("não insiste em jogo resolvido nem encerrado", () => {
  const jogos = L.extrairJogos(resposta(oferta("a", T0, T0 + DIA)));
  assert.equal(L.pendentes(jogos, {}, T0).length, 1);
  assert.equal(L.pendentes(jogos, { [jogos[0].chave]: true }, T0).length, 0);
  assert.equal(L.pendentes(jogos, {}, T0 + DIA).length, 0);
});
test("jogo misterioso não revelado: espera até 1 h e consulta de novo em 10 min", () => {
  const jogos = L.extrairJogos(resposta(oferta("m", T0, T0 + DIA, { productSlug: "[]" })));
  assert.equal(L.pendentes(jogos, {}, T0 + L.MINUTO).length, 0);
  assert.equal(L.proximaConsulta(jogos, T0, false), T0 + 10 * L.MINUTO);
  assert.equal(L.pendentes(jogos, {}, T0 + L.HORA).length, 1);
});
test("agenda: 2 min após a troca, no máximo 6 h, 10 min se falhar", () => {
  const jogos = L.extrairJogos(resposta(oferta("a", T0, T0 + DIA)));
  assert.equal(L.proximaConsulta(jogos, T0 + DIA - L.HORA, false), T0 + DIA + 2 * L.MINUTO);
  assert.equal(L.proximaConsulta(jogos, T0, false), T0 + 6 * L.HORA);
  assert.equal(L.proximaConsulta(jogos, T0, true), T0 + 10 * L.MINUTO);
});
test("formato inesperado gera erro", () => assert.throws(() => L.extrairJogos({ data: null })));

"use strict";
const pedir = (acao, dados = {}) => browser.runtime.sendMessage({ acao, ...dados });

const dataLonga = (t) => new Date(t).toLocaleString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function falta(ate) {
  const s = Math.max(0, Math.floor((ate - Date.now()) / 1000));
  const [d, h, m] = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60];
  if (d) return `${d}d ${h}h ${m}min`;
  if (h) return `${h}h ${m}min`;
  return `${m}min ${s % 60}s`;
}

/** Cria um elemento; textos entram como texto, nunca como HTML. */
function criar(tag, props = {}, ...filhos) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...filhos.filter(Boolean));
  return el;
}
const botao = (texto, classe, aoClicar) => criar("button", { type: "button", textContent: texto, className: classe, onclick: aoClicar });
const contador = (ate) => { const el = criar("strong", { className: "contador", textContent: falta(ate) }); el.dataset.ate = ate; return el; };
setInterval(() => document.querySelectorAll("[data-ate]").forEach((el) => { el.textContent = falta(Number(el.dataset.ate)); }), 1000);

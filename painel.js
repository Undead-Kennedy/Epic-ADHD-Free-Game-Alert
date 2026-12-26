"use strict";
const id = (nome) => document.getElementById(nome);

function item(jogo) {
  return criar("div", { className: "item" },
    criar("b", { textContent: jogo.titulo }),
    criar("span", {}, "Termina em ", contador(jogo.fim)),
    criar("div", { className: "acoes" },
      botao("Abrir página", jogo.resolvido ? "" : "principal", () => pedir("abrir", { chave: jogo.chave }).then(() => window.close())),
      botao(jogo.resolvido ? "Desmarcar" : "Já resgatei", "", () => pedir("resolver", { chave: jogo.chave, valor: !jogo.resolvido }))),
    jogo.resolvido && criar("small", { textContent: "Marcado: não vou mais avisar sobre este." }));
}

async function desenhar() {
  const e = await pedir("estado");
  id("erro").hidden = !e.erro;
  id("erro").textContent = e.erro ? `${e.erro} Nova tentativa em até 10 minutos.` : "";
  id("ativos").replaceChildren(...(e.ativos.length ? e.ativos.map(item) : [criar("span", { textContent: "Nenhum jogo no momento." })]));
  id("troca").replaceChildren(...(e.proximaTroca ? [contador(e.proximaTroca), ` (${dataLonga(e.proximaTroca)})`] : ["Data ainda não divulgada."]));
  id("futuros").replaceChildren(...e.futuros.map((j) => criar("div", { className: "fraco", textContent: `${j.titulo}: ${dataLonga(j.inicio)}` })));
  id("som").checked = e.som;
  id("ultima").textContent = e.ultimaConsulta ? `Última verificação: ${dataLonga(e.ultimaConsulta)}` : "Ainda não verificado.";
}

id("som").addEventListener("change", (ev) => pedir("som", { valor: ev.target.checked }));
id("testar").addEventListener("click", () => pedir("testar").then(() => window.close()));
id("consultar").addEventListener("click", async ({ target }) => {
  target.disabled = true;
  await pedir("consultar").finally(() => { target.disabled = false; });
});
browser.storage.onChanged.addListener((_, area) => { if (area === "local") desenhar(); });
desenhar();

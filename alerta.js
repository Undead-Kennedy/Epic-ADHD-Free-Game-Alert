"use strict";
let tocarSom = true;

function cartao(jogo) {
  return criar("section", { className: "jogo" },
    jogo.imagem && criar("img", { src: jogo.imagem, alt: "", referrerPolicy: "no-referrer", onerror() { this.remove(); } }),
    criar("h2", { textContent: jogo.titulo }),
    criar("p", {}, "Termina em ", contador(jogo.fim), ` (${dataLonga(jogo.fim)})`),
    criar("div", { className: "acoes" },
      botao("Abrir e resgatar", "principal", () => pedir("abrir", { chave: jogo.chave })),
      botao(jogo.teste ? "Encerrar teste" : "Já resgatei", "", () => pedir("resolver", { chave: jogo.chave })),
      !jogo.teste && botao("Não quero", "", () => pedir("resolver", { chave: jogo.chave }))));
}

async function desenhar() {
  const { alerta, som } = await pedir("estado");
  tocarSom = som;
  document.getElementById("jogos").replaceChildren(...alerta.map(cartao));
  document.getElementById("titulo").textContent = alerta.length > 1 ? `${alerta.length} jogos grátis na Epic!` : "Jogo grátis na Epic!";
}

async function tocar() {
  if (!tocarSom) return;
  const audio = new AudioContext();
  // Se o Firefox bloquear o áudio automático, o alerta segue só visual.
  if (audio.state !== "running") await Promise.race([audio.resume(), new Promise((r) => setTimeout(r, 1000))]);
  document.documentElement.dataset.audio = audio.state;
  if (audio.state !== "running") return audio.close();
  [659, 880, 1175, 659, 880, 1175].forEach((hz, i) => {
    const t = audio.currentTime + i * 0.17;
    const nota = audio.createOscillator();
    const volume = audio.createGain();
    nota.frequency.value = hz;
    volume.gain.setValueAtTime(0.25, t);
    volume.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    nota.connect(volume).connect(audio.destination);
    nota.start(t);
    nota.stop(t + 0.3);
  });
  setTimeout(() => audio.close(), 2000);
}

let alterna = false;
setInterval(() => { alterna = !alterna; document.title = alterna ? "🎁 RESGATE AGORA!" : "🔴 JOGO GRÁTIS NA EPIC!"; }, 1000);
document.getElementById("adiar").addEventListener("click", () => pedir("adiar"));
browser.storage.onChanged.addListener((mudou, area) => {
  if (area !== "local") return;
  // "alertadoEm" muda a cada vez que o alerta insiste.
  if (mudou.alertadoEm) tocar();
  desenhar();
});
desenhar().then(tocar);

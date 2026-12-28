# Epic ADHD Free Game Alert

Extensão para Firefox que avisa, com um alerta muito difícil de ignorar, quando a Epic Games Store troca os jogos grátis. O resgate é sempre feito por você.

## Como funciona

- Consulta a lista pública de promoções da Epic e guarda as datas de início e fim.
- Verifica de novo 2 minutos após cada troca, a cada início do Firefox e, no máximo, a cada 6 horas.
- Mostra uma janela piscante, com som, notificação do sistema e número no ícone.
- O alerta volta a cada 5 minutos até você marcar "Já resgatei" ou "Não quero", ou até a promoção acabar.

A extensão só funciona com o Firefox aberto. Ela não acessa sua conta, não lê a página da loja e não clica em nada por você. O endereço de promoções não é documentado pela Epic e pode mudar.

## Instalar

Requer Firefox 142 ou mais recente, no computador.

1. No Firefox, abra a [versão mais recente](https://github.com/Undead-Kennedy/Epic-ADHD-Free-Game-Alert/releases/latest) e clique no arquivo `.xpi`.
2. Confirme a instalação. Se o arquivo for apenas baixado, arraste-o para a página `about:addons`.

O arquivo é assinado pela Mozilla. A partir da versão 1.0.1, o Firefox instala as atualizações sozinho. Quem tem a 1.0.0 precisa instalar a versão nova por cima uma vez.

### Testar a partir do código

1. Abra `about:debugging#/runtime/this-firefox`.
2. Clique em "Carregar extensão temporária" e escolha o `manifest.json`.

Nesse modo, a extensão some ao fechar o Firefox.

## Desenvolvimento

```sh
node --test testes/
npx web-ext lint --self-hosted --ignore-files testes README.md LICENSE updates.json
npx web-ext build --ignore-files testes README.md LICENSE updates.json
```

Projeto independente, sem vínculo com a Epic Games.

### Publicar uma versão

1. Aumente `version` no `manifest.json`, gere o pacote e envie para assinatura como autodistribuído.
2. Crie a release `vX.Y.Z` com o arquivo assinado, chamado `epic-adhd-free-game-alert-X.Y.Z.xpi`.
3. Só depois, acrescente a versão ao `updates.json`, com o SHA-256 do arquivo assinado. É isso que dispara a atualização.

## Licença

[MIT](LICENSE)

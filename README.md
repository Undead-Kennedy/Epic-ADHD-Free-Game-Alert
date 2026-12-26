# Epic ADHD Free Game Alert

Extensão para Firefox que avisa, com um alerta muito difícil de ignorar, quando a Epic Games Store troca os jogos grátis. O resgate é sempre feito por você.

## Como funciona

- Consulta a lista pública de promoções da Epic e guarda as datas de início e fim.
- Verifica de novo 2 minutos após cada troca, a cada início do Firefox e, no máximo, a cada 6 horas.
- Mostra uma janela piscante, com som, notificação do sistema e número no ícone.
- O alerta volta a cada 5 minutos até você marcar "Já resgatei" ou "Não quero", ou até a promoção acabar.

A extensão só funciona com o Firefox aberto. Ela não acessa sua conta, não lê a página da loja e não clica em nada por você. O endereço de promoções não é documentado pela Epic e pode mudar.

## Instalar para testar

Requer Firefox 142 ou mais recente.

1. Abra `about:debugging#/runtime/this-firefox`.
2. Clique em "Carregar extensão temporária" e escolha o `manifest.json`.

Nesse modo, a extensão some ao fechar o Firefox. A instalação permanente exige assinatura em [addons.mozilla.org](https://addons.mozilla.org/developers/).

## Desenvolvimento

```sh
node --test testes/
npx web-ext lint --ignore-files testes README.md LICENSE
npx web-ext build --ignore-files testes README.md LICENSE
```

Projeto independente, sem vínculo com a Epic Games.

## Licença

[MIT](LICENSE)

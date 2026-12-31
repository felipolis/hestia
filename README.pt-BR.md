<div align="center">

<img src="apps/web/src/app/icon.png" alt="" width="88">

# Juno

**O seu dinheiro, mês a mês, com uma gansa de guarda.**

Cada mês é uma lagoa. Quanto mais sobra, mais alta a água.<br>
Olhou para a Juno, a gansa que mora ali, já sabe como o mês vai.

[![checks](https://github.com/felipolis/juno/actions/workflows/checks.yaml/badge.svg)](https://github.com/felipolis/juno/actions/workflows/checks.yaml)
[![licença: AGPL-3.0](https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-2f97f0)](LICENSE)

[English](README.md) · **Português**

<img src="docs/images/pt-BR/month.png" alt="A tela do mês: a Juno boia na lagoa cheia, ao lado de quanto deve sobrar" width="900">

</div>

## Por quê

O controle do mês costuma morar em uma planilha, com uma aba para cada um. Funciona, mas tem cara de
trabalho. A Juno fica com a parte boa, um mês de cada vez, e devolve a pergunta que importa:
**quanto sobra?**

O nome vem da deusa romana em cujo templo se faziam moedas, e que nos deu a palavra “moeda”. Os gansos
dela já salvaram Roma, grasnando na hora certa.

## O que ela faz

|                                 |                                                                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 🪿 **O mês inteiro de uma vez** | Quanto deve sobrar, quanto há na conta agora, o que entrou, o que saiu e o que falta pagar. O saldo passa de um mês para o outro sozinho. |
| 🔁 **Lance uma vez**            | Contas de todo mês, de todo ano e parcelas voltam sozinhas. As anuais esperam no fim da lista até o mês delas.                            |
| 💳 **Cartões que sabem o dia**  | Diga quando cada cartão fecha e vence, e toda compra cai na fatura certa.                                                                 |
| 🔭 **Um ano à frente**          | Previsão de doze meses com tudo o que você já sabe.                                                                                       |
| 🗂️ **Do seu jeito de olhar**    | Agrupe as saídas por repetição, pagamento, categoria ou situação.                                                                         |
| 📄 **Traga sua planilha**       | Uma aba por mês? A Juno lê o arquivo no seu navegador, sem enviar, e monta tudo.                                                          |
| 🌍 **Português e inglês**       | Segue o seu navegador, e você troca quando quiser. Real, dólar ou euro: a moeda é uma escolha à parte.                                    |

<p align="center">
  <img src="docs/images/pt-BR/phone-month.png" alt="O mês no celular" width="30%">
  &nbsp;
  <img src="docs/images/pt-BR/phone-bills.png" alt="As contas do mês, no tema escuro" width="30%">
  &nbsp;
  <img src="docs/images/pt-BR/phone-cards.png" alt="Os cartões de crédito e suas faturas" width="30%">
</p>

<p align="center">
  <img src="docs/images/pt-BR/forecast.png" alt="A previsão: uma fileira de colunas de água, uma por mês" width="900">
</p>

## A porta fica trancada

É do dinheiro das pessoas que se trata, então a segurança veio primeiro.

- **Sem ligação com o banco.** A Juno só sabe o que você escreve. Número de cartão, nunca.
- **Passkeys, aplicativo autenticador e códigos de recuperação**, e um código por e-mail em cada
  aparelho novo.
- **Senhas com Argon2id**, com uma chave guardada fora do banco de dados.
- **Cada casa, uma parede**: o próprio PostgreSQL separa uma da outra.
- **Seus dados são seus**: baixe tudo ou apague a conta, com um botão.

Os detalhes estão em [docs/security.md](docs/security.md) (em inglês).

## Rodar no seu computador

Precisa de [Node 26](https://nodejs.org), [pnpm](https://pnpm.io) e
[Docker](https://www.docker.com).

```sh
git clone https://github.com/felipolis/juno.git
cd juno
pnpm install
pnpm dev
```

Depois, abra **http://localhost:4900** e crie uma conta. O código chega na caixa de e-mail local:
nenhum e-mail sai do seu computador.

| Endereço                   | O que tem lá                      |
| -------------------------- | --------------------------------- |
| http://localhost:4900      | O site                            |
| http://localhost:4925      | A caixa de e-mail, com os códigos |
| http://localhost:4901/docs | A documentação da API             |

Para colocar em um servidor seu, siga [docs/production.md](docs/production.md) (em inglês).

## Como é por dentro

Um monorepo em TypeScript: [Next.js](https://nextjs.org) e React no site,
[NestJS](https://nestjs.com) na API, PostgreSQL para tudo o que precisa durar e
[Turborepo](https://turborepo.com) juntando as partes.

```
apps/
  api/            O servidor: contas, casas, lançamentos e trabalhos agendados
  web/            O site
    src/app         As rotas
    src/design      O design system
    src/features    Cada parte do produto, com suas telas e regras
    src/i18n        Os textos, em cada idioma
packages/
  contracts/      O que o site e a API combinam entre si (Zod)
  money/          As contas de dinheiro e de meses, sem depender de nada
infra/            Banco e e-mail locais, e a produção
tools/            Libera o disco, para o `pnpm clean:all`
docs/             Segurança, produção e identidade visual
```

Três regras sustentam tudo:

- Dinheiro é sempre um número inteiro de centavos. Saldos são calculados, nunca guardados.
- Uma casa nunca vê a outra, mesmo que o código erre (row-level security).
- E-mails e tarefas entram na fila na mesma transação que os causou.

| Comando                 | O que faz                              |
| ----------------------- | -------------------------------------- |
| `pnpm check`            | Estilo, tipos e testes rápidos         |
| `pnpm test:integration` | A API de verdade contra o PostgreSQL   |
| `pnpm test:e2e`         | O site inteiro em um navegador (Edge)  |
| `pnpm format`           | Arruma o estilo do código              |
| `pnpm infra:down`       | Desliga o banco e o e-mail locais      |
| `pnpm clean:all`        | Apaga tudo, inclusive o banco          |

O `pnpm clean:all` apaga dependências, builds, caches e tudo o que a Juno deixa no Docker, **inclusive o
banco local, com as contas e os lançamentos**. Feche antes o editor e o `pnpm dev`; para voltar, rode
`pnpm install` e `pnpm dev`.

## Participe

Ideias, relatos de erro e pull requests são bem-vindos, em português ou inglês. Antes de enviar
código, rode `pnpm check`. Para acrescentar um idioma, copie `apps/web/src/i18n/messages/en.ts`: os
tipos apontam tudo o que falta.

Achou uma falha de segurança? [Conte em particular](https://github.com/felipolis/juno/security/advisories/new), por favor.

## Licença

[AGPL-3.0](LICENSE). Use, estude, mude e compartilhe. Se oferecer uma versão modificada a outras
pessoas, mesmo como serviço na internet, compartilhe o código dela também.

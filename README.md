# OpenPeer

![Status](https://img.shields.io/badge/status-funcional-26795a?style=for-the-badge)
![Stack](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JavaScript-4193a6?style=for-the-badge)
![WebRTC](https://img.shields.io/badge/WebRTC-DataChannel-38a6a6?style=for-the-badge)
![Sem Sinalizacao](https://img.shields.io/badge/sinalizacao-manual-f2e6d0?style=for-the-badge&labelColor=1f3840)

Projeto educacional de chat P2P entre navegadores usando WebRTC DataChannel, com troca manual de SDP (copiar e colar), sem servidor de sinalizacao.

---

## Visao Geral

O `OpenPeer` foi construido para demonstrar, de forma simples e visual, como duas pontas estabelecem conexao direta usando WebRTC.  
Em vez de esconder o processo atras de backend, o projeto expoe o fluxo real de negociacao (`offer` e `answer`) para facilitar aprendizado e depuracao.

---

## Paleta de Cores (baseada no `style.css`)

| Token CSS | Cor |
| --- | --- |
| `--blue-main` | `#4193a6` |
| `--blue-soft` | `#93bbbf` |
| `--teal` | `#38a6a6` |
| `--sand-light` | `#f2e6d0` |
| `--sand` | `#d9ceba` |
| `--ink` | `#1f3840` |
| `--ok` | `#26795a` |

---

## Estrutura do Projeto

- `index.html`: pagina inicial e roteamento para os dois papeis da conexao.
- `offering.html` + `offering.js`: lado que cria a oferta (`offer`) e aplica a resposta (`answer`).
- `answering.html` + `answering.js`: lado que recebe a oferta e gera a resposta.
- `common.js`: utilitarios compartilhados (PeerConnection, eventos do DataChannel, normalizacao/sanitizacao de SDP).
- `style.css`: identidade visual do projeto.

---

## Fluxo de Conexao

1. Um navegador abre `offering.html` e clica em **Criar oferta**.
2. O SDP gerado e copiado e enviado para a outra ponta.
3. A outra ponta abre `answering.html`, cola a oferta e clica em **Criar resposta**.
4. O SDP de resposta e enviado de volta para quem ofertou.
5. A ponta ofertante cola a resposta e aplica.
6. Com o canal aberto, as mensagens trafegam diretamente entre navegadores via DataChannel.

---

## Decisoes Tecnicas

- **Sem servidor de sinalizacao:** escolha intencional para destacar a mecanica do WebRTC e manter o projeto simples.
- **STUN publico do Google:** permite descoberta de enderecos de rede em cenarios comuns.
- **Normalizacao e sanitizacao de SDP:** adicionadas para reduzir erros de colagem/formato ao trocar SDP manualmente.
- **Separacao por papeis (offering/answering):** facilita entendimento didatico do handshake.

---

## Limites Conhecidos

- A troca manual de SDP nao e pratica para producao.
- Em algumas redes restritas, pode ser necessario TURN para conexao funcionar.
- O foco atual e DataChannel (chat de texto), sem audio/video.

---

## Como Executar

Como o projeto e estatico, voce pode abrir os arquivos HTML diretamente no navegador.

Opcao recomendada (servidor local simples):

```bash
python3 -m http.server 5500
```

Depois, acesse `http://localhost:5500`.

---

## Possiveis Evolucoes

- adicionar servidor de sinalizacao (WebSocket);
- adicionar suporte a TURN;
- evoluir para troca de arquivos e/ou audio/video;
- registrar logs de conexao para debug.

---

## Objetivo de Portfolio

Este projeto evidencia fundamentos importantes para portfolio tecnico:

- entendimento de handshake WebRTC;
- comunicacao P2P em tempo real;
- tratamento de erros e estados de conexao;
- capacidade de simplificar um tema avancado em uma interface didatica.


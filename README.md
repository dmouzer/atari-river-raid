# River Raid (estilo Atari)

Clone do River Raid em Vanilla JS + Canvas. **Abra `index.html` no navegador** (duplo-clique, nenhuma dependência de servidor).

## Como jogar

Pilote um avião rio abaixo destruindo inimigos e pontes. Cada ponte destruída avança o nível e salva um checkpoint. O combustível drena continuamente — sobrevoar postos de combustível (ícone amarelo) reabastece automaticamente. O jogo termina ao perder todas as vidas (colisão com terreno, inimigo ou ponte, ou combustível zerado).

## Controles

| Ação | Teclado | Mobile |
|---|---|---|
| Mover | ← / → (ou A/D) | ◀ ▶ |
| Acelerar / desacelerar | ↑ / ↓ (ou W/S) | ▲ |
| Atirar | Espaço | ● |
| Iniciar / reiniciar | Enter ou Espaço | toque na tela |
| Pausar | P | — |
| Mudo | M | — |

## Testes (lógica pura)

Requer Node ≥ 18:

```bash
npm test
```

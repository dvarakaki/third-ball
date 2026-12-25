<div align="center">

<h1><img src="docs/images/logo.svg" alt="Third Ball" width="420"></h1>

**Um jogo de tênis de mesa 2D chapado, jogado só com o mouse, sobre uma simulação física de verdade.**

### [Jogar agora](https://dvarakaki.github.io/third-ball/)

[English](README.md) | Português

<img src="docs/images/rally.gif" alt="Um rali de 21 golpes entre dois atletas" width="720">

</div>

## Destaques

- **Só o mouse.** O atleta vai até a bola; você escolhe o tempo, a força, o efeito e a direção com um gesto.
- **Física de verdade.** Gravidade, arrasto, efeito Magnus, quique com efeito e impacto da raquete, a 240 Hz.
- **Dez golpes.** Topspin, topspin pesado, smash, flick, chiquita, lob, backspin, cortada, deixada e bloqueio.
- **Forehand, backhand e pivô.** O anel de tempo avisa de que lado a bola vem.
- **Dez atletas.** Cada um com aparência e estilo de jogo próprios, destros e canhotos, clássicos e caneteiro.
- **Quatro dificuldades.** A IA joga com as mesmas regras e a mesma física que você.
- **Sem arquivos de arte.** Todo desenho é código vetorial e todo som é sintetizado.

## Como rodar

Jogue no navegador em [dvarakaki.github.io/third-ball](https://dvarakaki.github.io/third-ball/) ou rode na sua máquina.

É preciso ter o [Node.js](https://nodejs.org) 22.12 ou mais novo.

```bash
git clone https://github.com/dvarakaki/third-ball.git
cd third-ball
npm install
npm run dev
```

Depois, abra o endereço que o Vite mostra no terminal.

## Como jogar

Clique para lançar a bola no saque. No rali, espere o anel fechar e faça o gesto:

| Gesto | Resultado |
| --- | --- |
| Golpe rápido para cima | Topspin |
| Golpe para baixo | Backspin |
| Puxar para baixo e subir | Arma o golpe, que sai mais forte |
| Golpe em arco | A bola faz curva |
| Levar o ponteiro ao anel e parar | Bloqueio |
| Inclinar o golpe | Mira para o lado |
| Segurar o botão | Pivô: forehand no lado do backhand |

Gestos mais rápidos batem mais forte. <kbd>Esc</kbd> pausa.

## Aviso

Third Ball é um projeto de fã, não oficial. Não tem ligação, patrocínio nem aprovação de nenhum atleta, federação ou evento. Os nomes servem só para identificar os personagens estilizados, e os uniformes são inventados.

## Licença

O código está sob a [licença MIT](LICENSE). Ela não cobre nomes nem imagem de pessoas reais: peça autorização ou troque os nomes em `src/athletes.ts` antes de qualquer uso comercial.

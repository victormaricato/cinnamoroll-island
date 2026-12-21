# Capturas da Ilha Cloudberry · 2.0.0

As imagens foram geradas com o Playwright no Chrome, sobre a versão de produção. A pasta principal mostra o percurso testado e a abertura sem internet; `cinematic/` inclui as telas de ajuda, apresentação, Diário, ajustes, diálogo e encerramento. As duas séries usam ângulos diferentes.

[Início](cinematic/01-title.png) · [Guia](cinematic/14-como-jogar.png) · [Campo do Café](cinematic/02-meadow.png) · [Lago](cinematic/03-glide.png) · [Cume](cinematic/21-finale.png)

## Captura reproduzível

```sh
npm run build
npm run test:e2e
npm run capture:cinematic
npm run standalone
npm run test:standalone
```

Os comandos usam Chrome instalado, contextos novos e a versão de produção. A prévia temporária encerra ao final. `CAPTURE_DIR` permite gerar uma passagem intermediária em uma pasta de evidências antes de substituir imagens finais. Não são usados modelos de imagem, montagem ou recursos remotos.

O teste E2E preserva os treze enquadramentos anteriores e acrescenta `14-mobile-landscape.png`. Verifica deslocamento, salto, flutuação, planar, nado, saída da água com gotas, diálogo, cinco coletas, festival, continuação, joystick, orientação e recarga sem internet. Os controles de diagnóstico só posicionam a câmera e o personagem; não concluem missões.

O roteiro cinematográfico escreve estes arquivos em `screenshots/cinematic/`:

| Arquivo | Conteúdo |
| --- | --- |
| `01-title.png` | Título, logo e protagonista voando |
| `02-meadow.png` | Campo do Café, Mocha e missão |
| `03-glide.png` | Orelhas abertas, corrente e lago |
| `04-swimming.png` | Nado na superfície |
| `05-underwater.png` | Câmera debaixo d’água |
| `06-waterfall.png` | Cachoeira, névoa e espuma |
| `07-grotto.png` | Cristais e feixes de luz |
| `08-root-wall.png` | Raiz de Canela |
| `09-festival.png` | Cume e amigos após o festival |
| `10-mobile-title.png` | Título em 390×844 |
| `11-mobile-play.png` | Aventura por toque em 390×844 |
| `12-pond-auto.png` | Lago na qualidade automática após adaptação |
| `13-pond-low.png` | Mesmo enquadramento na qualidade baixa |
| `14-como-jogar.png` | Guia compartilhado |
| `15-intro.png` | Primeiro cartão da história |
| `16-diario.png` | Missão e estado dos amigos |
| `17-ajustes.png` | Preferências |
| `18-dialogue.png` | Conversa com Mocha |
| `19-mobile-help.png` | Guia no celular |
| `20-mobile-landscape.png` | Aventura em 844×390 |
| `21-finale.png` | Você trouxe a luz de volta! |

`standalone-offline.png` é produzida pelo teste da versão HTML avulsa, aberta por `file:` com a internet desligada no contexto.

## Revisão visual

No celular, a câmera deixa espaço entre as orelhas, o texto e o botão Jogar. O guia mostra os comandos de toque antes do teclado em retrato. A segunda revisão separou os pés da nuvem e melhorou o contraste da cachoeira, a vegetação no topo e a iluminação das rochas. No café, o letreiro secundário que ficava encoberto foi removido. A cena do diálogo usa um ângulo lateral e espera a primeira frase terminar.

O teste de desempenho mede intervalos de `requestAnimationFrame` depois do aquecimento. O modo de toque usa a GPU do computador: não representa um iPhone físico.

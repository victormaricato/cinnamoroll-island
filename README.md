# Cinnamoroll e a Ilha Cloudberry · 2.0.0

As cinco Estrelas de Açúcar se perderam. Ajude Cinnamoroll e seus amigos a acender a lanterna do Festival das Estrelas! Uma aventura 3D acolhedora, com uma ilha para explorar no seu ritmo, orelhas que ajudam a voar e um café que sempre guarda um pãozinho quentinho.

**Feito por fãs · sem vínculo com a Sanrio.** Cinnamoroll e os amigos são personagens da Sanrio. O jogo preserva o elenco procedural, a ordem das missões e os controles das versões anteriores.

[Jogar no navegador](https://victormaricato.me/cinnamoroll-island/) · [Baixar para jogar sem internet](https://github.com/victormaricato/cinnamoroll-island/releases/download/v2.0.0/Cloudberry-Island.html) · [Ver capturas](screenshots/)

## Começar

Requer Node 20.19+ ou 22.12+ e npm. As dependências são instaladas apenas neste projeto.

```sh
npm ci
npm run dev
```

Para executar a versão de produção:

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

Abra o endereço local informado pelo Vite. A configuração `base: './'` permite servir `dist/` em uma subpasta. Nenhum comando publica o jogo.

## Como jogar

| Computador | Ação |
| --- | --- |
| WASD / setas | Andar em relação à câmera |
| Espaço | Pular; aperte outra vez no ar para flutuar |
| Segurar Shift | Planar com as orelhas, depois de conversar com Milk |
| E | Conversar, avançar uma fala, pegar uma estrela ou acender a lanterna |
| Arrastar o mouse | Girar a câmera |
| Roda do mouse | Aproximar ou afastar a câmera |
| Esc | Abrir ou fechar o Diário |

No celular, use o controle circular à esquerda para andar, arraste o cenário para girar a câmera e faça o gesto de pinça para aproximar ou afastar. Os botões **Pular**, **Planar** e **Falar** ficam à direita. Para planar, mantenha o botão pressionado. Toque na conversa ou em **Continuar** para revelar e avançar o texto. O jogo se adapta às posições vertical e horizontal e às áreas seguras da tela.

**Como jogar** está disponível no título, no Diário e no botão de ajuda durante a aventura. A primeira aventura apresenta cartões de história que você pode avançar ou pular. As dicas de controle são discretas e podem ser dispensadas.

Siga a bússola até seu próximo objetivo:

1. **Mocha · Campo do Café:** converse com o padeiro e explore o labirinto do jardim.
2. **Milk · Lago do Leite:** abra as orelhas, pegue a corrente de ar e plane até a nuvem. Se cair, nade até a margem e tente outra vez.
3. **Chiffon · Cachoeira Sussurro:** pule e flutue pelas pedras cor de pêssego atrás da água.
4. **Espresso · Gruta de Cristal:** siga a luz dos cristais.
5. **Cappuccino · Raiz de Canela:** suba pelos degraus em espiral e plane até a última nuvem dourada.

Leve as cinco estrelas à **Lanterna do Festival**, no **Cume**. Depois da celebração, escolha **Continuar explorando** para passear livremente. Se ficar preso, abra **Diário → Voltar ao último ponto seguro**. Recomeçar exige confirmação.

## Progresso e preferências

O progresso, a posição, as dicas já vistas e as preferências são salvos no próprio dispositivo. O jogo continua usando a chave `pip-cloudberry-v1`: partidas antigas permanecem compatíveis, com a mesma ordem de amigos, estrelas e desfecho. Partidas antigas não repetem a introdução. Dados inválidos são recusados; volumes e sensibilidade são limitados a valores seguros.

No Diário, você encontra a missão atual, as estrelas e o estado dos amigos. Em **Ajustes**, altere música, efeitos, qualidade, sensibilidade da câmera, inversão vertical, movimento reduzido e vibração quando disponível. O áudio sintetizado começa após uma interação; não depende de arquivos remotos. Se o navegador bloquear o armazenamento, você ainda pode jogar, mas o progresso daquela sessão pode não ser preservado.

## Jogo sem internet

Após uma primeira visita bem-sucedida, a versão de produção armazena o jogo, os ícones, as fontes e os avisos de licença para visitas sem internet. O manifesto usa escopo relativo. Cada compilação gera uma identidade de cache a partir do conteúdo e remove somente versões antigas do mesmo jogo e escopo. Não há contas, análise de uso nem recursos remotos durante o jogo.

Para gerar um arquivo independente:

```sh
npm run standalone
```

O comando recompila a produção e cria **`Cloudberry-Island.html`**, ignorado pelo Git. Abra esse arquivo diretamente no navegador, inclusive sem internet: JavaScript, estilos, fontes, ícones e licenças estão incorporados. Essa versão não registra serviço de cache nem carrega o manifesto. A persistência de partidas em endereços `file:` depende das permissões do navegador; a versão servida por HTTP local oferece um comportamento mais previsível.

## Organização

| Arquivo | Responsabilidade |
| --- | --- |
| `src/main.js` | Ciclo do jogo e integração dos sistemas |
| `src/world.js`, `terrain.js` | Cenário, colisões, plataformas, relevo e agrupamento de geometria |
| `src/water.js`, `stream.js`, `grass.js` | Água, cachoeira, corredeiras e vegetação |
| `src/graphics.js`, `quality.js`, `atmosphere.js`, `trails.js` | Composição cinematográfica, qualidade adaptativa e efeitos |
| `src/art.js`, `character.js` | Geometria procedural, Cinnamoroll e os cinco amigos |
| `src/physics.js`, `camera.js` | Movimento, salto, flutuação, planar e câmera |
| `src/quests.js` | História, regras de progressão e leitura defensiva das partidas |
| `src/dialogue.js`, `ui.js`, `input.js` | Conversas, interface, teclado e toque |
| `src/menus.js`, `experience.js`, `portraits.js`, `loading.js` | Menus acessíveis, introdução, dicas, retratos e carregamento |
| `src/audio.js` | Música e efeitos sintetizados com WebAudio |
| `scripts/icons.mjs` | Ícones ilustrados em 180, 512 e 1024 pixels |
| `scripts/cache.mjs` | Cache de produção com atualização por conteúdo |
| `scripts/standalone.mjs` | Geração do arquivo HTML independente |

## Verificação

**Verificação da versão 2.0.0:** 87 testes unitários passaram. No Chrome, o Playwright percorreu as cinco missões até o festival, abriu o guia e o Diário, mudou ajustes, retomou uma partida e testou os controles em retrato e paisagem. O HTML independente iniciou sem internet e sem buscar recursos externos. Uma partida da versão 1.2 com duas estrelas foi retomada na missão de Chiffon. Consulte [as capturas da versão](screenshots/README.md) e as limitações da emulação abaixo.

```sh
npm test
npm run format:check
npm run build
npm run test:e2e
npm run test:cinematic
npm run standalone
npm run test:standalone
```

Os testes de navegador usam o **Google Chrome já instalado**, via Playwright com `channel: 'chrome'`, em contextos temporários novos. Não baixam outro navegador nem acessam perfis pessoais. O teste de ponta a ponta inicia a prévia de produção em `127.0.0.1:4173` e encerra o navegador e o servidor ao terminar.

A cobertura preserva as verificações de movimento, salto, flutuação, planar desbloqueado, nado, saída da água, diálogo, cinco coletas reais, desfecho, salvamento, continuação, controle por toque, orientação horizontal e recarga sem internet. As verificações de 2.0 acrescentam localização, introdução, ajuda, Diário, preferências, fontes locais e compatibilidade das partidas. Falhas de console e requisições externas são tratadas como falhas; emulação por toque não equivale a desempenho medido em um celular físico.

Para repetir capturas e medições (os comandos iniciam uma prévia de produção temporária):

```sh
npm run build
npm run test:cinematic
npm run capture:cinematic
npm run benchmark
```

`GAME_URL` substitui o endereço local; `CAPTURE_DIR` e `BENCHMARK_OUTPUT` substituem os destinos das evidências. Os diretórios de saída são criados automaticamente. A medição usa intervalos reais de `requestAnimationFrame`, após aquecimento. As capturas de produção ficam em `screenshots/`. Consulte as evidências da execução atual antes de interpretar metas de 60 quadros/s no computador ou 30 quadros/s no celular como resultados medidos.

## Ferramentas locais de diagnóstico

Somente com `?debug=1` em um endereço de retorno local ficam disponíveis:

```js
window.__game.getState();
window.__game.teleport(window.__game.waypoint('npc', 0));
window.__game.teleport(window.__game.waypoint('star', 0));
window.__game.waypoint('pond'); // também updraft, root, lantern
window.__game.setView(0.5, 0.35, 12);
window.__game.setView(0, 0.2, 9, { x: 1.5, y: 0, z: -0.75 });
window.__game.face(0.1);
window.__game.getPresentation();
window.__game.getGraphics();
window.__game.pixels();
```

O teletransporte move Cinnamoroll sem completar missões ou fabricar progresso. Os testes continuam usando os comandos reais de interação. A API não é exposta no jogo normal nem em endereços externos. A tecla **G** abre o ajuste gráfico local com sol, exposição, brilho, névoa, ondas, vegetação e profundidade de campo. As setas operam os controles focados.

## Direção visual e limites

A ilha combina céu procedural, luz suave, relevo em camadas, sombras de nuvens, árvores, vegetação animada e água estilizada. O Cume e o festival tingem a mesma cena de lavanda e rosa. O texto usa **Fredoka** nos títulos e **Nunito** no corpo, com variantes latinas locais de pesos 500 a 700 e acentos brasileiros.

| Recurso | Baixa | Alta | Ultra |
| --- | --- | --- | --- |
| Limite de densidade, computador / toque | 1 / 1 | 1,5 / 1,5 | 2 / 1,5 |
| Escala interna | 85% | 100% | 100% |
| Amostras de suavização | 0 | 2 | 4 |
| Mapa de sombras | 1024² | 2048² | 2048² |
| Atualização máxima das sombras | 10 Hz | 20 Hz | 30 Hz |
| Reflexos e refração | Desativados | 384², até 5 Hz | 512², até 7 Hz |
| Profundidade de campo | Desativada | Desativada | Suave, centrada no personagem |

**Automática** começa com orçamento reduzido em telas de toque ou GPUs conhecidas como fracas e se adapta a quedas sustentadas de desempenho. As colisões são simplificadas. Reflexos usam frequência reduzida; água, feixes de luz e nuvens são estilizados, sem traçado volumétrico de raios. Ultra custa mais GPU. Números de emulação no Mac não comprovam desempenho de Safari em um iPhone real. O Vite pode emitir seu aviso informativo para o pacote Three.js acima de 500 kB sem impedir a compilação.

## Créditos e licenças

Cinnamoroll, Mocha, Milk, Chiffon, Espresso e Cappuccino pertencem à Sanrio. Esta é uma adaptação de fãs, sem afiliação, patrocínio ou endosso da Sanrio. O elenco 3D é procedural. As referências fornecidas pelo usuário orientam sua adaptação visual; não são buscadas imagens remotas. A ilha, a história, o código, a arte procedural e a música sintetizada foram criados para este projeto.

- **Three.js:** licença MIT, preservada em `public/THREE-LICENSE.txt`.
- **Fredoka:** licença SIL Open Font License 1.1, em `public/licenses/FREDOKA-LICENSE.txt`.
- **Nunito:** licença SIL Open Font License 1.1, em `public/licenses/NUNITO-LICENSE.txt`.
- **Vite, Playwright, pngjs e Prettier:** ferramentas de desenvolvimento sob suas respectivas licenças abertas.

Os avisos das bibliotecas de execução e fontes acompanham a produção e o arquivo HTML independente. A cópia consolidada fica em `public/THIRD_PARTY_NOTICES.txt` e pode ser aberta nos Créditos.

O teste `test:standalone` exige o arquivo gerado por `npm run standalone`. Primeiro verifica os textos UTF-8 do JavaScript, as seis fontes latinas, o tamanho comprimido e o comportamento de instalação, atualização e leitura sem internet do cache. Depois abre o arquivo por `file:` em um contexto novo do Chrome sem internet, passa pela introdução e confirma a missão na tela, sem recursos externos. `CAPTURE_DIR` permite escolher o diretório da captura `standalone-offline.png`.
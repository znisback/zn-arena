# ZN ARENA — Island Survival

Protótipo de ação arcade top-down para desktop e celular, atualizado com uma ilha 4K de mundo aberto, visual mais detalhado e personagem principal inspirado no visual cinematográfico de Al Pacino em *Scarface* (terno escuro risca-de-giz, camisa clara e cabelo penteado). É uma homenagem visual estilizada, não uma reprodução oficial do ator ou do filme.

## O que mudou nesta versão
- **Mapa:** ilha costeira 4096 × 4096 com cidade, estradas, porto, praia, montanhas, mata, complexo industrial e áreas residenciais.
- **Texturas:** mapa de terreno 4K, mapa normal derivado e mapa de rugosidade para evolução futura de iluminação/material.
- **Personagem:** silhueta humana com terno risca-de-giz, camisa, gravata, lenço vermelho, cabelo escuro e blaster; animação/rotação acompanha a mira.
- **Bots:** 18 NPCs, perseguição, movimento lateral, recuo em curta distância, barra de energia e projéteis com rastros.
- **Combate:** impacto, partículas, tremor de câmera, invulnerabilidade breve após dano, núcleos de energia e áudio procedural.
- **Correções:** delta time limitado, movimento diagonal normalizado, limites do mapa, limpeza de entradas ao perder foco, controles de toque separados e disparo sem depender de cliques presos.
- **Interface:** minimapa atualizado com o mapa real, HUD responsivo e controles móveis.

## Controles
- **PC:** WASD/setas para mover; mouse para mirar; segure o botão esquerdo para disparar.
- **Celular:** joystick à esquerda; botão roxo de disparo à direita; toque na arena para apontar.

## Executar
Abra `index.html` em um navegador moderno ou sirva a pasta com um servidor estático. Todos os caminhos de assets são relativos.

## GitHub Pages
O workflow `.github/workflows/pages.yml` publica a raiz do projeto quando houver push na branch `main`. Em **Settings → Pages**, escolha **GitHub Actions** como origem de publicação. URL esperada: https://znisback.github.io/zn-arena/

## Conteúdo e tamanho
Os arquivos de textura de alta resolução são recursos reais usados pelo mapa; não são arquivos de preenchimento. O pacote fica dentro do limite solicitado de 20 MB a 500 MB.

Jogo fictício com combate arcade e efeitos não realistas.

## Lobby v1.3
- Lobby cinematográfico com arte original de ilha tropical.
- Perfil ZN, moeda fictícia, navegação de personagem/cofre/loja.
- Painel de modo Clássico Solo e botão **INICIAR PARTIDA**.
- Ao terminar a partida, botão para retornar ao lobby.

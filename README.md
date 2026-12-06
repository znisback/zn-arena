# ZN ARENA — build web 3D com assets integrados

Projeto de Battle Royale single-player para navegador, construído com Three.js e módulos ES. Esta build acrescenta assets 3D em GLB, mapas PBR de alta resolução, animação procedural articulada e efeitos sonoros locais ao protótipo anterior.

## Executar localmente

1. Extraia o ZIP mantendo a estrutura de pastas.
2. Abra um terminal dentro da pasta do projeto.
3. Execute `python -m http.server 8000`.
4. Abra `http://localhost:8000` no navegador.

É necessário acesso à internet para carregar Three.js e GLTFLoader pelo CDN jsDelivr. Os modelos, texturas e sons do jogo estão incluídos localmente no pacote.

## Assets incluídos

### Modelos 3D (GLB)
- `assets/models/protagonist.glb` — personagem original em estilo crime/action, com peças e pivôs nomeados para braços, cotovelos, pernas e joelhos.
- `assets/models/assault_rifle.glb` — rifle modular de jogo, com corpo, cano, carregador, coronha, trilhos e mira.
- `assets/models/supply_crate.glb` — caixa de suprimentos usada nos pontos de loot.

O protagonista é um modelo original procedural, não um escaneamento, uma reprodução facial fiel de Al Pacino ou um modelo comercial AAA. Os pivôs do GLB são animados pelo código do jogo.

### Texturas PBR
- Grama: albedo 4096×4096 (4K), normal e roughness.
- Concreto, asfalto, tecido/linho e pele: mapas albedo, normal e roughness em 2048×2048 (2K).
- Em telas estreitas, os mapas são reduzidos em memória para 1024 px para diminuir o uso de GPU; os arquivos de alta resolução continuam incluídos no pacote.
- Os mapas são procedurais, criados especificamente para este projeto; não são fotografias escaneadas de materiais reais.

### Áudio local
- `rifle_shot.wav` — disparo.
- `reload.wav` — manipulação/recarga.
- `footstep.wav` — passos.
- `pickup.wav` — coleta.
- `island_ambience.wav` — ambiente externo em loop.

### Animação implementada
- Idle com movimento sutil.
- Caminhada/corrida e sprint com ciclos de pernas e joelhos.
- Pose de mira/arma, recuo ao disparar e pose de recarga.
- Os bots usam o mesmo rig articulado com variação de cor e ciclo de corrida.

As animações são procedurais, executadas nos pivôs do modelo. Não são motion capture, nem clips de animação AAA comprados/licenciados.

## Controles

**PC:** WASD/setas para mover, Shift para correr, Espaço para pular, mouse para câmera, clique esquerdo para disparar, R para recarregar, E para coletar e Escape para pausar.

**Celular:** joystick esquerdo, arraste a área do jogo para girar a câmera, FIRE para disparar, ↑ para pular e R para recarregar.

## Estado e limitações conhecidas

- Inclui cenário procedural, HUD, minimapa, zona segura, loot, personagem GLB, arma GLB, caixas GLB, PBR, áudio e animação procedural.
- A partida é local, com bots controlados por lógica simples. Não há multiplayer online, matchmaking, servidores ou sincronização de rede.
- Os bots não usam pathfinding navmesh profissional.
- A física, balística e colisão ainda são simplificadas; edifícios possuem interiores básicos, não ambientes arquitetônicos completos.
- Não é uma produção AAA pronta para lançamento. É uma build substancialmente mais completa, com assets reais incluídos, mas ainda precisa de testes de gameplay em dispositivos físicos, otimização e polimento.
- O motor Three.js e o GLTFLoader são carregados por CDN; não são duplicados dentro do ZIP.

## Estrutura

```text
index.html
css/style.css
js/main.js
assets/
  models/       # modelos GLB
  textures/     # mapas PBR albedo, normal e roughness
  audio/        # efeitos e ambiente WAV
 tools/
  build_assets.py  # script para regenerar assets procedurais
```

See [ASSET_MANIFEST.md](ASSET_MANIFEST.md) for the included asset inventory. To regenerate the procedural assets, install Python packages `numpy`, `Pillow` and `trimesh`, then run `python tools/build_assets.py`.

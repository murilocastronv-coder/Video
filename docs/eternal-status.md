# Eternal Monsters Online — roteiro e estado
## O que já existe nesta preparação
- Motor web e dados de aventura separados dos outros jogos do Murilo Arts.
- Vale das Origens inicial: aldeia, praça, ponte, rio, trilhas e cinco encontros selvagens.
- Escolha entre Pyrax, Aquaryn, Sylvor, Voltari e Nocthyr; movimentação, câmera e controles para toque.
- Controle móvel analógico com captura de ponteiro, ações independentes com o segundo dedo, tela cheia nativa com alternativa de viewport para WebViews, rotação de câmera, zoom e qualidade gráfica sem mudança dos saves existentes.
- Treinador e Élia têm geometria facial, cabelo modelado, roupas e acessórios em 3D; Pyrax tem detalhes próprios de felino. A vista frontal aciona câmera próxima, sem alterar posição, captura ou diálogo.
- Episódio 1: O Primeiro Vínculo, com dois ramos secundários. Textos em PT-BR, EN, FR e ES. Os capítulos e temporadas posteriores são planejamento, não conteúdo liberado.
- Captura por ações de leitura e vínculo. No modo convidado, progresso restrito ao dispositivo e separado das contas.
- API de perfil, coordenadas, captura e presença opcional com validação no servidor e armazenamento PostgreSQL. Presença inicial por consulta periódica, não substitui multiplayer MMORPG em tempo real. Nenhum jogador sintético é contado.
- A galeria lista a prévia solo jogável em PT-BR, EN, FR e ES, com crédito oficial de Murilo Arts. Em modo convidado, nenhum acesso à API restrita é feito e o progresso não sai do navegador. A rota e os recursos de prévia continuam fora do sitemap; ETERNAL_PREVIEW=off desliga a prévia e remove o card.
- Fase 2 iniciada em acesso administrativo: expedições de três tipos com ouro, XP e materiais; inventário persistente separado dos outros jogos; acúmulo por blocos de 5 min com limite de 24 h. Sem dependência do relógio do aparelho. A transação por conta impede duas coletas do mesmo identificador, inclusive após nova expedição. XP guardado não equivale a treinamento ou nível implementado.
- Verificação de API com dois clientes HTTP e PGlite: isolamento entre contas, expiração da presença, captura única, versão antiga de perfil preservada, coleta simultânea/reenvio, limite de 24 h e exclusão em cascata. Executar a suíte com @electric-sql/pglite no NODE_PATH: node --test testes/eternal.test.cjs.

## Campanha solo jogável
- 30 mapas 3D com topografia e cenários próprios gerados a partir de perfis de região, com cenas, objetivos e recompensas em PT-BR, EN, FR e ES. A história começa no Vale com Élia e segue até o epílogo. Não são os 200 episódios cinematográficos da especificação.
- Encontros por proximidade ou interação com as criaturas do caminho: combate solo por turnos com ataque, poder, defesa com contra-ataque e recuperação; inimigos anunciam a próxima ação. As cinco criaturas capturáveis também podem entrar na equipe ativa.
- Modo automático: percorre objetivos por caminhos caminháveis, conclui o primeiro diálogo, escolhe ações de combate, captura espécies ainda não coletadas e avança ao próximo mapa. Para se não encontrar trajeto ou após derrotas repetidas; pode ser pausado a qualquer momento. Não roda com o navegador fechado.
- Trilhas originais sintetizadas por região e batalha, com efeitos de golpe, salto, captura e resultado; ativação explícita. Diálogos e comandos de combate ficam na tela cheia.
- O progresso de campanha, criaturas e recompensas solo é local a este navegador. Ele não modifica perfis online, moedas de outros jogos nem os recursos das expedições de servidor.
- QA reproduzível: `node --test testes/eternal-combat.test.cjs`; `node testes/eternal-campaign.cjs` com dependências opcionais de Chromium/Playwright.

## Fases e critérios de aceite
| Fase | Entrega | Critério de aceite |
|---|---|---|
| 1 | Motor 3D, primeira aldeia, movimento, cinco iniciais, primeira captura | Pessoa escolhe inicial, encontra NPC e captura criatura em aparelho compatível; navegação por toque e teclado; API rejeita captura de outro jogador e duplicação |
| 2 | Combate 3D manual/automático, evolução, treinamento, inventário, expedições e idle | Regras autoritativas; servidor concede no máximo 24 horas offline por intervalo, uma vez, com registro de transação; sincronização entre dispositivos testada |
| 3 | Sessões em tempo real, grupos, amigos, canais moderados e PvP inicial | Vários clientes reais, reconexão, latência observada, denúncia/bloqueio, controle de mensagens e autorizações |
| 4 | Guildas, economia, fazenda, leilões, raids e eventos | Operações atômicas e idempotentes, economia auditável, filas de eventos e carga testada; nenhum pagamento real nesta fase |
| 5 | 20 regiões, 500 criaturas com modelos originais, 200 episódios escritos e jogáveis | Auditoria por região, criatura e episódio; nada contado como concluído só por possuir ID, nome, textura repetida ou sinopse |
| 6 | Loja cosmética, painel, áudio, idiomas e otimização | Autorizações por função, métricas baseadas em eventos reais, requisitos das lojas verificados antes de habilitar compras e performance medida em dispositivos |
| 7 | Integração e lançamento público | Teste de migração e rollback, backup restaurado, rotas privadas revisadas, compatibilidade Android/iPhone e orçamento de infraestrutura aprovado |

## Não concluído / não alegar como entregue
- Combate multiplayer em tempo real, opções ×1/×2/×4, evoluções, genética, clima completo, montarias, personalização detalhada e treinamento por nível e sincronização testada em dispositivos físicos.
- MMO em tempo real, PvP, guildas, leilões, economia, raids grandes, fazenda, temporadas, loja e painel.
- Faltam 199 episódios além do início jogável. A meta de 500 espécies só conta espécies com modelos originais e atributos completos; nomes de encontros e variações não equivalem a espécies prontas.
- A meta de 60 FPS e o desempenho no iPhone/Android físico não são garantidos sem medições locais.
- Redis, CDN especializada, serviços externos para loja e gastos devem ser avaliados mais tarde; nenhuma contratação foi feita.

### Combate 3D cinematográfico
- A prévia solo agora usa uma arena 3D em tela inteira para o encontro, com os próprios modelos das criaturas. A interface de comandos não cobre a ação em retrato nem em paisagem.
- Ataques de contato têm preparação, investida, impacto e recuo. Poderes usam efeitos por elemento (fogo, água, natureza, eletricidade e sombra); defesa, cura e finalizações têm animações distintas.
- As duas criaturas agem na ordem dos eventos do combate. Vida e som mudam no impacto. Os comandos não repetem um turno em andamento; o modo automático espera a animação e segue usando a mesma estratégia e as mesmas recompensas.
- Não altera o save, os mapas, a lógica de dano ou a disponibilidade do multiplayer. Efeitos e movimento de câmera são reduzidos com a preferência de acessibilidade.

# Eternal Monsters Online — roteiro e estado
## O que já existe nesta preparação
- Motor web e dados de aventura separados dos outros jogos do Murilo Arts.
- Vale das Origens inicial: aldeia, praça, ponte, rio, trilhas e cinco encontros selvagens.
- Escolha entre Pyrax, Aquaryn, Sylvor, Voltari e Nocthyr; movimentação, câmera e controles para toque.
- Episódio 1: O Primeiro Vínculo, com dois ramos secundários. Textos em PT-BR, EN, FR e ES. Os capítulos e temporadas posteriores são planejamento, não conteúdo liberado.
- Captura por ações de leitura e vínculo. No modo convidado, progresso restrito ao dispositivo e separado das contas.
- API de perfil, coordenadas, captura e presença opcional com validação no servidor e armazenamento PostgreSQL. Presença inicial por consulta periódica, não substitui multiplayer MMORPG em tempo real. Nenhum jogador sintético é contado.
- Prévia de acesso restrito: exige sessão administrativa no site; pode ser executada localmente em loopback. Nenhuma ficha de catálogo, indexação ou partida pública foi habilitada.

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
- Combate estratégico em tempo real, opções ×1/×2/×4, evoluções, genética, clima completo, montarias, personalização detalhada e recompensas offline no servidor.
- MMO em tempo real, PvP, guildas, leilões, economia, raids grandes, fazenda, temporadas, loja e painel.
- Faltam 199 episódios além do início jogável. A meta de 500 espécies só conta espécies com modelos originais e atributos completos; nomes de encontros e variações não equivalem a espécies prontas.
- A meta de 60 FPS e o desempenho no iPhone/Android físico não são garantidos sem medições locais.
- Redis, CDN especializada, serviços externos para loja e gastos devem ser avaliados mais tarde; nenhuma contratação foi feita.

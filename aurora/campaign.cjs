'use strict'
// Each row contains a scene, the task that resolves it and its aftermath.
const acts=['A cadeira vazia','O arquivo de sal','A cidade de baixo','O preço da manhã','O último toque']
const chapters=[]
function chapter(title,story,kind,target,after,options=[]){
 const n=chapters.length
 chapters.push({title,story,kind,target,after,options,act:Math.floor(n/6),gold:kind==='boss'?120:25+n*2,xp:kind==='boss'?130:35+n*2})
}
chapter('Uma tigela a mais',
'Mira põe três tigelas na mesa. Vocês são dois. Ela olha a terceira, dá uma risada curta e a guarda. Lumiri salta do seu colo, derruba o armário e traz a tigela de volta entre os dentes. No fundo da louça alguém riscou uma palavra.\n“Lia”, você lê. Mira deixa cair a colher.\nAo longe, o sino da vila toca debaixo da água.',
'visit',[0,0],'Na praça há um par de botas pequenas, ainda quentes. No bolso de uma delas, um bilhete com a sua letra. “Se eu esquecer outra vez, procure Florim.”')
chapter('A menina dos telhados',
'Florim vive entre as telhas da padaria. Nunca aceitou comida da sua mão. Hoje desce correndo, empurra uma fita amarela contra seu peito e espera.\nMira toca o tecido. “Eu costurei isso. Lembro até de furar o dedo. Para quem foi?”',
'bond',1,'No instante do vínculo, você vê uma menina de fita amarela subir no telhado. Ela grita “Último a chegar lava as tigelas!” e você reconhece, pela primeira vez em anos, a voz da sua irmã.')
chapter('O padeiro sem sombra',
'Bento fez cento e doze pães. A vila tem cento e onze habitantes. Ele conta os nomes nos dedos até que as mãos tremem. O forno cospe uma criatura coberta de carvão.\n“Não machuque o bichinho. Desde ontem ele tenta me mostrar uma coisa nas brasas.”',
'fight',2,'Das cinzas sai uma placa de metal com cento e doze riscos. O último está se apagando. Brasejo sopra a fuligem e mostra o selo do Eclipse Negro.')
chapter('A corda cortada',
'A torre do norte está vazia. O velho sineiro Ivo mora lá desde a enchente. Ele diz que cortou a corda no enterro da própria filha.\n“Então quem toca o sino?”\nIvo segura o seu pulso e conta as batidas. “Por enquanto, você.”',
'visit',[0,-15],'O bronze da torre vibra junto ao seu coração. Há um alçapão sob a corda. Lá embaixo, uma voz pede que você não conte a Mira.')
chapter('Testemunha',
'Ivo admite que o sino levou Lia. Revelar a verdade pode devolver a memória de Mira, mas cada lembrança devolvida traz também a dor do último dia.\nMira está do outro lado da porta. “Sei que estão falando de mim. Deixem que eu escolha o que consigo suportar.”',
'choice',null,'Ao longe, uma luz se acende no fundo do poço.',[
 ['Mostrar a fita a Mira','Mira chora muito. Depois enrola a fita no pulso e promete descer com você.','Mira guarda a fita'],
 ['Guardar a fita por enquanto','Você esconde a fita. Mira percebe. Naquela noite ela vai sozinha ao arquivo de Bento.','Mira busca suas próprias respostas']])
chapter('O cão do poço',
'O guarda do Eclipse deixou um selo no poço. Uma sombra late com dezenas de vozes humanas. Lumiri se coloca entre você e as presas. Em cada reflexo da água, a vila aparece um pouco mais vazia.\nIvo grita da torre. “Quebre a coleira, não o coração!”',
'boss',8,'A coleira se parte. Vesper se encolhe e cospe uma chave branca. A água baixa até revelar uma escada de pedra e uma placa. “Arquivo Municipal de Aurora. Entrada de funcionários.”')
chapter('Livros que respiram',
'Na escada, você encontra prateleiras cheias de conchas. Cada uma guarda o som de uma casa inteira. Em uma delas, alguém assobia enquanto varre. Em outra, uma criança ensaia a palavra mãe.\nA arquivista Nara reconhece sua chave. “Devoluções no balcão sul.”',
'visit',[0,15],'O balcão tem uma ficha em seu nome, assinada sete vezes. A última assinatura é de amanhã.')
chapter('A senha da chuva',
'Nara desliza um xilofone de vidro pelo balcão. “Lia deixou uma senha. Toque a ordem em que a chuva visita a vila.”\nVocê ouve três sons na concha da padaria. Primeiro as gotas nas telhas. Depois a bica enchendo o balde. Por fim, uma bota salta na poça.',
'riddle',1,'O vidro se abre. Lá dentro há uma gravação de Lia. “Se encontrou isto, você chegou mais longe que da última vez.”',['Balde · Telha · Poça','Telha · Balde · Poça','Poça · Telha · Balde'])
chapter('Sementes de ontem',
'Musgote brota onde alguém enterra uma promessa. Uma colônia cobriu o livro de saídas com raízes tão grossas quanto seu braço. Nara entrega uma pá e Lumiri devolve a pá a ela.\n“Está bem”, ela suspira. “Peça por favor.”',
'bond',3,'Musgote retira as raízes. No livro aparecem sete datas iguais, riscadas com força. Em todas elas, você levou sua irmã até a barragem e voltou sem ela.')
chapter('O capitão do Eclipse',
'Um homem de uniforme preto bloqueia a passagem. Ivo o chama de capitão Cael. A insígnia dele é igual à placa do forno.\n“É a oitava vez que você vem aqui com essa cara de herói. Antes de me julgar, veja o que acontece quando devolvemos um nome.”\nEle solta Faísca sobre a comporta.',
'fight',6,'A corrente falha por um segundo. Todos na praça gritam “Lia!” ao mesmo tempo. A água sobe até o primeiro andar das casas. Quando o nome desaparece, o chão volta a secar.')
chapter('Uma pergunta para Nara',
'A antiga barragem se rompeu treze anos atrás. O Eclipse criou um dique de memórias. Toda manhã uma lembrança alimenta as máquinas e a mesma tarde recomeça. Só os Eternais sentem o tempo passar.\nNara permite retirar uma única concha. A outra ficará segurando a água.',
'choice',null,'A concha escolhida cabe na palma da mão.',[
 ['Ouvir o último dia de Lia','“Quero que você viva até ficar bem velho”, Lia sussurra. Ao fundo, alguém martela madeira.','A voz de Lia'],
 ['Ouvir a primeira noite de Cael','Cael canta uma canção de ninar. Sua filha pergunta se o céu também alaga. É a voz que você ouviu no alçapão.','A canção de Cael']])
chapter('A maré de vidro',
'Miral aprisionou o rio em milhares de lascas de cristal. Cada lasca reflete uma tentativa anterior de resgate. Na última, você está prestes a quebrar a máquina, mas volta atrás ao ver Mira dormindo.\n“Desta vez”, diz Nara, “leve alguém com você.”',
'boss',7,'O cristal se desfaz em neve morna. Uma cidade inteira surge invertida sob a praça. No cais, Lia bate um martelo contra o casco de um barco.')
chapter('O outro lado da rua',
'Lia tem cabelos grisalhos. A fita amarela ainda prende a franja, remendada com linha de pescar.\n“Você não cresceu nada”, ela diz.\nO abraço demora. Lumiri se aninha entre os dois. Lia explica que na cidade de baixo cada repetição custou anos. Ela passou todos eles construindo uma frota.',
'visit',[-9,15],'Sob a lona do estaleiro há cento e onze lugares. Você conta duas vezes. Falta exatamente um.')
chapter('O passageiro de gelo',
'O carpinteiro Téo ficou preso na correnteza quando tentou medir o canal. Frísio o protege dentro de uma bolha de gelo. Para abri-la, ele precisa confiar em outra pessoa.\n“Diga a ele que a mãe dele ainda assobia quando varre”, pede Lia.',
'bond',5,'Téo abre os olhos e termina de assobiar a melodia. Ele desenha no gelo um desvio do rio que só fica descoberto durante três badaladas.')
chapter('Os três arcos',
'Téo traça três arcos no chão. Um tem um peixe, outro uma lua e o último um barco. “O peixe atravessa depois da lua. O barco passa antes dos outros dois. Erre e a água nos empurra de volta.”\nLumiri já está na proa.',
'riddle',2,'A corrente leva a canoa por baixo do arquivo. Entre os pilares, você encontra uma criança escondida sob um casaco do Eclipse.',['Lua · Barco · Peixe','Peixe · Lua · Barco','Barco · Lua · Peixe'])
chapter('A voz sob a torre',
'A menina se apresenta como Sol. Ela é filha de Cael e neta de Ivo. Na primeira enchente, o sineiro enterrou um caixão vazio. Sol sobreviveu na cidade de baixo, protegida por Pluvia.\n“Meu pai continua me procurando lá em cima. Por favor, faça a chuva parar para ele me ouvir.”',
'fight',4,'A chuva afina. Sol chama pelo pai através do cano de cobre. Do outro lado, um copo se quebra.')
chapter('O lugar que falta',
'Lia mostra a planta do dique. Enquanto todos embarcam, alguém precisa manter aberta a válvula do lado de fora. Ela já decidiu ficar.\n“Você sempre volta no tempo quando me perde. Eu preciso que, por uma vez, você me escute.”\nVocê olha o barco e depois o pequeno Lumiri.',
'choice',null,'Téo começa a trabalhar antes que o sino volte a tocar.',[
 ['Construir um leme de emergência','Vocês usam o telhado da casa da família para fazer o leme. Não haverá casa para a qual voltar.','Leme de madeira'],
 ['Costurar uma vela de resgate','Os moradores cortam suas redes de pesca e costuram uma vela capaz de recolher quem estiver na água.','Vela de resgate']])
chapter('A fome do rio',
'Entre os pilares da barragem, uma criatura coberta de sal tenta engolir os barcos. Lia reconhece o velho protetor do rio, enlouquecido pelo som repetido do sino.\n“Há treze anos ele escuta a mesma nota sem conseguir dormir.”',
'boss',4,'O protetor fecha os olhos. O silêncio dura o suficiente para Sol ouvir o pai dizer seu nome. Em seguida o Eclipse fecha todas as saídas.')
chapter('Ordem de evacuação',
'Cael corre até a praça com os sapatos encharcados. Quer desligar o mecanismo agora, sem esperar pelos barcos. Os oficiais se recusam. O dique passou anos guardando as mesmas ordens, e agora as repete mesmo sem comandante.\n“Leve meu distintivo à guarita”, ele pede.',
'visit',[12,14],'Na guarita você encontra uma lista de moradores autorizados a sair. Só há um nome. É o seu.')
chapter('O autor da máquina',
'Uma projeção surge no metal do distintivo. É você, de uniforme preto, explicando o projeto a Cael.\n“Se a evacuação falhar, reinicio o dia. Guarde minhas lembranças em Lumiri. Eu assumo a responsabilidade.”\nUm duplo de luz protege o fim da gravação.',
'fight',0,'O duplo se desfaz. A sua voz termina a frase. “Depois da sétima tentativa, destruam a chave, mesmo que eu peça para continuar.”')
chapter('Duas mãos no bronze',
'No painel há três alavancas. Na sua letra, uma regra. “A água entra antes de o sino tocar. A porta abre somente depois do sino.”\nCael estende a mão. “Eu devia ter impedido você na primeira manhã. Ainda posso ajudar na última.”',
'riddle',0,'Uma porta se abre no céu da cidade de baixo. Os barcos começam a subir como bolhas. Um deles traz uma placa com o nome de Sol.',['Água · Sino · Porta','Sino · Água · Porta','Porta · Sino · Água'])
chapter('O animal que sabia',
'Lumiri abre a boca e fala com a sua voz. “Eu não quero esquecer vocês.” São as palavras que você disse sete vezes diante do dique. Cada reinício apagou uma parte da memória dele.\nMira se ajoelha. “Ele tem o direito de guardar pelo menos uma lembrança só dele.”',
'choice',null,'O pequeno Eterno encosta a testa na sua. Pela primeira vez ele escolhe uma lembrança sem receber ordens.',[
 ['Oferecer a tarde no telhado','Lumiri guarda o vento, o cheiro do pão e a risada de Lia. Sua voz fica livre para cantar.','A tarde no telhado'],
 ['Oferecer nosso primeiro encontro','Ele guarda o calor das suas mãos na noite em que saiu do ovo. Suas nadadeiras voltam a brilhar.','A noite do nascimento']])
chapter('A última patrulha',
'Os autômatos da guarda arrancam o chão da ponte. Um deles carrega no peito uma pequena floresta de raízes vivas. É a ordem que você deixou há treze anos, escrita na língua das sementes.\n“Proteja a vila a qualquer custo.”',
'fight',3,'Musgote desfaz a ordem e planta uma raiz em cada margem. A ponte segura. As primeiras famílias passam carregando as camas dos doentes.')
chapter('O Eclipse Negro',
'No centro da casa das máquinas, o Eclipse tomou a forma de um sol escuro. Cada raio termina no pulso de um morador. Ivo ergue a tesoura com que cortou a corda do sino.\n“Abra um espaço para mim. Desta vez vou cortar o fio certo.”',
'boss',6,'O último fio estala. Ivo cai de joelhos, e Sol o segura. O relógio da praça avança um minuto. O povo comemora até ouvir o primeiro golpe da enchente contra as muralhas.')
chapter('Cento e doze',
'Bento distribui os pães nos barcos e sobra um. Lia está na válvula, como prometeu. Mira toma o pão das mãos dele e corre até o cais.\n“Passei uma vida pondo uma tigela a mais na mesa. Hoje não vou deixar ninguém para trás.”',
'visit',[0,17],'Os barcos deixam a praça. Você vê o rosto de Lia através da espuma. Ela aponta para o castelo de água onde dorme Dracora.')
chapter('O pacto do dragão',
'Dracora abre um olho dourado. “Quando a aldeia foi fundada, prometeu deixar o rio mudar de caminho. Vocês ergueram um muro no lugar da promessa.”\nEle pede uma prova de que os guardiões ainda sabem cuidar de criaturas livres. Vesper aguarda no portão.',
'bond',8,'Vesper traz a coleira quebrada do poço e a deixa aos pés de Dracora. O dragão baixa a cabeça para que você suba.')
chapter('Sem volta',
'Do alto, você vê uma oitava manhã se formando no céu. É uma cópia perfeita da vila, até a tigela no armário. O mecanismo tem uma última reserva e conhece exatamente a sua fraqueza.\nA sombra da sua irmã acena do telhado. “Só mais uma vez?”',
'fight',7,'O telhado de cristal racha. Você se despede da criança que Lia foi e procura a mulher que ela se tornou. Lá embaixo, ela ainda segura a válvula.')
chapter('A chave branca',
'Para romper o ciclo é preciso dar ao sino um último destino. Fundir a chave no bronze faz dele um farol. Jogá-la no rio liberta todas as vozes acumuladas. Nenhum dos caminhos permite voltar no tempo.\nLumiri espera sua decisão.',
'choice',null,'A chave branca desaparece. O relógio marca pela primeira vez a hora seguinte.',[
 ['Erguer um farol','O sino se enche de luz. Barcos perdidos há décadas aparecem no horizonte e seguem o clarão até a costa.','Farol'],
 ['Devolver as vozes ao rio','Mil vozes atravessam a água. Cada família escuta uma última palavra de alguém que pensava ter esquecido.','Rio']])
chapter('O oitavo amanhecer',
'O dique tenta se reconstruir dentro de Dracora. Escamas viram engrenagens, asas viram comportas. Você reconhece a sua própria voz ordenando que tudo recomece.\nLia solta uma das mãos para acenar. “Não precisa me salvar ontem. Estou aqui hoje.”\nLumiri avança com você.',
'boss',9,'Dracora abre as asas. A água atravessa o vale por um leito novo. A válvula se parte e Lia desaparece na espuma. Então uma mão emerge, segurando uma fita amarela.')
chapter('Três tigelas',
'Na colina, Mira prepara a primeira sopa de uma manhã que ninguém conhece. Há uma cicatriz branca no lugar em que ficava a vila. Entre as pedras, Florim encontra um broto de trigo.\nLia chega por último, encharcada, rindo e reclamando do cheiro de queimado. Ela põe a terceira tigela na mesa.\n“Agora me conta”, ela pede. “O que você quer fazer amanhã?”',
'visit',[0,6],'Você não tem resposta pronta. Depois de tantos anos, isso parece a coisa mais bonita do mundo.')
const bosses=['Vesper • Guardião do poço','Miral • Maré de vidro','Pluvia • Fome do rio','Faísca • Eclipse Negro','Dracora • Guardião do tempo']
const endings=[
 'No alto da torre nova, Lumiri se torna o primeiro guardião do farol. Toda noite sua luz acompanha os barcos. Na janela da sua casa há um degrau pequeno, feito para ele subir quando termina o turno.',
 'Lumiri mergulha com o coro. Durante meses você só o vê nos sonhos. Na primeira chuva da primavera, algo bate à porta. É ele, com uma trouxa de conchas e uma história diferente para cada uma.'
]
module.exports={acts,chapters,bosses,endings}

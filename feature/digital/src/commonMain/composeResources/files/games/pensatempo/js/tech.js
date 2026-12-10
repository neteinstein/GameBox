/* Pensatempo — Tech questions (players 16 and over).
 *
 * Computers, the internet, digital safety and simple questions about
 * artificial intelligence. Each row: level (1 easy … 4 genius) | pt question |
 * en question | answers as pt~en (the first one is right).
 *
 * make(level, rand) returns a question in the same shape as the other banks
 * ({ key, topic, q:{pt,en}, options:[{pt,en}×4], correct }), or null.
 */
(function (root) {
  'use strict';

  var MIN_AGE = 16;

  function rows(text) {
    return text.trim().split('\n').map(function (l) { return l.trim().split('|'); });
  }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  var QUESTIONS = rows(`
    1|O que é um bit?|What is a bit?|A menor unidade de informação, que vale 0 ou 1~The smallest unit of information, either 0 or 1|Um tipo de vírus~A kind of virus|Um cabo de rede~A network cable|Uma tecla do teclado~A key on the keyboard
    1|Quantos bits tem um byte?|How many bits are there in a byte?|8~8|4~4|10~10|16~16
    1|O que é a memória RAM?|What is RAM?|A memória onde o computador guarda, por pouco tempo, o que está a usar~The memory where the computer briefly keeps what it is using|O disco onde os ficheiros ficam guardados para sempre~The disk where files are kept for good|O processador~The processor|A placa de rede~The network card
    1|Qual destes é um sistema operativo?|Which of these is an operating system?|Linux~Linux|Excel~Excel|Photoshop~Photoshop|Wi-Fi~Wi-Fi
    1|Qual destes é um navegador de Internet (browser)?|Which of these is a web browser?|Firefox~Firefox|Word~Word|Windows~Windows|Bluetooth~Bluetooth
    1|Qual destas é a palavra-passe mais segura?|Which of these is the safest password?|Uma frase longa com letras, números e símbolos~A long phrase with letters, numbers and symbols|O teu nome~Your name|123456~123456|A tua data de nascimento~Your date of birth
    1|O que é o «phishing»?|What is "phishing"?|Mensagens falsas que tentam roubar dados ou palavras-passe~Fake messages that try to steal data or passwords|Um jogo de pesca online~An online fishing game|Uma forma de comprimir ficheiros~A way of compressing files|Um tipo de cabo~A kind of cable
    1|O que quer dizer guardar ficheiros «na nuvem»?|What does storing files "in the cloud" mean?|Guardá-los em servidores na Internet~Keeping them on servers on the internet|Guardá-los numa pen USB~Keeping them on a USB stick|Imprimi-los~Printing them|Apagá-los~Deleting them
    1|Para que serve o Wi-Fi?|What is Wi-Fi for?|Ligar aparelhos a uma rede sem fios~Connecting devices to a wireless network|Carregar a bateria~Charging the battery|Imprimir~Printing|Arrefecer o computador~Cooling the computer
    1|Qual destes é um dispositivo de entrada?|Which of these is an input device?|Teclado~Keyboard|Projetor~Projector|Altifalante~Speaker|Impressora~Printer
    1|Qual destes é um dispositivo de saída?|Which of these is an output device?|Impressora~Printer|Teclado~Keyboard|Rato~Mouse|Microfone~Microphone
    1|O que é um URL?|What is a URL?|O endereço de uma página na Internet~The address of a web page|Um vírus~A virus|Um programa de edição de imagem~A photo editing program|Um tipo de memória~A kind of memory
    1|O que é a inteligência artificial (IA)?|What is artificial intelligence (AI)?|Sistemas de computador que fazem tarefas que normalmente pedem inteligência humana~Computer systems that do tasks that normally need human intelligence|Um robô com sentimentos~A robot with feelings|Um tipo de cabo~A kind of cable|Um antivírus~An antivirus
    1|Como se chama um programa com que se conversa por texto, como o ChatGPT ou o Claude?|What do we call a program you chat with in text, like ChatGPT or Claude?|Chatbot~Chatbot|Folha de cálculo~Spreadsheet|Navegador~Browser|Antivírus~Antivirus
    1|O que faz um antivírus?|What does an antivirus do?|Deteta e remove programas maliciosos~Finds and removes malicious programs|Acelera a Internet~Speeds up the internet|Aumenta a memória RAM~Adds more RAM|Liga o Wi-Fi~Turns on the Wi-Fi
    1|O que é uma pen USB?|What is a USB stick?|Um pequeno dispositivo para guardar ficheiros~A small device for storing files|Uma caneta digital~A digital pen|Um cabo de carregamento~A charging cable|Um vírus~A virus
    1|O que é descarregar (fazer o download de) um ficheiro?|What does downloading a file mean?|Copiá-lo da Internet para o teu aparelho~Copying it from the internet to your device|Enviá-lo para a Internet~Sending it to the internet|Apagá-lo~Deleting it|Imprimi-lo~Printing it
    1|O que é um código QR?|What is a QR code?|Um código de quadradinhos que se lê com a câmara~A code of little squares you read with a camera|Um tipo de palavra-passe~A kind of password|Uma moeda digital~A digital coin|Um cabo~A cable
    1|Para que serve o Bluetooth?|What is Bluetooth for?|Ligar sem fios aparelhos que estão perto~Connecting nearby devices without wires|Ver televisão~Watching television|Proteger contra vírus~Protecting against viruses|Aquecer o telemóvel~Warming up the phone
    1|Qual destas unidades é a maior?|Which of these units is the largest?|Gigabyte~Gigabyte|Megabyte~Megabyte|Kilobyte~Kilobyte|Byte~Byte
    2|Quantos megabytes tem um gigabyte, no Sistema Internacional?|How many megabytes are there in a gigabyte, in SI units?|1000~1000|100~100|10~10|1 000 000~1,000,000
    2|Qual destes guarda mais dados?|Which of these holds the most data?|1 TB~1 TB|500 GB~500 GB|900 MB~900 MB|2 GB~2 GB
    2|O que faz o processador (CPU)?|What does the processor (CPU) do?|Executa as instruções dos programas~Carries out the programs' instructions|Guarda os ficheiros para sempre~Keeps files for good|Mostra as imagens no ecrã~Shows the pictures on screen|Liga à Internet~Connects to the internet
    2|O que é um SSD?|What is an SSD?|Um disco de armazenamento sem peças móveis~A storage drive with no moving parts|Um tipo de memória RAM~A kind of RAM|Uma placa gráfica~A graphics card|Um cabo de rede~A network cable
    2|Para que serve a placa gráfica (GPU)?|What is a graphics card (GPU) for?|Processar imagens e gráficos~Processing images and graphics|Guardar palavras-passe~Storing passwords|Ligar ao Wi-Fi~Connecting to Wi-Fi|Arrefecer o computador~Cooling the computer
    2|O que é o sistema binário?|What is the binary system?|Um sistema de numeração só com 0 e 1~A number system with only 0 and 1|Um computador com dois ecrãs~A computer with two screens|Uma linguagem de programação~A programming language|Um tipo de vírus~A kind of virus
    2|Quanto vale o número binário 101 em decimal?|What is the binary number 101 in decimal?|5~5|3~3|6~6|101~101
    2|O que é um algoritmo?|What is an algorithm?|Uma sequência de passos para resolver um problema~A sequence of steps to solve a problem|Um tipo de computador~A kind of computer|Uma peça do computador~A computer part|Um vírus~A virus
    2|Qual destas é uma linguagem de programação?|Which of these is a programming language?|Python~Python|Excel~Excel|Windows~Windows|Google~Google
    2|O que é o hardware?|What is hardware?|As partes físicas de um computador~The physical parts of a computer|Os programas~The programs|A Internet~The internet|Os dados~The data
    2|O que é o software?|What is software?|Os programas~The programs|As peças do computador~The computer's parts|Os cabos~The cables|A eletricidade~The electricity
    2|O que é um sistema operativo?|What is an operating system?|O programa principal, que gere o computador e corre as outras aplicações~The main program, which manages the computer and runs the other apps|Um antivírus~An antivirus|Um navegador~A browser|Um jogo~A game
    2|O que é um endereço IP?|What is an IP address?|Um número que identifica um aparelho numa rede~A number that identifies a device on a network|A palavra-passe do Wi-Fi~The Wi-Fi password|O nome do utilizador~The user name|Um tipo de cabo~A kind of cable
    2|O que indica «https» no início de um endereço?|What does "https" at the start of an address tell you?|Que a ligação ao site é cifrada~That the connection to the site is encrypted|Que o site é grátis~That the site is free|Que o site é do governo~That the site belongs to the government|Que a página tem vídeo~That the page has a video
    2|O que é a autenticação de dois fatores?|What is two-factor authentication?|Pedir uma segunda prova além da palavra-passe, como um código no telemóvel~Asking for a second proof besides the password, such as a code on your phone|Ter duas palavras-passe iguais~Having two identical passwords|Ligar dois computadores~Connecting two computers|Usar dois ecrãs~Using two screens
    2|Na IA, o que é um modelo de linguagem?|In AI, what is a language model?|Um programa treinado com muito texto para prever e escrever texto~A program trained on lots of text to predict and write text|Um dicionário em papel~A paper dictionary|Um corretor ortográfico simples~A simple spell checker|Um tradutor humano~A human translator
    2|O que faz a IA generativa?|What does generative AI do?|Cria conteúdo novo, como texto, imagens ou música~Creates new content, such as text, images or music|Gera eletricidade~Generates electricity|Só faz contas~Only does sums|Repara computadores~Repairs computers
    2|Numa ferramenta de IA, o que é o «prompt»?|In an AI tool, what is the "prompt"?|O pedido ou a instrução que se escreve à IA~The request or instruction you write to the AI|O botão de desligar~The off button|O nome do computador~The computer's name|Uma mensagem de erro~An error message
    2|O que é uma «alucinação» de uma IA?|What is an AI "hallucination"?|Quando a IA inventa informação que parece verdadeira mas é falsa~When the AI makes up information that sounds true but is false|Quando a IA se desliga sozinha~When the AI switches itself off|Quando o ecrã pisca~When the screen flickers|Quando a IA fica lenta~When the AI gets slow
    2|O que se deve fazer com uma informação importante dada por uma IA?|What should you do with an important piece of information from an AI?|Confirmá-la em fontes de confiança~Check it against trustworthy sources|Acreditar sempre~Always believe it|Partilhá-la logo~Share it straight away|Nunca a ler~Never read it
    2|Qual destas coisas NÃO se deve partilhar com um chatbot de IA?|Which of these should you NOT share with an AI chatbot?|As tuas palavras-passe~Your passwords|Uma pergunta de história~A history question|Um pedido de receita~A request for a recipe|Uma dúvida de matemática~A maths question
    2|Que empresa desenvolve o sistema operativo Android?|Which company develops the Android operating system?|Google~Google|Apple~Apple|Microsoft~Microsoft|Nokia~Nokia
    1|Que empresa criou o iPhone?|Which company made the iPhone?|Apple~Apple|Google~Google|Nokia~Nokia|Samsung~Samsung
    1|Qual destes sistemas operativos é da Microsoft?|Which of these operating systems is made by Microsoft?|Windows~Windows|macOS~macOS|Android~Android|iOS~iOS
    2|O que é um píxel?|What is a pixel?|O mais pequeno ponto de uma imagem digital~The smallest dot in a digital image|Um tipo de memória~A kind of memory|Uma tecla~A key|Um vírus~A virus
    3|Quantos valores diferentes se podem escrever com 8 bits?|How many different values can 8 bits hold?|256~256|8~8|64~64|128~128
    3|Quanto vale o número binário 1010 em decimal?|What is the binary number 1010 in decimal?|10~10|1010~1010|8~8|12~12
    3|Quanto vale o número binário 1111 em decimal?|What is the binary number 1111 in decimal?|15~15|16~16|4~4|1111~1111
    3|O que quer dizer a sigla RAM?|What does RAM stand for?|Random Access Memory~Random Access Memory|Read And Modify~Read And Modify|Rapid Application Memory~Rapid Application Memory|Remote Access Machine~Remote Access Machine
    3|O que quer dizer a sigla CPU?|What does CPU stand for?|Central Processing Unit~Central Processing Unit|Computer Power Unit~Computer Power Unit|Central Program Utility~Central Program Utility|Core Personal Unit~Core Personal Unit
    3|Qual destas memórias guarda os dados mesmo sem energia?|Which of these memories keeps its data without power?|Memória flash (como num SSD)~Flash memory (as in an SSD)|RAM~RAM|Cache do processador~Processor cache|Registos do processador~Processor registers
    3|O que é a memória cache?|What is cache memory?|Uma memória pequena e muito rápida, perto do processador~A small, very fast memory close to the processor|O caixote do lixo~The recycle bin|A memória do Wi-Fi~The Wi-Fi's memory|Um disco externo~An external drive
    3|O que faz um router?|What does a router do?|Encaminha os dados entre redes, como a de casa e a Internet~Passes data between networks, such as your home network and the internet|Imprime documentos~Prints documents|Guarda fotografias~Stores photos|Converte vídeos~Converts videos
    3|O que faz o DNS?|What does DNS do?|Traduz os nomes dos sites em endereços IP~Turns website names into IP addresses|Protege contra vírus~Protects against viruses|Liga os cabos~Connects the cables|Comprime ficheiros~Compresses files
    3|O que é software de código aberto (open source)?|What is open-source software?|Software cujo código pode ser visto, alterado e partilhado~Software whose code can be read, changed and shared|Software grátis com publicidade~Free software with adverts|Software sem palavra-passe~Software with no password|Software só para empresas~Software for companies only
    3|Em programação, o que é um «bug»?|In programming, what is a "bug"?|Um erro num programa~A mistake in a program|Uma atualização de segurança~A security update|Um cabo avariado~A broken cable|Uma tecla especial~A special key
    3|Que linguagem se usa para estruturar as páginas web?|Which language is used to structure web pages?|HTML~HTML|SQL~SQL|C~C|Python~Python
    3|O que é o ransomware?|What is ransomware?|Um programa malicioso que bloqueia os ficheiros e pede um resgate~Malicious software that locks your files and demands a ransom|Um antivírus pago~A paid antivirus|Uma rede sem fios~A wireless network|Uma cópia de segurança~A backup
    3|Para que serve cifrar uma mensagem?|What is encrypting a message for?|Para que só quem tem a chave a possa ler~So that only someone with the key can read it|Para a tornar mais curta~To make it shorter|Para a enviar mais depressa~To send it faster|Para a traduzir~To translate it
    3|O que faz uma firewall?|What does a firewall do?|Controla o tráfego que entra e sai de uma rede~Controls the traffic going in and out of a network|Apaga incêndios no computador~Puts out computer fires|Acelera o processador~Speeds up the processor|Guarda palavras-passe~Stores passwords
    3|O que indica a resolução 1920 × 1080 de um ecrã?|What does a 1920 × 1080 screen resolution tell you?|Quantos píxeis tem na largura e na altura~How many pixels it has across and down|O tamanho em centímetros~Its size in centimetres|O brilho~Its brightness|Quantas cores tem~How many colours it has
    3|Em que ano foi apresentado o primeiro iPhone?|In which year was the first iPhone unveiled?|2007~2007|2001~2001|2010~2010|1998~1998
    3|O que é a aprendizagem automática (machine learning)?|What is machine learning?|Computadores que aprendem padrões a partir de dados, sem regras escritas à mão para tudo~Computers learning patterns from data, without hand-written rules for everything|Ensinar pessoas a usar máquinas~Teaching people to use machines|Máquinas de costura automáticas~Automatic sewing machines|Uma linguagem de programação~A programming language
    3|O que são os dados de treino de uma IA?|What is an AI's training data?|Os exemplos com que a IA aprende~The examples the AI learns from|Os exercícios de ginástica do robô~The robot's workout|A bateria do computador~The computer's battery|As palavras-passe do utilizador~The user's passwords
    3|Quem propôs um teste para saber se uma máquina consegue passar por humana numa conversa?|Who proposed a test of whether a machine can pass for a human in conversation?|Alan Turing~Alan Turing|Ada Lovelace~Ada Lovelace|Tim Berners-Lee~Tim Berners-Lee|Charles Babbage~Charles Babbage
    3|Quem criou a World Wide Web?|Who invented the World Wide Web?|Tim Berners-Lee~Tim Berners-Lee|Bill Gates~Bill Gates|Steve Jobs~Steve Jobs|Mark Zuckerberg~Mark Zuckerberg
    3|Quem é considerada a primeira programadora da história?|Who is considered the first computer programmer in history?|Ada Lovelace~Ada Lovelace|Marie Curie~Marie Curie|Hedy Lamarr~Hedy Lamarr|Rosalind Franklin~Rosalind Franklin
    3|O que é um deepfake?|What is a deepfake?|Um vídeo ou áudio falso, feito com IA, que imita uma pessoa real~A fake video or audio clip, made with AI, that imitates a real person|Um mergulho profundo~A deep dive|Um vírus de e-mail~An email virus|Uma rede sem fios~A wireless network
    3|O que é uma rede neuronal artificial?|What is an artificial neural network?|Um modelo de IA inspirado na forma como os neurónios se ligam~An AI model inspired by how neurons connect|Uma rede de computadores de um hospital~A hospital's computer network|Um cabo de fibra ótica~A fibre-optic cable|Um mapa do cérebro~A map of the brain
    4|Como se escreve 255 em binário?|How is 255 written in binary?|11111111~11111111|10000000~10000000|1111111~1111111|100000000~100000000
    4|Quanto vale o número hexadecimal FF em decimal?|What is the hexadecimal number FF in decimal?|255~255|256~256|15~15|100~100
    4|Quantos bits tem um endereço IPv4?|How many bits are there in an IPv4 address?|32~32|64~64|128~128|16~16
    4|Quantos bits tem um endereço IPv6?|How many bits are there in an IPv6 address?|128~128|32~32|64~64|256~256
    3|Qual é o resultado de 1 AND 0 (E lógico)?|What is 1 AND 0 (logical AND)?|0~0|1~1|2~2|10~10
    4|O que diz a lei de Moore?|What does Moore's law say?|Que o número de transístores num chip duplica mais ou menos a cada dois anos~That the number of transistors on a chip doubles roughly every two years|Que a velocidade da Internet duplica todos os anos~That internet speed doubles every year|Que os computadores ficam a metade do preço todos os anos~That computers halve in price every year|Que a memória RAM nunca enche~That RAM never fills up
    4|Para que serve o SQL?|What is SQL for?|Consultar e gerir bases de dados~Querying and managing databases|Desenhar páginas web~Designing web pages|Comprimir ficheiros~Compressing files|Programar robôs~Programming robots
    4|O que faz um compilador?|What does a compiler do?|Traduz um programa para código que a máquina consegue executar~Translates a program into code the machine can run|Junta fotografias~Combines photos|Comprime vídeos~Compresses videos|Desinstala programas~Uninstalls programs
    4|Num modelo de linguagem, o que é um «token»?|In a language model, what is a "token"?|Um pedaço de texto, como uma palavra ou parte dela, que o modelo processa~A piece of text, such as a word or part of one, that the model processes|Um bilhete de entrada~An entry ticket|Uma palavra-passe~A password|Uma mensagem de erro~An error message
    4|O que quer dizer a sigla GPT?|What does GPT stand for?|Generative Pre-trained Transformer~Generative Pre-trained Transformer|General Purpose Technology~General Purpose Technology|Global Processing Tool~Global Processing Tool|Graphic Processing Terminal~Graphic Processing Terminal
    4|Que tipo de rede neuronal está na base dos grandes modelos de linguagem atuais?|What kind of neural network are today's large language models built on?|Transformer~Transformer|Rede convolucional~Convolutional network|Rede de Hopfield~Hopfield network|Rede de uma só camada~Single-layer network
    4|O que é o enviesamento (bias) de uma IA?|What is bias in an AI?|Resultados injustos ou desequilibrados, muitas vezes por causa dos dados de treino~Unfair or unbalanced results, often because of the training data|A IA estar desligada~The AI being switched off|Um tipo de processador~A kind of processor|A velocidade da IA~The AI's speed
    4|Que programa de IA venceu em 2016 o campeão de Go Lee Sedol?|Which AI program beat Go champion Lee Sedol in 2016?|AlphaGo~AlphaGo|Deep Blue~Deep Blue|Watson~Watson|ChatGPT~ChatGPT
    4|Que computador da IBM venceu Garry Kasparov no xadrez em 1997?|Which IBM computer beat Garry Kasparov at chess in 1997?|Deep Blue~Deep Blue|Watson~Watson|AlphaZero~AlphaZero|ENIAC~ENIAC
    4|O que é o Regulamento da Inteligência Artificial da União Europeia (AI Act)?|What is the European Union's Artificial Intelligence Act?|Regras para a IA, mais exigentes quanto maior for o risco~Rules for AI, stricter the higher the risk|Uma lei que proíbe toda a IA~A law banning all AI|Um chatbot da UE~An EU chatbot|Um prémio para empresas de IA~A prize for AI companies
    4|O que é a aprendizagem supervisionada?|What is supervised learning?|Treinar um modelo com exemplos que já têm a resposta certa~Training a model on examples that already have the right answer|Ter um professor a ver o computador~Having a teacher watch the computer|Aprender sem dados~Learning without data|Desligar o modelo à noite~Switching the model off at night
    4|O que é um modelo de IA multimodal?|What is a multimodal AI model?|Um modelo que trabalha com vários tipos de dados, como texto, imagem e som~A model that works with several kinds of data, such as text, images and sound|Um modelo com várias cores~A model with several colours|Um modelo que funciona sem eletricidade~A model that runs without electricity|Um modelo que só fala uma língua~A model that only speaks one language
    4|O que é um agente de IA?|What is an AI agent?|Um sistema de IA que planeia e faz tarefas passo a passo, usando ferramentas~An AI system that plans and carries out tasks step by step, using tools|Um espião informático~A computer spy|Um vírus~A virus|Um teclado inteligente~A smart keyboard
  `);

  var LIST = QUESTIONS.map(function (r, i) {
    var answers = r.slice(3).map(function (a) { var x = a.split('~'); return { pt: x[0], en: x[1] === undefined ? x[0] : x[1] }; });
    if (answers.length !== 4) throw new Error('tech question needs 4 answers: ' + r[1]);
    return { i: i, level: +r[0], q: { pt: r[1], en: r[2] }, answers: answers };
  });

  function build(e, rand) {
    var order = shuffle([0, 1, 2, 3], rand);
    return {
      key: 'tech-' + e.i, topic: 'tech', q: e.q,
      options: order.map(function (k) { return e.answers[k]; }),
      correct: order.indexOf(0), minAge: MIN_AGE
    };
  }

  /** A Tech question at `level` (1–4); falls back to the nearest level. Null under 16. */
  function make(level, rand, age) {
    rand = rand || Math.random;
    if (age != null && age < MIN_AGE) return null;
    level = Math.max(1, Math.min(4, level || 2));
    var order = [level, level - 1, level + 1, level - 2, level + 2, level - 3, level + 3];
    for (var k = 0; k < order.length; k++) {
      var at = LIST.filter(function (e) { return e.level === order[k]; });
      if (at.length) return build(at[Math.floor(rand() * at.length)], rand);
    }
    return null;
  }

  function counts() { return { total: LIST.length }; }

  var api = { make: make, counts: counts, LIST: LIST, MIN_AGE: MIN_AGE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PensaTech = api;
})(typeof window !== 'undefined' ? window : this);

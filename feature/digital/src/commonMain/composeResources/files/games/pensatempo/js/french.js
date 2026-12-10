/* Pensatempo — French questions (the "Francês" squares).
 *
 * Like js/generators.js, each generator is { id, topic, count, make(rand, level) }
 * and make() returns a question at exactly that level (1 easy … 4 genius) or
 * null. Answers are computed from the tables below, so they are exact; wrong
 * answers come from the same table (same category, same person, same tense).
 */
(function (root) {
  'use strict';

  var F = (typeof module !== 'undefined' && module.exports) ? require('./facts.js') : root.PensaFacts;

  // ---------------------------------------------------------------- helpers
  function rows(text) { return text.trim().split('\n').map(function (l) { return l.trim().split('|'); }); }
  function pick(rand, arr) { return arr[Math.floor(rand() * arr.length)]; }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function T(pt, en) { return { pt: pt, en: en }; }
  function both(s) { return { pt: String(s), en: String(s) }; }
  function clampLevel(l) { return Math.max(1, Math.min(4, l)); }
  function build(q, answers, rand) {
    var order = shuffle([0, 1, 2, 3], rand);
    return { key: '', topic: 'french', q: q, options: order.map(function (i) { return answers[i]; }), correct: order.indexOf(0) };
  }
  /** Right answer plus three different wrong ones from `pool` (never equal to it in either language). */
  function ask(q, right, pool, rand) {
    var r = typeof right === 'object' ? right : both(right);
    var out = [], sp = [r.pt], se = [r.en];
    var p = shuffle(pool, rand);
    for (var i = 0; i < p.length && out.length < 3; i++) {
      var o = typeof p[i] === 'object' ? p[i] : both(p[i]);
      if (sp.indexOf(o.pt) >= 0 || se.indexOf(o.en) >= 0) continue;
      sp.push(o.pt); se.push(o.en); out.push(o);
    }
    return out.length === 3 ? build(q, [r].concat(out), rand) : null;
  }
  var GENS = [];
  function listGen(id, items, weight) {
    var byLevel = { 1: [], 2: [], 3: [], 4: [] };
    items.forEach(function (it) { byLevel[it.level].push(it); });
    GENS.push({ id: id, topic: 'french', count: items.length, weight: weight || 1, make: function (rand, level) {
      var list = byLevel[level] || [];
      for (var t = 0; t < 6 && list.length; t++) {
        var it = pick(rand, list), q = it.make(rand);
        if (q) { q.key = 'fr:' + id + ':' + it.id; return q; }
      }
      return null;
    } });
  }
  var vowel = function (s) { return /^[aeiouyhâàéèêëîïôûœ]/i.test(s); };
  var TEST_HOOKS = {};

  // =============================================================== words
  // Portuguese word (as in F.VOCAB) | French, with its article for nouns.
  var WORDS = rows(`
    cão|le chien
    gato|le chat
    cavalo|le cheval
    pássaro|l'oiseau
    peixe|le poisson
    coelho|le lapin
    urso|l'ours
    ovelha|le mouton
    vaca|la vache
    porco|le cochon
    galinha|la poule
    rato|la souris
    leão|le lion
    tigre|le tigre
    elefante|l'éléphant
    macaco|le singe
    cobra|le serpent
    sapo|le crapaud
    abelha|l'abeille
    borboleta|le papillon
    aranha|l'araignée
    lobo|le loup
    raposa|le renard
    pato|le canard
    cabra|la chèvre
    tartaruga|la tortue
    baleia|la baleine
    coruja|la chouette
    girafa|la girafe
    formiga|la fourmi
    maçã|la pomme
    pão|le pain
    leite|le lait
    queijo|le fromage
    morango|la fraise
    cenoura|la carotte
    banana|la banane
    laranja|l'orange
    uva|le raisin
    pera|la poire
    limão|le citron
    ovo|l'œuf
    manteiga|le beurre
    arroz|le riz
    sopa|la soupe
    bolo|le gâteau
    batata|la pomme de terre
    tomate|la tomate
    cebola|l'oignon
    carne|la viande
    frango|le poulet
    açúcar|le sucre
    sal|le sel
    mel|le miel
    gelado|la glace
    sumo|le jus
    bolacha|le biscuit
    cereja|la cerise
    melancia|la pastèque
    ananás|l'ananas
    mão|la main
    cabeça|la tête
    olho|l'œil
    orelha|l'oreille
    perna|la jambe
    braço|le bras
    pé|le pied
    nariz|le nez
    boca|la bouche
    dente|la dent
    cabelo|les cheveux
    dedo|le doigt
    joelho|le genou
    ombro|l'épaule
    pescoço|le cou
    costas|le dos
    barriga|le ventre
    coração|le cœur
    língua|la langue
    lábio|la lèvre
    casa|la maison
    mesa|la table
    cadeira|la chaise
    janela|la fenêtre
    porta|la porte
    cozinha|la cuisine
    quarto|la chambre
    cama|le lit
    casa de banho|la salle de bain
    sala|le salon
    telhado|le toit
    parede|le mur
    chão|le sol
    escadas|l'escalier
    jardim|le jardin
    frigorífico|le frigo
    candeeiro|la lampe
    espelho|le miroir
    sofá|le canapé
    chave|la clé
    escola|l'école
    livro|le livre
    lápis|le crayon
    caneta|le stylo
    borracha|la gomme
    régua|la règle
    mochila|le cartable
    caderno|le cahier
    quadro|le tableau
    professor|le professeur
    aluno|l'élève
    tesoura|les ciseaux
    cola|la colle
    recreio|la récréation
    trabalho de casa|les devoirs
    vermelho|rouge
    azul|bleu
    verde|vert
    amarelo|jaune
    preto|noir
    branco|blanc
    cor de laranja|orange
    roxo|violet
    cor-de-rosa|rose
    castanho|marron
    cinzento|gris
    dourado|doré
    irmão|le frère
    irmã|la sœur
    pai|le père
    mãe|la mère
    avó|la grand-mère
    avô|le grand-père
    tio|l'oncle
    tia|la tante
    primo|le cousin
    filho|le fils
    filha|la fille
    neto|le petit-fils
    marido|le mari
    mulher (esposa)|la femme
    bebé|le bébé
    sapato|la chaussure
    camisola|le pull
    calças|le pantalon
    saia|la jupe
    vestido|la robe
    chapéu|le chapeau
    casaco|le manteau
    meias|les chaussettes
    luvas|les gants
    cachecol|l'écharpe
    camisa|la chemise
    botas|les bottes
    cinto|la ceinture
    pijama|le pyjama
    chuva|la pluie
    neve|la neige
    vento|le vent
    sol|le soleil
    nuvem|le nuage
    trovoada|l'orage
    relâmpago|l'éclair
    nevoeiro|le brouillard
    arco-íris|l'arc-en-ciel
    granizo|la grêle
    segunda-feira|lundi
    terça-feira|mardi
    quarta-feira|mercredi
    quinta-feira|jeudi
    sexta-feira|vendredi
    sábado|samedi
    domingo|dimanche
    janeiro|janvier
    fevereiro|février
    março|mars
    abril|avril
    maio|mai
    junho|juin
    julho|juillet
    agosto|août
    setembro|septembre
    outubro|octobre
    novembro|novembre
    dezembro|décembre
    inverno|l'hiver
    verão|l'été
    outono|l'automne
    primavera|le printemps
    manhã|le matin
    tarde|l'après-midi
    noite|la nuit
    ontem|hier
    amanhã|demain
    semana|la semaine
    mês|le mois
    ano|l'année
    ponte|le pont
    castelo|le château
    montanha|la montagne
    rio|la rivière
    praia|la plage
    floresta|la forêt
    cidade|la ville
    aldeia|le village
    hospital|l'hôpital
    biblioteca|la bibliothèque
    museu|le musée
    igreja|l'église
    parque|le parc
    loja|le magasin
    mercado|le marché
    estação|la gare
    aeroporto|l'aéroport
    ilha|l'île
    lago|le lac
    rua|la rue
    carro|la voiture
    comboio|le train
    navio|le navire
    avião|l'avion
    autocarro|le bus
    bicicleta|le vélo
    barco|le bateau
    mota|la moto
    camião|le camion
    helicóptero|l'hélicoptère
    médico|le médecin
    enfermeiro|l'infirmier
    bombeiro|le pompier
    polícia|le policier
    cozinheiro|le cuisinier
    agricultor|l'agriculteur
    carteiro|le facteur
    cantor|le chanteur
    piloto|le pilote
    dentista|le dentiste
    padeiro|le boulanger
    pescador|le pêcheur
    veterinário|le vétérinaire
    juiz|le juge
    jornalista|le journaliste
    correr|courir
    saltar|sauter
    nadar|nager
    comer|manger
    beber|boire
    dormir|dormir
    ler|lire
    escrever|écrire
    cantar|chanter
    dançar|danser
    brincar|jouer
    ouvir|entendre
    ver|voir
    falar|parler
    andar|marcher
    abrir|ouvrir
    fechar|fermer
    comprar|acheter
    vender|vendre
    ajudar|aider
    aprender|apprendre
    ensinar|enseigner
    cozinhar|cuisiner
    lavar|laver
    chorar|pleurer
    rir|rire
    pensar|penser
    esperar|attendre
    voar|voler
    conduzir|conduire
    feliz|heureux
    triste|triste
    grande|grand
    pequeno|petit
    rápido|rapide
    lento|lent
    quente|chaud
    frio|froid
    novo|nouveau
    velho|vieux
    bonito|beau
    feio|laid
    forte|fort
    fraco|faible
    cansado|fatigué
    zangado|fâché
    limpo|propre
    sujo|sale
    cheio|plein
    vazio|vide
    barato|bon marché
    caro|cher
    fácil|facile
    difícil|difficile
    engraçado|drôle
    assustado|effrayé
    com fome|affamé
    simpático|sympathique
    camelo|le chameau
    canguru|le kangourou
    golfinho|le dauphin
    tubarão|le requin
    polvo|la pieuvre
    caracol|l'escargot
    minhoca|le ver de terre
    morcego|la chauve-souris
    esquilo|l'écureuil
    veado|le cerf
    burro|l'âne
    pinguim|le manchot
    papagaio|le perroquet
    águia|l'aigle
    pombo|le pigeon
    gaivota|la mouette
    mosca|la mouche
    joaninha|la coccinelle
    caranguejo|le crabe
    lagosta|la langouste
    hipopótamo|l'hippopotame
    rinoceronte|le rhinocéros
    crocodilo|le crocodile
    cisne|le cygne
    peru|le dindon
    galo|le coq
    foca|le phoque
    ganso|l'oie
    gafanhoto|la sauterelle
    lagarta|la chenille
    ouriço|le hérisson
    toupeira|la taupe
    urso-polar|l'ours polaire
    cachorrinho|le chiot
    gatinho|le chaton
    cordeiro|l'agneau
    potro|le poulain
    pintainho|le poussin
    vespa|la guêpe
    lesma|la limace
    medusa|la méduse
    estrela-do-mar|l'étoile de mer
    cavalo-marinho|l'hippocampe
    pavão|le paon
    avestruz|l'autruche
    javali|le sanglier
    pica-pau|le pic
    andorinha|l'hirondelle
    pardal|le moineau
    corvo|le corbeau
    lontra|la loutre
    castor|le castor
    massa|les pâtes
    salada|la salade
    fiambre|le jambon
    salsicha|la saucisse
    iogurte|le yaourt
    água|l'eau
    café|le café
    chá|le thé
    pimenta|le poivre
    azeite|l'huile d'olive
    alface|la laitue
    pepino|le concombre
    cogumelo|le champignon
    milho|le maïs
    ervilhas|les petits pois
    feijão|les haricots
    alho|l'ail
    pêssego|la pêche
    ameixa|la prune
    framboesa|la framboise
    coco|la noix de coco
    manga|la mangue
    figo|la figue
    abóbora|la citrouille
    beringela|l'aubergine
    sanduíche|le sandwich
    batatas fritas|les frites
    compota|la confiture
    farinha|la farine
    natas|la crème
    sobremesa|le dessert
    pequeno-almoço|le petit-déjeuner
    almoço|le déjeuner
    jantar|le dîner
    lanche|le goûter
    rebuçado|le bonbon
    pipocas|le pop-corn
    torrada|le pain grillé
    vinagre|le vinaigre
    mostarda|la moutarde
    noz|la noix
    amendoim|la cacahuète
    amêndoa|l'amande
    cotovelo|le coude
    pulso|le poignet
    tornozelo|la cheville
    unha|l'ongle
    testa|le front
    bochecha|la joue
    queixo|le menton
    sobrancelha|le sourcil
    pestana|le cil
    peito|la poitrine
    estômago|l'estomac
    pulmão|le poumon
    osso|l'os
    sangue|le sang
    pele|la peau
    cérebro|le cerveau
    dedo do pé|l'orteil
    polegar|le pouce
    garganta|la gorge
    cara|le visage
    calcanhar|le talon
    anca|la hanche
    coxa|la cuisse
    armário|le placard
    gaveta|le tiroir
    forno|le four
    fogão|la cuisinière
    lava-loiça|l'évier
    banheira|la baignoire
    chuveiro|la douche
    sanita|les toilettes
    tapete|le tapis
    cortina|le rideau
    prateleira|l'étagère
    relógio|l'horloge
    televisão|la télévision
    computador|l'ordinateur
    telefone|le téléphone
    varanda|le balcon
    chaminé|la cheminée
    elevador|l'ascenseur
    cave|la cave
    sótão|le grenier
    colher|la cuillère
    garfo|la fourchette
    faca|le couteau
    prato|l'assiette
    copo|le verre
    chávena|la tasse
    panela|la casserole
    toalha|la serviette
    sabonete|le savon
    escova de dentes|la brosse à dents
    pente|le peigne
    vassoura|le balai
    balde|le seau
    cobertor|la couverture
    lençol|le drap
    lâmpada|l'ampoule
    máquina de lavar|la machine à laver
    sala de aula|la salle de classe
    secretária|le bureau
    giz|la craie
    dicionário|le dictionnaire
    mapa|la carte
    calculadora|la calculatrice
    estojo|la trousse
    afia|le taille-crayon
    folha de papel|la feuille de papier
    exame|l'examen
    aula|le cours
    horário|l'emploi du temps
    ginásio|le gymnase
    cantina|la cantine
    diretor|le directeur
    colega|le camarade de classe
    pergunta|la question
    resposta|la réponse
    nota|la note
    matemática|les mathématiques
    história|l'histoire
    geografia|la géographie
    ciências|les sciences
    música|la musique
    desenho|le dessin
    educação física|l'éducation physique
    sobrinho|le neveu
    sobrinha|la nièce
    neta|la petite-fille
    pais|les parents
    padrinho|le parrain
    madrinha|la marraine
    gémeos|les jumeaux
    família|la famille
    amigo|l'ami
    vizinho|le voisin
    gravata|la cravate
    blusa|le chemisier
    calções|le short
    fato|le costume
    fato de banho|le maillot de bain
    sandálias|les sandales
    sapatilhas|les baskets
    gorro|le bonnet
    boné|la casquette
    óculos|les lunettes
    relógio de pulso|la montre
    anel|la bague
    colar|le collier
    brincos|les boucles d'oreille
    guarda-chuva|le parapluie
    impermeável|l'imperméable
    bolso|la poche
    botão|le bouton
    chinelos|les tongs
    calor|la chaleur
    tempestade|la tempête
    céu|le ciel
    temperatura|la température
    furacão|l'ouragan
    geada|le givre
    seca|la sécheresse
    cheia|l'inondation
    onda de calor|la canicule
    mar|la mer
    oceano|l'océan
    deserto|le désert
    vulcão|le volcan
    cascata|la cascade
    gruta|la grotte
    campo|le champ
    colina|la colline
    vale|la vallée
    pedra|la pierre
    areia|le sable
    flor|la fleur
    árvore|l'arbre
    folha|la feuille
    erva|l'herbe
    ramo|la branche
    raiz|la racine
    semente|la graine
    estrela|l'étoile
    lua|la lune
    planeta|la planète
    padaria|la boulangerie
    farmácia|la pharmacie
    supermercado|le supermarché
    teatro|le théâtre
    banco|la banque
    correios|la poste
    esquadra|le commissariat
    jardim zoológico|le zoo
    piscina|la piscine
    estádio|le stade
    porto|le port
    praça|la place
    rotunda|le rond-point
    semáforo|le feu
    passadeira|le passage piéton
    quinta|la ferme
    país|le pays
    mundo|le monde
    centro comercial|le centre commercial
    livraria|la librairie
    câmara municipal|la mairie
    cemitério|le cimetière
    universidade|l'université
    metro|le métro
    trotinete|la trottinette
    ambulância|l'ambulance
    foguetão|la fusée
    submarino|le sous-marin
    carrinha|la camionnette
    trator|le tracteur
    elétrico|le tramway
    barco a remos|la barque
    balão de ar quente|la montgolfière
    advogado|l'avocat
    engenheiro|l'ingénieur
    arquiteto|l'architecte
    cabeleireiro|le coiffeur
    empregado de mesa|le serveur
    canalizador|le plombier
    eletricista|l'électricien
    carpinteiro|le menuisier
    mecânico|le mécanicien
    pintor|le peintre
    escritor|l'écrivain
    ator|l'acteur
    futebolista|le footballeur
    cientista|le scientifique
    astronauta|l'astronaute
    motorista|le chauffeur
    soldado|le soldat
    vendedor|le vendeur
    talhante|le boucher
    jardineiro|le jardinier
    fotógrafo|le photographe
    músico|le musicien
    bailarino|le danseur
    futebol|le football
    ténis|le tennis
    natação|la natation
    ciclismo|le cyclisme
    basquetebol|le basket
    voleibol|le volley
    andebol|le handball
    ginástica|la gymnastique
    xadrez|les échecs
    golfe|le golf
    atletismo|l'athlétisme
    equitação|l'équitation
    esqui|le ski
    patinagem|le patinage
    vela|la voile
    remo|l'aviron
    bola|le ballon
    baliza|le but
    árbitro|l'arbitre
    equipa|l'équipe
    jogo|le match
    jogador|le joueur
    medalha|la médaille
    campeão|le champion
    inteligente|intelligent
    corajoso|courageux
    preguiçoso|paresseux
    rico|riche
    pobre|pauvre
    doente|malade
    molhado|mouillé
    seco|sec
    pesado|lourd
    leve|léger
    escuro|sombre
    comprido|long
    largo|large
    estreito|étroit
    macio|doux
    duro|dur
    doce|sucré
    salgado|salé
    amargo|amer
    barulhento|bruyant
    silencioso|silencieux
    educado|poli
    mal-educado|impoli
    famoso|célèbre
    perigoso|dangereux
    ocupado|occupé
    interessante|intéressant
    estranho|étrange
    tímido|timide
    orgulhoso|fier
    nervoso|nerveux
    ciumento|jaloux
    surpreendido|surpris
    pronto|prêt
    vivo|vivant
    morto|mort
    jovem|jeune
    moderno|moderne
    acordar|se réveiller
    levantar-se|se lever
    vestir-se|s'habiller
    chegar|arriver
    ir embora|partir
    entrar|entrer
    sair|sortir
    subir|monter
    descer|descendre
    cair|tomber
    dar|donner
    receber|recevoir
    mostrar|montrer
    procurar|chercher
    encontrar|trouver
    perder|perdre
    ganhar|gagner
    começar|commencer
    acabar|finir
    chamar|appeler
    perguntar|demander
    responder|répondre
    saber|savoir
    compreender|comprendre
    esquecer|oublier
    gostar|aimer
    querer|vouloir
    poder|pouvoir
    usar|utiliser
    trabalhar|travailler
    estudar|étudier
    viajar|voyager
    visitar|visiter
    pagar|payer
    custar|coûter
    construir|construire
    desenhar|dessiner
    pintar|peindre
    cortar|couper
    empurrar|pousser
    puxar|tirer
    atirar|lancer
    apanhar|attraper
    trazer|apporter
    enviar|envoyer
    mudar|changer
    ligar|allumer
    desligar|éteindre
    sorrir|sourire
    gritar|crier
    morrer|mourir
    nascer|naître
    crescer|grandir
    viver|vivre
    sentar-se|s'asseoir
    beijar|embrasser
    arrumar|ranger
    hoje|aujourd'hui
    agora|maintenant
    hora|l'heure
    minuto|la minute
    segundo|la seconde
    dia|le jour
    fim de semana|le week-end
    meia-noite|minuit
    meio-dia|midi
    cedo|tôt
    sempre|toujours
    nunca|jamais
    às vezes|parfois
    depois|après
    antes|avant  `);
  var FR = {};
  WORDS.forEach(function (r) { FR[r[0]] = r[1]; });
  var EASY = ['animal', 'colour', 'family', 'body', 'school', 'food', 'time'];
  var HARD = ['weather', 'clothes', 'job', 'adj', 'nature', 'sport', 'verb'];
  var V = F.VOCAB.filter(function (r) { return FR[r[1]]; }).map(function (r, i) { return { i: i, cat: r[0], pt: r[1], fr: FR[r[1]] }; });
  (function () {
    function vLevel(v, dir) { var b = EASY.indexOf(v.cat) >= 0 ? 1 : HARD.indexOf(v.cat) >= 0 ? 3 : 2; return clampLevel(b + dir); }
    var items = [];
    V.forEach(function (v) {
      var same = V.filter(function (o) { return o.cat === v.cat && !F.vocabClash(o.pt, v.pt); });
      items.push({ id: 'tf-' + v.i, level: vLevel(v, 0), make: function (rand) {
        return ask(T('Como se diz "' + v.pt + '" em francês?', 'How do you say the Portuguese word "' + v.pt + '" in French?'), v.fr, same.map(function (o) { return o.fr; }), rand);
      } });
      items.push({ id: 'tp-' + v.i, level: vLevel(v, 1), make: function (rand) {
        return ask(T('O que significa "' + v.fr + '" em português?', 'What does the French "' + v.fr + '" mean in Portuguese?'), v.pt, same.map(function (o) { return o.pt; }), rand);
      } });
    });
    listGen('voc', items);

    // The article of a noun: le, la or les (nouns written with l' are left out: the article hides the gender).
    var ART = ['le', 'la', 'les', "l'"];
    var nouns = V.filter(function (v) { return /^(le|la|les) /.test(v.fr) && ['adj', 'verb', 'colour'].indexOf(v.cat) < 0; });
    listGen('art', nouns.map(function (v) {
      var art = v.fr.split(' ')[0], word = v.fr.slice(art.length + 1);
      return { id: 'art-' + v.i, level: art === 'les' ? 2 : 3, make: function (rand) {
        return build(T('Que artigo vem antes de "' + word + '" (' + v.pt + ')?', 'Which article goes before the French word "' + word + '" (Portuguese "' + v.pt + '")?'),
          [art].concat(ART.filter(function (a) { return a !== art; })).map(both), rand);
      } };
    }));
  })();

  // ===================================================== regular -er verbs
  // Verbs like parler. Left out: -ger/-cer (mangeons, commençons), stem changes
  // (achète, appelle, préfère, paie) and verbs that take être in the passé composé.
  var VERBS = ('parler aimer chanter danser jouer regarder écouter travailler habiter étudier oublier demander donner trouver penser porter ' +
    'fermer gagner garder laisser marcher montrer laver aider adorer apporter attraper cacher casser chercher coûter couper crier cuisiner ' +
    'décider déjeuner désirer dessiner deviner dîner discuter emprunter enseigner expliquer goûter inviter louer mériter noter observer ' +
    'organiser pardonner pleurer pousser prêter quitter raconter refuser regretter remarquer remercier réparer respirer rêver saluer sauter ' +
    'signer sonner souhaiter tirer toucher tourner tousser traverser visiter voler accepter accompagner admirer ajouter allumer amuser ' +
    'apprécier arrêter arroser attacher bavarder briller brosser calmer camper chauffer coller colorier compter continuer copier cultiver ' +
    'décorer dépenser durer embrasser emporter empêcher enregistrer entourer éviter exister fêter fixer frapper gaspiller glisser griller ' +
    'habiller hésiter imaginer informer intéresser inventer mesurer oser parier patiner peigner piquer planter plier présenter prier profiter ' +
    'réciter recycler réserver réveiller rouler sauver sembler siffler skier surveiller tricoter utiliser').split(' ');
  var PRON = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];
  var PRON_PT = ['eu', 'tu', 'ele', 'nós', 'vós/vocês', 'eles'];
  function withPron(p, form) { return p === 0 && vowel(form) ? "j'" + form : PRON[p] + ' ' + form; }
  var FTENSES = {
    pres: { pt: 'presente', en: 'present', lv: 2 },
    imp: { pt: 'imperfeito (imparfait)', en: 'imperfect (imparfait)', lv: 3 },
    fut: { pt: 'futuro (futur simple)', en: 'future (futur simple)', lv: 3 },
    cond: { pt: 'condicional (conditionnel)', en: 'conditional (conditionnel)', lv: 4 },
    pc: { pt: 'passé composé', en: 'passé composé', lv: 3 }
  };
  /** The six forms (je … ils), without the pronoun. */
  function conj(verb, tense) {
    var stem = verb.slice(0, -2);
    switch (tense) {
      case 'pres': return ['e', 'es', 'e', 'ons', 'ez', 'ent'].map(function (e) { return stem + e; });
      case 'imp': return ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map(function (e) { return stem + e; });
      case 'fut': return ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map(function (e) { return verb + e; });
      case 'cond': return ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map(function (e) { return verb + e; });
      default: return ['ai', 'as', 'a', 'avons', 'avez', 'ont'].map(function (a) { return a + ' ' + stem + 'é'; });
    }
  }
  TEST_HOOKS.conj = conj;
  TEST_HOOKS.withPron = withPron;
  (function () {
    var items = [];
    VERBS.forEach(function (verb) {
      var forms = {};
      Object.keys(FTENSES).forEach(function (t) { forms[t] = conj(verb, t); });
      var all = [].concat.apply([], Object.keys(FTENSES).map(function (t) { return forms[t]; }));
      Object.keys(FTENSES).forEach(function (t) {
        for (var p = 0; p < 6; p++) {
          (function (t, p) {
            var right = withPron(p, forms[t][p]);
            items.push({ id: verb + '-' + t + p, level: FTENSES[t].lv, make: function (rand) {
              // Wrong answers keep the same pronoun, so only the verb form gives it away.
              return ask(T('Conjuga "' + verb + '" no ' + FTENSES[t].pt + ', com "' + PRON[p] + '" (' + PRON_PT[p] + ').',
                'Conjugate "' + verb + '" in the ' + FTENSES[t].en + ' with "' + PRON[p] + '".'),
                right, all.filter(function (f) { return f !== forms[t][p]; }).map(function (f) { return withPron(p, f); }), rand);
            } });
          })(t, p);
        }
      });
    });
    listGen('conj', items);
  })();

  // ====================================================== irregular verbs
  var IRREG = rows(`
    être|suis,es,est,sommes,êtes,sont|été|1
    avoir|ai,as,a,avons,avez,ont|eu|1
    aller|vais,vas,va,allons,allez,vont|allé|2
    faire|fais,fais,fait,faisons,faites,font|fait|2
    venir|viens,viens,vient,venons,venez,viennent|venu|3
    pouvoir|peux,peux,peut,pouvons,pouvez,peuvent|pu|3
    vouloir|veux,veux,veut,voulons,voulez,veulent|voulu|3
    savoir|sais,sais,sait,savons,savez,savent|su|3
    prendre|prends,prends,prend,prenons,prenez,prennent|pris|3
    dire|dis,dis,dit,disons,dites,disent|dit|3
    voir|vois,vois,voit,voyons,voyez,voient|vu|3
    mettre|mets,mets,met,mettons,mettez,mettent|mis|3
    lire|lis,lis,lit,lisons,lisez,lisent|lu|3
    écrire|écris,écris,écrit,écrivons,écrivez,écrivent|écrit|3
    boire|bois,bois,boit,buvons,buvez,boivent|bu|4
    dormir|dors,dors,dort,dormons,dormez,dorment|dormi|3
    partir|pars,pars,part,partons,partez,partent|parti|3
    sortir|sors,sors,sort,sortons,sortez,sortent|sorti|3
    connaître|connais,connais,connaît,connaissons,connaissez,connaissent|connu|4
    devoir|dois,dois,doit,devons,devez,doivent|dû|4
    finir|finis,finis,finit,finissons,finissez,finissent|fini|2
    choisir|choisis,choisis,choisit,choisissons,choisissez,choisissent|choisi|3
    manger|mange,manges,mange,mangeons,mangez,mangent|mangé|2
    commencer|commence,commences,commence,commençons,commencez,commencent|commencé|3
    acheter|achète,achètes,achète,achetons,achetez,achètent|acheté|3
    appeler|appelle,appelles,appelle,appelons,appelez,appellent|appelé|4
  `);
  var PARTICIPLES = rows(`
    naître|né
    mourir|mort
    ouvrir|ouvert
    courir|couru
    recevoir|reçu
    vivre|vécu
    croire|cru
    tenir|tenu
  `);
  (function () {
    var items = [];
    IRREG.forEach(function (r) {
      var verb = r[0], forms = r[1].split(','), lv = +r[3];
      for (var p = 0; p < 6; p++) {
        (function (p) {
          items.push({ id: verb + '-pres' + p, level: lv, make: function (rand) {
            return ask(T('Conjuga "' + verb + '" no presente, com "' + PRON[p] + '" (' + PRON_PT[p] + ').', 'Conjugate "' + verb + '" in the present with "' + PRON[p] + '".'),
              withPron(p, forms[p]), forms.filter(function (f) { return f !== forms[p]; }).concat([verb, verb.slice(0, -2) + 'e']).map(function (f) { return withPron(p, f); }), rand);
          } });
        })(p);
      }
    });
    var parts = IRREG.map(function (r) { return [r[0], r[2]]; }).concat(PARTICIPLES);
    parts.forEach(function (r, i) {
      items.push({ id: 'pp-' + r[0], level: 4, make: function (rand) {
        return ask(T('Qual é o particípio passado de "' + r[0] + '"?', 'What is the past participle of the French verb "' + r[0] + '"?'), r[1],
          parts.map(function (o) { return o[1]; }).concat([r[0].slice(0, -2) + 'é', r[0].slice(0, -2) + 'i', r[0].slice(0, -2) + 'u']), rand);
      } });
    });
    listGen('irr', items);
  })();

  // ============================================================== numbers
  var UNITS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  var TENS = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante' };
  /** French number words (traditional spelling): 71 soixante et onze, 80 quatre-vingts, 200 deux cents. */
  function fr(n) {
    if (n <= 16) return UNITS[n];
    if (n < 20) return 'dix-' + UNITS[n - 10];
    if (n < 70) { var t = Math.floor(n / 10), u = n % 10; return TENS[t] + (u === 0 ? '' : u === 1 ? ' et un' : '-' + UNITS[u]); }
    if (n < 80) return 'soixante' + (n === 71 ? ' et onze' : '-' + fr(n - 60));
    if (n < 100) return 'quatre-vingt' + (n === 80 ? 's' : '-' + fr(n - 80));
    if (n < 1000) { var h = Math.floor(n / 100), r = n % 100; return (h === 1 ? 'cent' : fr(h) + ' cent') + (r === 0 ? (h > 1 ? 's' : '') : ' ' + fr(r)); }
    return 'mille';
  }
  TEST_HOOKS.number = fr;
  (function () {
    function lvl(n) { return n <= 20 ? 1 : n < 70 ? 2 : n < 100 ? 3 : n % 100 === 0 ? 3 : 4; }
    function near(n) { return [n + 1, n - 1, n + 10, n - 10, n + 100, n - 100, n + 20, n - 20].filter(function (x) { return x > 0 && x <= 1000 && x !== n; }); }
    var items = [];
    for (var n = 1; n <= 1000; n++) {
      (function (n) {
        items.push({ id: 'w-' + n, level: lvl(n), make: function (rand) {
          return ask(T('Como se escreve ' + n + ' em francês?', 'How do you write ' + n + ' in French?'), fr(n), near(n).map(fr), rand);
        } });
        items.push({ id: 'n-' + n, level: lvl(n), make: function (rand) {
          return ask(T('Que número é "' + fr(n) + '"?', 'Which number is the French "' + fr(n) + '"?'), String(n), near(n).map(String), rand);
        } });
      })(n);
    }
    listGen('num', items);
  })();

  // ================================================================ clock
  function heure(h) { return h === 1 ? 'une heure' : fr(h) + ' heures'; }
  /** "Il est sept heures et quart", "huit heures moins le quart". */
  function clock(h, m) {
    if (m === 0) return 'Il est ' + heure(h);
    if (m === 15) return 'Il est ' + heure(h) + ' et quart';
    if (m === 30) return 'Il est ' + heure(h) + ' et demie';
    if (m === 45) return 'Il est ' + heure(h + 1) + ' moins le quart';
    if (m < 30) return 'Il est ' + heure(h) + ' ' + fr(m);
    return 'Il est ' + heure(h + 1) + ' moins ' + fr(60 - m);
  }
  TEST_HOOKS.clock = clock;
  (function () {
    var items = [];
    for (var h = 1; h <= 10; h++) {
      for (var m = 0; m < 60; m += 5) {
        (function (h, m) {
          var hhmm = h + ':' + (m < 10 ? '0' : '') + m;
          var near = [[h, (m + 30) % 60], [h + 1, m], [h === 1 ? 2 : h - 1, m], [h, (m + 15) % 60], [h, (m + 45) % 60]].filter(function (x) { return x[0] !== h || x[1] !== m; });
          items.push({ id: 'h-' + hhmm, level: m === 0 ? 2 : m % 15 === 0 ? 3 : 4, make: function (rand) {
            return ask(T('Como se diz ' + hhmm + ' em francês?', 'How do you say ' + hhmm + ' in French?'), clock(h, m), near.map(function (x) { return clock(x[0], x[1]); }), rand);
          } });
        })(h, m);
      }
    }
    listGen('clock', items);
  })();

  // ===================================================== phrases & false friends
  // level | question pt | question en | answers "pt~en", right one first
  var PHRASES = rows(`
    1|O que significa "Bonjour"?|What does "Bonjour" mean?|Bom dia / Olá~Good morning / Hello|Boa noite~Good night|Adeus~Goodbye|Obrigado~Thank you
    1|O que significa "Merci"?|What does "Merci" mean?|Obrigado~Thank you|Por favor~Please|Desculpa~Sorry|De nada~You're welcome
    1|O que significa "Au revoir"?|What does "Au revoir" mean?|Adeus~Goodbye|Bom dia~Good morning|Até amanhã~See you tomorrow|Olá~Hello
    1|Como se diz "por favor" em francês?|How do you say "please" in French?|s'il vous plaît~s'il vous plaît|merci~merci|pardon~pardon|bonjour~bonjour
    1|Como se diz "sim" em francês?|How do you say "yes" in French?|oui~oui|non~non|bon~bon|ja~ja
    1|O que significa "Bonne nuit"?|What does "Bonne nuit" mean?|Boa noite (ao deitar)~Good night|Bom dia~Good morning|Boa sorte~Good luck|Bom apetite~Enjoy your meal
    2|O que significa "Comment tu t'appelles ?"|What does "Comment tu t'appelles ?" mean?|Como te chamas?~What's your name?|Quantos anos tens?~How old are you?|Onde moras?~Where do you live?|Como estás?~How are you?
    2|O que significa "Ça va ?"|What does "Ça va ?" mean?|Está tudo bem?~How are you? / All right?|Vamos embora?~Shall we go?|Que horas são?~What time is it?|Onde vais?~Where are you going?
    2|O que significa "J'ai faim"?|What does "J'ai faim" mean?|Tenho fome~I'm hungry|Tenho sono~I'm sleepy|Tenho frio~I'm cold|Tenho medo~I'm scared
    2|O que significa "Quel âge as-tu ?"|What does "Quel âge as-tu ?" mean?|Quantos anos tens?~How old are you?|Como te chamas?~What's your name?|Que horas são?~What time is it?|De onde és?~Where are you from?
    2|O que significa "Excusez-moi"?|What does "Excusez-moi" mean?|Desculpe~Excuse me|Obrigado~Thank you|Bem-vindo~Welcome|Até logo~See you later
    2|O que significa "Bon appétit !"?|What does "Bon appétit !" mean?|Bom apetite!~Enjoy your meal!|Boa viagem!~Have a good trip!|Boa sorte!~Good luck!|Parabéns!~Congratulations!
    2|O que significa "Joyeux anniversaire !"?|What does "Joyeux anniversaire !" mean?|Feliz aniversário!~Happy birthday!|Feliz Natal!~Merry Christmas!|Bom Ano Novo!~Happy New Year!|Boa viagem!~Have a good trip!
    2|O que significa "Joyeux Noël !"?|What does "Joyeux Noël !" mean?|Feliz Natal!~Merry Christmas!|Feliz aniversário!~Happy birthday!|Boa Páscoa!~Happy Easter!|Bom fim de semana!~Have a nice weekend!
    2|Como se diz "não sei" em francês?|How do you say "I don't know" in French?|Je ne sais pas~Je ne sais pas|Je ne veux pas~Je ne veux pas|Je ne peux pas~Je ne peux pas|Je n'ai pas~Je n'ai pas
    3|O que significa "Il fait beau"?|What does "Il fait beau" mean?|Está bom tempo~The weather is nice|Ele é bonito~He is handsome|Ele faz bolos~He makes cakes|Está a chover~It's raining
    3|O que significa "Il pleut"?|What does "Il pleut" mean?|Está a chover~It's raining|Está a nevar~It's snowing|Está calor~It's hot|Está vento~It's windy
    3|O que significa "Je voudrais un café"?|What does "Je voudrais un café" mean?|Queria um café~I would like a coffee|Bebi um café~I drank a coffee|Não gosto de café~I don't like coffee|Vou ao café~I'm going to the café
    3|O que significa "Où sont les toilettes ?"|What does "Où sont les toilettes ?" mean?|Onde é a casa de banho?~Where is the toilet?|Onde é a estação?~Where is the station?|Quanto custa?~How much is it?|Que horas são?~What time is it?
    3|O que significa "C'est combien ?"|What does "C'est combien ?" mean?|Quanto custa?~How much is it?|Quantos são?~How many are there?|Quando é?~When is it?|Quem é?~Who is it?
    3|Completa: "Je ___ portugais."|Complete: "Je ___ portugais."|suis~suis|es~es|est~est|sommes~sommes
    3|Completa: "Nous ___ deux chats."|Complete: "Nous ___ deux chats."|avons~avons|avez~avez|ont~ont|sommes~sommes
    3|Qual é o feminino de "acteur"?|What is the feminine of the French "acteur"?|actrice~actrice|acteuse~acteuse|acteure~acteure|actresse~actresse
    3|Qual é o feminino de "chanteur"?|What is the feminine of the French "chanteur"?|chanteuse~chanteuse|chantrice~chantrice|chanteure~chanteure|chanteurine~chanteurine
    3|Qual é o feminino de "beau"?|What is the feminine of the French "beau"?|belle~belle|beaue~beaue|bonne~bonne|bele~bele
    3|Qual é o feminino de "heureux"?|What is the feminine of the French "heureux"?|heureuse~heureuse|heureuxe~heureuxe|heureusse~heureusse|heureure~heureure
    3|Qual é o plural de "cheval"?|What is the plural of the French "cheval"?|chevaux~chevaux|chevals~chevals|chevales~chevales|chevaus~chevaus
    3|Qual é o plural de "œil"?|What is the plural of the French "œil"?|yeux~yeux|œils~œils|œilles~œilles|œux~œux
    4|"Une librairie" é…|"Une librairie" is…|uma livraria~a bookshop|uma biblioteca~a library|uma papelaria~a stationer's|uma loja de roupa~a clothes shop
    4|"Le collège", em França, é…|"Le collège" in France is…|a escola do 6.º ao 9.º ano~lower secondary school|a universidade~university|o colégio interno~boarding school|o jardim de infância~nursery school
    4|"Rester" significa…|"Rester" means…|ficar~to stay|descansar~to rest|restaurar~to restore|arrastar~to drag
    4|"Un pain" é…|"Un pain" is…|um pão~a loaf of bread|uma dor~a pain|um pano~a cloth|um pai~a father
    4|"Attendre" significa…|"Attendre" means…|esperar~to wait|atender~to answer|atentar~to pay attention|entender~to understand
    4|"Large", em francês, significa…|In French, "large" means…|largo~wide|grande~big|comprido~long|alto~tall
    4|"Le magasin" é…|"Le magasin" is…|a loja~the shop|a revista~the magazine|o mago~the wizard|o mágico~the magician
    4|"Un journal" é…|"Un journal" is…|um jornal~a newspaper|uma joia~a jewel|uma jornada~a journey|um dia~a day
    4|"Sauter" significa…|"Sauter" means…|saltar~to jump|assaltar~to rob|suar~to sweat|soltar~to release
    4|"La salade" pode ser…|"La salade" can be…|a alface ou a salada~lettuce or salad|o sal~salt|a sala~the living room|a saúde~health
  `);
  (function () {
    var items = PHRASES.map(function (r, i) {
      var answers = r.slice(3).map(function (a) { var x = a.split('~'); return T(x[0], x[1]); });
      return { id: 'ph-' + i, level: +r[0], make: function (rand) { return build(T(r[1], r[2]), answers, rand); } };
    });
    listGen('phr', items);
  })();

  // ------------------------------------------------------------------- api
  var MAX_WEIGHT = 45;
  // French is taught from 7.º ano (about 12 years old). Younger players get the
  // children's French questions in js/kids.js instead. One age per level.
  var MIN_AGE = { voc: [12, 12, 13, 14], art: [12, 12, 13, 13], conj: [12, 12, 14, 14], irr: [12, 13, 14, 15], num: [12, 12, 13, 13], clock: [12, 12, 13, 14], phr: [12, 12, 13, 14] };
  function minAge(g, level) { var m = MIN_AGE[g.id] || [12, 12, 13, 14]; return m[Math.max(1, Math.min(4, level)) - 1]; }
  /** A French question at a level (1–4), or null; with `age`, only what is taught by then. */
  function make(level, rand, age) {
    var gens = GENS.filter(function (g) { return age == null || minAge(g, level) <= age; });
    while (gens.length) {
      var w = gens.map(function (g) { return Math.min(MAX_WEIGHT, Math.sqrt(g.count)) * g.weight; });
      var r = rand() * w.reduce(function (a, b) { return a + b; }, 0), k = 0;
      while (k < gens.length - 1 && r > w[k]) { r -= w[k]; k++; }
      var q = gens[k].make(rand, level);
      if (q) { q.minAge = minAge(gens[k], level); return q; }
      gens.splice(k, 1);
    }
    return null;
  }
  function counts() {
    var out = { total: 0, generators: {} };
    GENS.forEach(function (g) { out.total += g.count; out.generators[g.id] = g.count; });
    return out;
  }

  var api = { GENS: GENS, make: make, counts: counts, minAge: minAge, WORDS: FR, _: TEST_HOOKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PensaFrench = api;
})(this);

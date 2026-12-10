/* Pensatempo — Music questions (every age).
 *
 * Instruments and sounds for young children; then what Educação Musical
 * teaches in the 2.º ciclo (the stave, note values, dynamics, tempo, the
 * families of instruments, composers), and later music history, Portuguese
 * music and theory. Each row: minimum age | level (1 easy … 4 genius) |
 * pt question | en question | answers as pt~en (the first one is right).
 *
 * make(level, rand, age) returns a question in the same shape as the other
 * banks ({ key, topic, q:{pt,en}, options:[{pt,en}×4], correct, minAge }),
 * only from rows a player of `age` is old enough for (adults: all of them).
 */
(function (root) {
  'use strict';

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
    5|1|Qual destes é um instrumento musical?|Which of these is a musical instrument?|🥁 Tambor~🥁 Drum|🍎 Maçã~🍎 Apple|🚗 Carro~🚗 Car|🐶 Cão~🐶 Dog
    5|1|Que instrumento é este? 🎹|Which instrument is this? 🎹|Piano~Piano|Tambor~Drum|Guitarra~Guitar|Trompete~Trumpet
    5|1|Que instrumento é este? 🥁|Which instrument is this? 🥁|Tambor~Drum|Piano~Piano|Violino~Violin|Flauta~Flute
    6|1|Que instrumento é este? 🎸|Which instrument is this? 🎸|Guitarra~Guitar|Piano~Piano|Tambor~Drum|Trompete~Trumpet
    6|1|Que instrumento é este? 🎻|Which instrument is this? 🎻|Violino~Violin|Piano~Piano|Tambor~Drum|Flauta~Flute
    7|1|Que instrumento é este? 🎺|Which instrument is this? 🎺|Trompete~Trumpet|Violino~Violin|Piano~Piano|Tambor~Drum
    8|1|Que instrumento é este? 🎷|Which instrument is this? 🎷|Saxofone~Saxophone|Trompete~Trumpet|Violino~Violin|Acordeão~Accordion
    5|1|Com que parte do corpo ouvimos a música?|Which part of the body do we hear music with?|Os ouvidos~Our ears|Os olhos~Our eyes|O nariz~Our nose|Os pés~Our feet
    5|1|Qual destes sons é o mais forte?|Which of these sounds is the loudest?|Um trovão~A clap of thunder|Um sussurro~A whisper|Uma folha a cair~A leaf falling|Um gato a ronronar~A cat purring
    5|1|Qual destes sons é o mais suave?|Which of these sounds is the softest?|Um sussurro~A whisper|Um trovão~A clap of thunder|A sirene de uma ambulância~An ambulance siren|A buzina de um camião~A lorry's horn
    5|1|Como se chama a canção que se canta para adormecer um bebé?|What is a song sung to send a baby to sleep called?|Canção de embalar~Lullaby|Hino~Anthem|Marcha~March|Fado~Fado
    6|1|Como se chama um grupo de pessoas que cantam juntas?|What do we call a group of people singing together?|Coro~Choir|Equipa~Team|Fila~Queue|Plateia~Audience
    6|1|Que instrumento toca um pianista?|Which instrument does a pianist play?|Piano~Piano|Violino~Violin|Tambor~Drum|Flauta~Flute
    6|1|Que instrumento toca um violinista?|Which instrument does a violinist play?|Violino~Violin|Piano~Piano|Guitarra~Guitar|Trompete~Trumpet
    6|1|Qual destes instrumentos se toca a soprar?|Which of these instruments do you play by blowing?|Flauta~Flute|Tambor~Drum|Violino~Violin|Piano~Piano
    6|1|Qual destes instrumentos se toca a bater com baquetas?|Which of these instruments do you play by hitting it with sticks?|Tambor~Drum|Flauta~Flute|Violino~Violin|Trompete~Trumpet
    6|1|Qual destes instrumentos tem teclas?|Which of these instruments has keys?|Piano~Piano|Tambor~Drum|Violino~Violin|Guitarra~Guitar
    6|1|Que instrumento se abana para fazer som, com sementes ou bolinhas lá dentro?|Which instrument do you shake to make a sound, with seeds or beads inside?|Maracas~Maracas|Piano~Piano|Trompete~Trumpet|Violino~Violin
    6|1|Qual destes animais faz o som mais agudo?|Which of these animals makes the highest sound?|Um passarinho~A little bird|Um leão~A lion|Uma vaca~A cow|Um urso~A bear
    7|1|Qual destes animais faz o som mais grave?|Which of these animals makes the deepest sound?|Um leão~A lion|Um rato~A mouse|Um passarinho~A little bird|Um pintainho~A chick
    7|1|Quantas notas musicais diferentes há na escala dó, ré, mi…?|How many different notes are there in the scale do, re, mi…?|7~7|3~3|5~5|10~10
    7|1|Que nota vem logo a seguir a dó?|Which note comes right after do?|Ré~Re|Mi~Mi|Si~Ti|Fá~Fa
    8|1|Que nota vem logo antes de sol?|Which note comes right before sol?|Fá~Fa|Lá~La|Mi~Mi|Ré~Re
    7|1|Como se chama a pessoa que dirige uma orquestra?|What do we call the person who leads an orchestra?|Maestro~Conductor|Treinador~Coach|Árbitro~Referee|Piloto~Pilot
    7|1|Que instrumento toca um baterista?|Which instrument does a drummer play?|Bateria~Drum kit|Piano~Piano|Violino~Violin|Flauta~Flute
    7|1|Quando batemos palmas a acompanhar uma música, estamos a seguir o seu…|When we clap along to a song, we are following its…|Ritmo~Rhythm|Cheiro~Smell|Tamanho~Size|Cor~Colour
    8|1|Qual destes instrumentos tem cordas?|Which of these instruments has strings?|Guitarra~Guitar|Tambor~Drum|Flauta~Flute|Trompete~Trumpet
    8|1|Qual destes instrumentos tem um fole que se abre e fecha?|Which of these instruments has bellows that open and close?|Acordeão~Accordion|Violino~Violin|Trompete~Trumpet|Tambor~Drum
    8|1|Como se chama quem inventa e escreve músicas?|What do we call someone who makes up and writes music?|Compositor~Composer|Pintor~Painter|Arquiteto~Architect|Bailarino~Dancer
    8|1|Qual destes é um instrumento tradicional português?|Which of these is a traditional Portuguese instrument?|Cavaquinho~Cavaquinho|Balalaica~Balalaika|Sitar~Sitar|Didjeridu~Didgeridoo
    9|1|Qual destes instrumentos é de percussão?|Which of these is a percussion instrument?|Xilofone~Xylophone|Flauta~Flute|Violino~Violin|Trompete~Trumpet
    9|1|Como se chama a música que representa um país e se toca em cerimónias oficiais?|What is the piece of music that stands for a country and is played at official ceremonies called?|Hino nacional~National anthem|Canção de embalar~Lullaby|Fado~Fado|Marcha popular~Folk march
    9|1|Como se chama o hino nacional de Portugal?|What is Portugal's national anthem called?|A Portuguesa~A Portuguesa|Grândola, Vila Morena~Grândola, Vila Morena|Hino da Alegria~Ode to Joy|Canção do Mar~Canção do Mar
    10|1|Quantas linhas tem a pauta musical?|How many lines does a musical stave have?|5~5|4~4|6~6|7~7
    10|2|Qual destes instrumentos de cordas é o maior e tem o som mais grave?|Which of these string instruments is the largest and sounds the lowest?|Contrabaixo~Double bass|Violino~Violin|Viola d'arco~Viola|Violoncelo~Cello
    10|1|Como se chama o conjunto de cinco linhas onde se escrevem as notas?|What are the five lines that notes are written on called?|Pauta (pentagrama)~Stave (staff)|Compasso~Bar|Clave~Clef|Pausa~Rest
    10|1|Que símbolo se põe no início da pauta para dar nome às notas, como este? 🎼|Which symbol goes at the start of the stave to name the notes, like this one? 🎼|Clave~Clef|Pausa~Rest|Ligadura~Tie|Barra de compasso~Bar line
    10|1|Qual destas figuras musicais dura mais tempo?|Which of these notes lasts the longest?|Semibreve~Semibreve|Mínima~Minim|Semínima~Crotchet|Colcheia~Quaver
    10|2|Quantas semínimas valem o mesmo que uma mínima?|How many crotchets last as long as a minim?|2~2|4~4|1~1|8~8
    10|2|Quantos tempos vale uma semibreve, num compasso de 4/4?|How many beats is a semibreve worth, in 4/4 time?|4~4|2~2|1~1|3~3
    10|2|Qual destas figuras vale metade de uma semínima?|Which of these notes is worth half a crotchet?|Colcheia~Quaver|Mínima~Minim|Semibreve~Semibreve|Semicolcheia~Semiquaver
    11|2|Quantas semicolcheias valem o mesmo que uma semínima?|How many semiquavers last as long as a crotchet?|4~4|2~2|8~8|16~16
    10|2|Como se chama um silêncio escrito na pauta?|What is a written silence in music called?|Pausa~Rest|Clave~Clef|Nota~Note|Compasso~Bar
    10|1|A que família de instrumentos pertence o violino?|Which family of instruments does the violin belong to?|Cordas~Strings|Sopros~Wind|Percussão~Percussion|Teclas~Keyboards
    10|1|A que família de instrumentos pertence o trompete?|Which family of instruments does the trumpet belong to?|Metais~Brass|Cordas~Strings|Percussão~Percussion|Madeiras~Woodwind
    10|1|A que família de instrumentos pertencem os tímpanos?|Which family of instruments do the timpani belong to?|Percussão~Percussion|Cordas~Strings|Metais~Brass|Madeiras~Woodwind
    10|1|Qual destes instrumentos pertence à família das madeiras?|Which of these instruments belongs to the woodwind family?|Clarinete~Clarinet|Trompete~Trumpet|Trombone~Trombone|Tuba~Tuba
    10|1|Numa partitura, o que quer dizer «forte» (f)?|In a score, what does "forte" (f) mean?|Tocar com muita intensidade~Play loudly|Tocar devagar~Play slowly|Tocar depressa~Play fast|Tocar com pouca intensidade~Play softly
    10|2|Numa partitura, o que quer dizer «piano» (p)?|In a score, what does "piano" (p) mean?|Tocar com pouca intensidade~Play softly|Tocar com muita intensidade~Play loudly|Tocar ao piano~Play it on the piano|Tocar depressa~Play fast
    11|2|O que quer dizer «crescendo»?|What does "crescendo" mean?|Aumentar a intensidade aos poucos~Get gradually louder|Diminuir a intensidade aos poucos~Get gradually softer|Parar de repente~Stop suddenly|Repetir desde o início~Repeat from the beginning
    11|2|Como se chama a velocidade a que se toca uma música?|What is the speed at which a piece of music is played called?|Andamento~Tempo|Timbre~Timbre|Dinâmica~Dynamics|Altura~Pitch
    10|2|Que característica do som nos deixa distinguir uma flauta de um violino a tocar a mesma nota?|Which property of sound lets us tell a flute from a violin playing the same note?|Timbre~Timbre|Altura~Pitch|Intensidade~Loudness|Duração~Duration
    10|2|Que característica do som distingue um som agudo de um som grave?|Which property of sound tells a high sound from a low one?|Altura~Pitch|Timbre~Timbre|Intensidade~Loudness|Duração~Duration
    10|1|Como se chama o grande grupo de músicos com cordas, sopros e percussão, dirigido por um maestro?|What is the large group of musicians with strings, wind and percussion, led by a conductor, called?|Orquestra~Orchestra|Coro~Choir|Quarteto~Quartet|Dueto~Duet
    10|1|O que é uma partitura?|What is a score?|A música escrita, com as notas de cada instrumento~Written music, with the notes for each instrument|Um tipo de instrumento~A kind of instrument|Uma dança~A dance|Um concerto ao vivo~A live concert
    10|2|Como se chama uma canção cantada por várias vozes que entram umas depois das outras, como o «Frère Jacques»?|What is a song sung by several voices coming in one after another, like "Frère Jacques", called?|Cânone~Canon (round)|Refrão~Refrain|Ária~Aria|Dueto~Duet
    10|1|Qual destes é um estilo musical do Brasil?|Which of these is a style of music from Brazil?|Samba~Samba|Fado~Fado|Flamenco~Flamenco|Tango~Tango
    10|1|Na obra «Pedro e o Lobo», de Prokofiev, que instrumento faz de pássaro?|In Prokofiev's "Peter and the Wolf", which instrument plays the bird?|Flauta~Flute|Fagote~Bassoon|Oboé~Oboe|Clarinete~Clarinet
    11|2|Em «Pedro e o Lobo», que instrumentos fazem de lobo?|In "Peter and the Wolf", which instruments play the wolf?|As trompas~The horns|Os violinos~The violins|O fagote~The bassoon|Os tímpanos~The timpani
    10|2|Quem compôs «O Carnaval dos Animais»?|Who composed "The Carnival of the Animals"?|Camille Saint-Saëns~Camille Saint-Saëns|Wolfgang Amadeus Mozart~Wolfgang Amadeus Mozart|Antonio Vivaldi~Antonio Vivaldi|Johann Sebastian Bach~Johann Sebastian Bach
    11|2|Que compositor austríaco, menino-prodígio, escreveu a ópera «A Flauta Mágica»?|Which Austrian child prodigy composer wrote the opera "The Magic Flute"?|Wolfgang Amadeus Mozart~Wolfgang Amadeus Mozart|Ludwig van Beethoven~Ludwig van Beethoven|Johann Sebastian Bach~Johann Sebastian Bach|Frédéric Chopin~Frédéric Chopin
    11|2|Que compositor continuou a compor depois de ficar surdo?|Which composer kept on composing after going deaf?|Ludwig van Beethoven~Ludwig van Beethoven|Wolfgang Amadeus Mozart~Wolfgang Amadeus Mozart|Antonio Vivaldi~Antonio Vivaldi|Frédéric Chopin~Frédéric Chopin
    11|2|Quem compôs «As Quatro Estações»?|Who composed "The Four Seasons"?|Antonio Vivaldi~Antonio Vivaldi|Wolfgang Amadeus Mozart~Wolfgang Amadeus Mozart|Ludwig van Beethoven~Ludwig van Beethoven|Piotr Tchaikovsky~Pyotr Tchaikovsky
    11|2|Quantos músicos tem um quarteto?|How many musicians are there in a quartet?|4~4|3~3|5~5|8~8
    11|2|Quantas cordas tem um violino?|How many strings does a violin have?|4~4|6~6|3~3|8~8
    11|2|Quantas cordas tem uma guitarra clássica?|How many strings does a classical guitar have?|6~6|4~4|5~5|12~12
    11|2|Como se chama a vara com crinas com que se tocam as cordas do violino?|What is the stick with horsehair used to play the violin's strings called?|Arco~Bow|Baqueta~Drumstick|Palheta~Plectrum|Batuta~Baton
    11|2|Como se chama o pauzinho que o maestro usa para dirigir a orquestra?|What is the little stick the conductor uses to lead the orchestra called?|Batuta~Baton|Arco~Bow|Baqueta~Drumstick|Palheta~Plectrum
    11|2|Como se chamam as linhas verticais que dividem a pauta em compassos?|What are the vertical lines that divide the stave into bars called?|Barras de compasso~Bar lines|Claves~Clefs|Ligaduras~Ties|Pausas~Rests
    11|2|Na clave de sol, que nota fica na segunda linha da pauta, a contar de baixo?|In the treble clef, which note sits on the second line of the stave, counting from the bottom?|Sol~Sol (G)|Dó~Do (C)|Mi~Mi (E)|Fá~Fa (F)
    11|2|Quantos tempos tem cada compasso de uma valsa?|How many beats are there in each bar of a waltz?|3~3|2~2|4~4|5~5
    11|2|Se a semínima vale um tempo, quanto vale a colcheia?|If a crotchet is one beat, how long is a quaver?|Meio tempo~Half a beat|Um tempo~One beat|Dois tempos~Two beats|Quatro tempos~Four beats
    11|2|O que faz um ponto de aumentação colocado depois de uma nota?|What does a dot placed after a note do?|Acrescenta-lhe metade da sua duração~Adds half of its length|Duplica a sua duração~Doubles its length|Torna-a mais aguda~Makes it higher|Torna-a mais forte~Makes it louder
    11|2|Qual destes instrumentos de cordas tem o som mais agudo?|Which of these string instruments has the highest sound?|Violino~Violin|Viola d'arco~Viola|Violoncelo~Cello|Contrabaixo~Double bass
    11|2|Numa partitura, o que quer dizer «allegro»?|In a score, what does "allegro" mean?|Rápido e alegre~Fast and lively|Devagar~Slowly|Com pouca intensidade~Softly|Em silêncio~In silence
    11|2|Na notação por letras, que nota é o C?|In letter names, which note is C?|Dó~Do|Ré~Re|Lá~La|Si~Ti
    12|3|Qual destes andamentos é o mais lento?|Which of these tempos is the slowest?|Largo~Largo|Allegro~Allegro|Presto~Presto|Moderato~Moderato
    12|2|O que é um dueto?|What is a duet?|Uma música para dois intérpretes~A piece for two performers|Uma música para três intérpretes~A piece for three performers|Uma música para um só intérprete~A piece for a single performer|Uma música para orquestra~A piece for orchestra
    12|2|Como se chama a parte de uma canção que se repete várias vezes, entre as estrofes?|What is the part of a song that comes back several times, between the verses, called?|Refrão~Chorus (refrain)|Solo~Solo|Introdução~Intro|Cadência~Cadence
    12|2|Que compositor russo escreveu «O Lago dos Cisnes» e «O Quebra-Nozes»?|Which Russian composer wrote "Swan Lake" and "The Nutcracker"?|Piotr Tchaikovsky~Pyotr Tchaikovsky|Sergei Prokofiev~Sergei Prokofiev|Igor Stravinsky~Igor Stravinsky|Nikolai Rimsky-Korsakov~Nikolai Rimsky-Korsakov
    12|2|Que melodia de Beethoven é o hino da União Europeia?|Which Beethoven tune is the anthem of the European Union?|O «Hino da Alegria», da 9.ª Sinfonia~"Ode to Joy", from the Ninth Symphony|«Para Elisa»~"Für Elise"|A «Sonata ao Luar»~The "Moonlight Sonata"|A «Marcha Turca»~The "Turkish March"
    12|2|Em que cidade nasceu Mozart?|In which city was Mozart born?|Salzburgo~Salzburg|Viena~Vienna|Bona~Bonn|Paris~Paris
    12|2|Que género musical português foi declarado Património Cultural Imaterial da Humanidade pela UNESCO em 2011?|Which Portuguese music genre was declared Intangible Cultural Heritage of Humanity by UNESCO in 2011?|Fado~Fado|Vira~Vira|Corridinho~Corridinho|Chula~Chula
    12|2|Como se chama o canto coral tradicional do Alentejo, Património Cultural Imaterial da Humanidade desde 2014?|What is the traditional choral singing of the Alentejo, Intangible Cultural Heritage of Humanity since 2014, called?|Cante alentejano~Cante alentejano|Vira~Vira|Corridinho~Corridinho|Chula~Chula
    12|2|Quem é conhecida como a «Rainha do Fado»?|Who is known as the "Queen of Fado"?|Amália Rodrigues~Amália Rodrigues|Florbela Espanca~Florbela Espanca|Sophia de Mello Breyner Andresen~Sophia de Mello Breyner Andresen|Maria de Lourdes Pintasilgo~Maria de Lourdes Pintasilgo
    12|2|Que instrumento de 12 cordas, com caixa em forma de pera, acompanha o fado?|Which 12-string instrument with a pear-shaped body goes with fado?|Guitarra portuguesa~Portuguese guitar|Cavaquinho~Cavaquinho|Banjo~Banjo|Harpa~Harp
    12|2|Que cantor português venceu o Festival Eurovisão da Canção em 2017?|Which Portuguese singer won the Eurovision Song Contest in 2017?|Salvador Sobral~Salvador Sobral|Paulo de Carvalho~Paulo de Carvalho|Carlos do Carmo~Carlos do Carmo|Rui Veloso~Rui Veloso
    12|2|Quem compôs a música do hino nacional, «A Portuguesa»?|Who composed the music of the national anthem, "A Portuguesa"?|Alfredo Keil~Alfredo Keil|Henrique Lopes de Mendonça~Henrique Lopes de Mendonça|José Afonso~José Afonso|Luís de Camões~Luís de Camões
    12|2|Qual destes estilos de música nasceu nos Estados Unidos e usa muito a improvisação?|Which of these music styles was born in the United States and uses lots of improvisation?|Jazz~Jazz|Fado~Fado|Flamenco~Flamenco|Tango~Tango
    12|2|De que país é o flamenco?|Which country does flamenco come from?|Espanha~Spain|México~Mexico|Itália~Italy|Argentina~Argentina
    12|2|De que país é o tango?|Which country does the tango come from?|Argentina~Argentina|Espanha~Spain|Brasil~Brazil|Cuba~Cuba
    12|3|Que instrumento de percussão tradicional, quadrado e tocado sobretudo por mulheres, é típico da Beira Baixa?|Which square traditional percussion instrument, played mostly by women, is typical of the Beira Baixa?|Adufe~Adufe|Bombo~Bass drum|Castanholas~Castanets|Pandeireta~Tambourine
    12|3|Que instrumentos formam um quarteto de cordas?|Which instruments make up a string quartet?|Dois violinos, uma viola d'arco e um violoncelo~Two violins, a viola and a cello|Quatro violinos~Four violins|Violino, viola, violoncelo e contrabaixo~Violin, viola, cello and double bass|Guitarra, baixo, bateria e piano~Guitar, bass, drums and piano
    12|3|Que compositor polaco escreveu sobretudo música para piano?|Which Polish composer wrote mostly piano music?|Frédéric Chopin~Frédéric Chopin|Antonio Vivaldi~Antonio Vivaldi|Piotr Tchaikovsky~Pyotr Tchaikovsky|Johann Sebastian Bach~Johann Sebastian Bach
    12|2|Que banda de Liverpool tinha John Lennon e Paul McCartney?|Which Liverpool band had John Lennon and Paul McCartney in it?|The Beatles~The Beatles|The Rolling Stones~The Rolling Stones|Queen~Queen|ABBA~ABBA
    13|2|Que canção de José Afonso foi a senha para as tropas avançarem na Revolução do 25 de Abril de 1974?|Which José Afonso song was the signal for the troops to move in the 25 April 1974 Revolution?|«Grândola, Vila Morena»~"Grândola, Vila Morena"|«Canção do Mar»~"Canção do Mar"|«Uma Casa Portuguesa»~"Uma Casa Portuguesa"|«A Portuguesa»~"A Portuguesa"
    14|3|Que canção de Paulo de Carvalho, passada na rádio, foi a primeira senha da Revolução do 25 de Abril?|Which Paulo de Carvalho song, played on the radio, was the first signal of the 25 April Revolution?|«E Depois do Adeus»~"E Depois do Adeus"|«Canção do Mar»~"Canção do Mar"|«Uma Casa Portuguesa»~"Uma Casa Portuguesa"|«Lisboa, Menina e Moça»~"Lisboa, Menina e Moça"
    13|3|Com que canção Salvador Sobral venceu a Eurovisão em 2017?|With which song did Salvador Sobral win Eurovision in 2017?|«Amar pelos Dois»~"Amar pelos Dois"|«E Depois do Adeus»~"E Depois do Adeus"|«Canção do Mar»~"Canção do Mar"|«Grândola, Vila Morena»~"Grândola, Vila Morena"
    13|3|Que compositor alemão do Barroco escreveu os «Concertos Brandeburgueses»?|Which German Baroque composer wrote the "Brandenburg Concertos"?|Johann Sebastian Bach~Johann Sebastian Bach|Wolfgang Amadeus Mozart~Wolfgang Amadeus Mozart|Ludwig van Beethoven~Ludwig van Beethoven|Frédéric Chopin~Frédéric Chopin
    13|3|A que período da história da música pertencem Bach e Vivaldi?|Which period of music history do Bach and Vivaldi belong to?|Barroco~Baroque|Romantismo~Romantic|Classicismo~Classical|Renascimento~Renaissance
    13|3|A que período da história da música pertencem Mozart e Haydn?|Which period of music history do Mozart and Haydn belong to?|Classicismo~Classical|Barroco~Baroque|Romantismo~Romantic|Renascimento~Renaissance
    14|3|A que período da história da música pertencem Chopin e Tchaikovsky?|Which period of music history do Chopin and Tchaikovsky belong to?|Romantismo~Romantic|Barroco~Baroque|Classicismo~Classical|Renascimento~Renaissance
    13|3|Como se chama a obra em que cantores e orquestra representam uma história em palco, com cenários e figurinos?|What is the work in which singers and an orchestra act out a story on stage, with sets and costumes, called?|Ópera~Opera|Sinfonia~Symphony|Sonata~Sonata|Concerto~Concerto
    13|3|Como se chama uma grande obra para orquestra, normalmente em quatro andamentos?|What is a large work for orchestra, usually in four movements, called?|Sinfonia~Symphony|Ópera~Opera|Ária~Aria|Fado~Fado
    13|3|Como se chama uma obra em que um instrumento solista toca acompanhado pela orquestra?|What is a work in which a solo instrument plays with the orchestra called?|Concerto~Concerto|Sinfonia~Symphony|Ópera~Opera|Quarteto~Quartet
    13|3|O que faz um sustenido (♯) a uma nota?|What does a sharp (♯) do to a note?|Sobe-a meio tom~Raises it a semitone|Desce-a meio tom~Lowers it a semitone|Torna-a mais longa~Makes it longer|Torna-a mais forte~Makes it louder
    13|3|O que faz um bemol (♭) a uma nota?|What does a flat (♭) do to a note?|Desce-a meio tom~Lowers it a semitone|Sobe-a meio tom~Raises it a semitone|Torna-a mais longa~Makes it longer|Torna-a mais forte~Makes it louder
    13|3|Como se chama a distância entre duas notas com o mesmo nome, como um dó e o dó seguinte?|What is the distance between two notes with the same name, such as one C and the next, called?|Oitava~Octave|Escala~Scale|Compasso~Bar|Acorde~Chord
    13|3|Como se chama um conjunto de três ou mais notas tocadas ao mesmo tempo?|What are three or more notes played at the same time called?|Acorde~Chord|Escala~Scale|Melodia~Melody|Compasso~Bar
    13|3|Qual destas vozes femininas é a mais aguda?|Which of these female voices is the highest?|Soprano~Soprano|Meio-soprano~Mezzo-soprano|Contralto~Contralto|Alto~Alto
    13|3|Qual destas vozes masculinas é a mais grave?|Which of these male voices is the lowest?|Baixo~Bass|Tenor~Tenor|Barítono~Baritone|Contratenor~Countertenor
    14|3|Que escala maior não tem sustenidos nem bemóis?|Which major scale has no sharps or flats?|Dó maior~C major|Sol maior~G major|Fá maior~F major|Ré maior~D major
    14|3|Quantos meios-tons tem uma oitava?|How many semitones are there in an octave?|12~12|8~8|7~7|10~10
    14|3|Quantas teclas tem um piano acústico moderno?|How many keys does a modern acoustic piano have?|88~88|64~64|100~100|52~52
    14|3|Qual destes instrumentos de sopro é feito de metal mas pertence às madeiras?|Which of these wind instruments is made of metal but belongs to the woodwind family?|Saxofone~Saxophone|Trompete~Trumpet|Trombone~Trombone|Tuba~Tuba
    14|3|Qual destes instrumentos tem palheta dupla?|Which of these instruments has a double reed?|Oboé~Oboe|Clarinete~Clarinet|Saxofone~Saxophone|Flauta transversal~Flute
    14|3|Qual é o instrumento mais grave da família dos metais, na orquestra?|Which is the lowest instrument of the brass family in the orchestra?|Tuba~Tuba|Trompete~Trumpet|Trompa~French horn|Trombone~Trombone
    14|3|Qual destes instrumentos NÃO é de cordas?|Which of these instruments is NOT a string instrument?|Fagote~Bassoon|Harpa~Harp|Violoncelo~Cello|Bandolim~Mandolin
    14|3|Que guitarrista tornou célebre a guitarra portuguesa a solo, com obras como «Verdes Anos»?|Which guitarist made the solo Portuguese guitar famous, with pieces like "Verdes Anos"?|Carlos Paredes~Carlos Paredes|Rui Veloso~Rui Veloso|José Afonso~José Afonso|Carlos do Carmo~Carlos do Carmo
    14|3|Que músico é conhecido como o «pai do rock português»?|Which musician is known as the "father of Portuguese rock"?|Rui Veloso~Rui Veloso|José Afonso~José Afonso|Carlos Paredes~Carlos Paredes|Carlos do Carmo~Carlos do Carmo
    14|3|Que compositor francês escreveu o «Bolero», em que a mesma melodia se repete cada vez mais forte?|Which French composer wrote "Boléro", in which the same tune repeats louder and louder?|Maurice Ravel~Maurice Ravel|Claude Debussy~Claude Debussy|Camille Saint-Saëns~Camille Saint-Saëns|Georges Bizet~Georges Bizet
    14|3|Que ópera de Bizet tem como personagem principal uma cigana de Sevilha?|Which Bizet opera has a Romani woman from Seville as its main character?|«Carmen»~"Carmen"|«A Flauta Mágica»~"The Magic Flute"|«Aida»~"Aida"|«La Traviata»~"La Traviata"
    14|3|Em que país nasceu o reggae?|In which country was reggae born?|Jamaica~Jamaica|Cuba~Cuba|Brasil~Brazil|Estados Unidos~United States
    14|3|De que país eram os ABBA?|Which country were ABBA from?|Suécia~Sweden|Noruega~Norway|Dinamarca~Denmark|Finlândia~Finland
    14|2|Quem era o vocalista dos Queen?|Who was the lead singer of Queen?|Freddie Mercury~Freddie Mercury|Mick Jagger~Mick Jagger|Elvis Presley~Elvis Presley|David Bowie~David Bowie
    14|2|Quem era conhecido como «o Rei do Rock»?|Who was known as "the King of Rock and Roll"?|Elvis Presley~Elvis Presley|Michael Jackson~Michael Jackson|Freddie Mercury~Freddie Mercury|John Lennon~John Lennon
    14|2|Quem era conhecido como «o Rei da Pop»?|Who was known as "the King of Pop"?|Michael Jackson~Michael Jackson|Elvis Presley~Elvis Presley|Freddie Mercury~Freddie Mercury|John Lennon~John Lennon
    15|4|O que indica o número de baixo de uma indicação de compasso como 3/4?|What does the bottom number of a time signature like 3/4 tell you?|A figura que vale um tempo (aqui, a semínima)~The note value of one beat (here, a crotchet)|Quantos tempos tem o compasso~How many beats there are in the bar|A velocidade da música~How fast the music goes|Quantas vezes se repete~How many times it repeats
    15|4|O que indica a indicação de compasso 6/8?|What does a 6/8 time signature tell you?|Que cada compasso tem o valor de seis colcheias~That each bar holds six quavers|Que cada compasso tem seis semínimas~That each bar holds six crotchets|Que cada compasso tem oito tempos~That each bar has eight beats|Que cada compasso tem seis mínimas~That each bar holds six minims
    15|4|Como se chama a nota que dá nome a uma escala e onde a música costuma terminar?|What is the note that names a scale and where the music usually ends called?|Tónica~Tonic|Dominante~Dominant|Sensível~Leading note|Mediante~Mediant
    15|4|Na escala de dó maior, que nota é a dominante (o 5.º grau)?|In the scale of C major, which note is the dominant (the 5th degree)?|Sol~Sol (G)|Fá~Fa (F)|Lá~La (A)|Mi~Mi (E)
    15|4|O que é um intervalo de terceira maior?|What is a major third?|Duas notas a dois tons de distância, como dó–mi~Two notes two tones apart, like C–E|Duas notas a um tom e meio de distância, como dó–mi♭~Two notes a tone and a half apart, like C–E♭|Três notas tocadas ao mesmo tempo~Three notes played together|Três tempos de silêncio~Three beats of silence
    15|4|O que distingue um acorde maior de um acorde menor?|What tells a major chord from a minor chord?|A terceira: maior no acorde maior, menor no acorde menor~The third: major in a major chord, minor in a minor one|O número de notas~The number of notes|A velocidade a que se toca~How fast it is played|O instrumento que o toca~The instrument playing it
    15|4|A que frequência se afina normalmente a nota lá de referência (lá 3, ou A4)?|At what frequency is the reference note A (A4) usually tuned?|440 Hz~440 Hz|261 Hz~261 Hz|500 Hz~500 Hz|1000 Hz~1000 Hz
    15|4|Como se chama a música em que várias melodias independentes soam ao mesmo tempo?|What is music in which several independent melodies sound at the same time called?|Polifonia~Polyphony|Monodia~Monophony|Ostinato~Ostinato|Recitativo~Recitative
    15|4|Quem compôs a ópera «Aida»?|Who composed the opera "Aida"?|Giuseppe Verdi~Giuseppe Verdi|Giacomo Puccini~Giacomo Puccini|Wolfgang Amadeus Mozart~Wolfgang Amadeus Mozart|Richard Wagner~Richard Wagner
    16|4|Que obra de Carl Orff começa com o coro «O Fortuna»?|Which work by Carl Orff opens with the chorus "O Fortuna"?|«Carmina Burana»~"Carmina Burana"|«Requiem»~"Requiem"|«O Messias»~"Messiah"|«Bolero»~"Boléro"
    16|4|Que compositor português do Barroco, nascido em Coimbra, ficou conhecido pelas sonatas para cravo?|Which Portuguese Baroque composer, born in Coimbra, is known for his harpsichord sonatas?|Carlos Seixas~Carlos Seixas|Alfredo Keil~Alfredo Keil|Fernando Lopes-Graça~Fernando Lopes-Graça|José Vianna da Motta~José Vianna da Motta
  `);

  var LIST = QUESTIONS.map(function (r, i) {
    var answers = r.slice(4).map(function (a) { var x = a.split('~'); return { pt: x[0], en: x[1] === undefined ? x[0] : x[1] }; });
    if (answers.length !== 4) throw new Error('music question needs 4 answers: ' + r[2]);
    return { i: i, minAge: +r[0], level: +r[1], q: { pt: r[2], en: r[3] }, answers: answers };
  });

  function build(e, rand) {
    var order = shuffle([0, 1, 2, 3], rand);
    return {
      key: 'music-' + e.i, topic: 'music', q: e.q,
      options: order.map(function (k) { return e.answers[k]; }),
      correct: order.indexOf(0), minAge: e.minAge
    };
  }

  /**
   * A Music question at `level` (1–4) that a player of `age` is old enough
   * for (no age: adults, every row); falls back to the nearest level.
   */
  function make(level, rand, age) {
    rand = rand || Math.random;
    level = Math.max(1, Math.min(4, level || 2));
    var fits = LIST.filter(function (e) { return age == null || e.minAge <= age; });
    var order = [level, level - 1, level + 1, level - 2, level + 2, level - 3, level + 3];
    for (var k = 0; k < order.length; k++) {
      var at = fits.filter(function (e) { return e.level === order[k]; });
      if (at.length) return build(at[Math.floor(rand() * at.length)], rand);
    }
    return null;
  }

  function counts() { return { total: LIST.length }; }

  var api = { make: make, counts: counts, LIST: LIST };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PensaMusic = api;
})(typeof window !== 'undefined' ? window : this);

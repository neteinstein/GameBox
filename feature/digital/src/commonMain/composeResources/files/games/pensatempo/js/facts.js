/* Pensatempo — fact tables the question generators draw on.
 *
 * Each table holds plain, checked facts; js/generators.js turns every fact
 * into several kinds of question, with the wrong answers taken from the same
 * table. Rows are "|"-separated strings to keep the file compact. A level is
 * 1 easy … 4 genius.
 */
(function (root) {
  'use strict';

  function rows(text) {
    return text.trim().split('\n').map(function (l) { return l.trim().split('|'); });
  }

  // ------------------------------------------------------------- history
  // Monarchs in order: name | dynasty (1 Afonsina, 2 Avis, 3 Filipina, 4 Bragança)
  //   | year the reign began ('' when disputed) | epithet ('' when shared or unclear) | level
  var MONARCHS = rows(`
    D. Afonso Henriques|1||o Conquistador|1
    D. Sancho I|1|1185|o Povoador|2
    D. Afonso II|1|1211|o Gordo|3
    D. Sancho II|1|1223|o Capelo|4
    D. Afonso III|1|1248|o Bolonhês|3
    D. Dinis|1|1279|o Lavrador|2
    D. Afonso IV|1|1325|o Bravo|3
    D. Pedro I|1|1357|o Justiceiro|2
    D. Fernando|1|1367|o Formoso|3
    D. João I|2|1385|o de Boa Memória|2
    D. Duarte|2|1433|o Eloquente|3
    D. Afonso V|2|1438|o Africano|3
    D. João II|2|1481|o Príncipe Perfeito|2
    D. Manuel I|2|1495|o Venturoso|2
    D. João III|2|1521|o Piedoso|3
    D. Sebastião|2|1557|o Desejado|1
    D. Henrique|2|1578|o Casto|4
    D. Filipe I|3|1580|o Prudente|3
    D. Filipe II|3|1598||4
    D. Filipe III|3|1621|o Grande|4
    D. João IV|4|1640|o Restaurador|1
    D. Afonso VI|4|1656|o Vitorioso|4
    D. Pedro II|4|1683|o Pacífico|4
    D. João V|4|1706|o Magnânimo|3
    D. José I|4|1750|o Reformador|3
    D. Maria I|4|1777|a Piedosa|3
    D. João VI|4|1816|o Clemente|3
    D. Pedro IV|4|1826|o Rei Soldado|3
    D. Maria II|4||a Educadora|3
    D. Miguel|4|1828|o Absolutista|4
    D. Pedro V|4|1853|o Esperançoso|4
    D. Luís I|4|1861|o Popular|4
    D. Carlos I|4|1889|o Diplomata|3
    D. Manuel II|4|1908|o Patriota|2
  `);
  // The reigns of Pedro IV, Maria II and Miguel overlap, so "who came next"
  // questions skip them.
  var MONARCH_NO_SEQUENCE = ['D. Pedro IV', 'D. Maria II', 'D. Miguel'];
  var DYNASTIES = [
    null,
    { pt: 'Afonsina (1.ª dinastia)', en: 'Afonsine (1st dynasty)' },
    { pt: 'de Avis (2.ª dinastia)', en: 'Aviz (2nd dynasty)' },
    { pt: 'Filipina (3.ª dinastia)', en: 'Philippine (3rd dynasty)' },
    { pt: 'de Bragança (4.ª dinastia)', en: 'Braganza (4th dynasty)' }
  ];

  // Presidents of the Republic, in order: name | year they took office | level
  var PRESIDENTS = rows(`
    Manuel de Arriaga|1911|2
    Teófilo Braga|1915|3
    Bernardino Machado|1915|3
    Sidónio Pais||3
    Canto e Castro|1918|4
    António José de Almeida|1919|4
    Manuel Teixeira Gomes|1923|4
    Óscar Carmona|1926|3
    Craveiro Lopes|1951|4
    Américo Tomás|1958|3
    António de Spínola|1974|3
    Costa Gomes|1974|3
    Ramalho Eanes|1976|2
    Mário Soares|1986|1
    Jorge Sampaio|1996|2
    Cavaco Silva|2006|2
    Marcelo Rebelo de Sousa|2016|1
    António José Seguro|2026|2
  `);

  // Bernardino Machado was President twice (1915–17 and 1925–26, after
  // Teixeira Gomes); the table lists him once, so questions about who came
  // next, or who was President most recently, leave these names out.
  var PRESIDENT_NO_SEQUENCE = ['Bernardino Machado', 'Manuel Teixeira Gomes'];

  // Events in Portuguese history: year | pt | en | level
  var EVENTS = rows(`
    1128|a Batalha de São Mamede|the Battle of São Mamede|2
    1139|a Batalha de Ourique|the Battle of Ourique|3
    1143|o Tratado de Zamora|the Treaty of Zamora|2
    1147|a conquista de Lisboa aos mouros|the conquest of Lisbon from the Moors|2
    1249|a conquista definitiva do Algarve|the final conquest of the Algarve|3
    1290|a fundação da universidade (Estudo Geral) por D. Dinis|the founding of the university (Estudo Geral) by King Dinis|3
    1297|o Tratado de Alcanizes, que fixou a fronteira|the Treaty of Alcañices, which fixed the border|4
    1373|o primeiro tratado de aliança com Inglaterra|the first treaty of alliance with England|4
    1385|a Batalha de Aljubarrota|the Battle of Aljubarrota|1
    1386|o Tratado de Windsor|the Treaty of Windsor|3
    1415|a conquista de Ceuta|the conquest of Ceuta|2
    1419|a chegada à ilha da Madeira|the arrival at the island of Madeira|3
    1427|a chegada aos Açores|the arrival in the Azores|3
    1434|a passagem do Cabo Bojador por Gil Eanes|Gil Eanes sailing past Cape Bojador|3
    1488|a passagem do Cabo da Boa Esperança por Bartolomeu Dias|Bartolomeu Dias rounding the Cape of Good Hope|2
    1494|o Tratado de Tordesilhas|the Treaty of Tordesillas|2
    1498|a chegada de Vasco da Gama à Índia|Vasco da Gama reaching India|1
    1500|a chegada de Pedro Álvares Cabral ao Brasil|Pedro Álvares Cabral reaching Brazil|1
    1510|a conquista de Goa por Afonso de Albuquerque|Afonso de Albuquerque's conquest of Goa|3
    1511|a conquista de Malaca|the conquest of Malacca|4
    1519|a partida da viagem de circum-navegação de Fernão de Magalhães|the start of Ferdinand Magellan's voyage around the world|3
    1543|a chegada dos portugueses ao Japão|the Portuguese reaching Japan|4
    1557|o estabelecimento dos portugueses em Macau|the Portuguese settling in Macau|4
    1572|a publicação de Os Lusíadas|the publication of The Lusiads|2
    1578|a Batalha de Alcácer Quibir|the Battle of Alcácer Quibir|2
    1580|o início da União Ibérica|the start of the Iberian Union|2
    1640|a Restauração da Independência|the Restoration of Independence|1
    1668|o tratado de paz em que Espanha reconheceu a independência|the peace treaty in which Spain recognised independence|4
    1703|o Tratado de Methuen|the Methuen Treaty|4
    1755|o terramoto de Lisboa|the Lisbon earthquake|1
    1759|a expulsão dos Jesuítas por Pombal|Pombal's expulsion of the Jesuits|4
    1807|a primeira invasão francesa|the first French invasion|2
    1808|a chegada da corte portuguesa ao Brasil|the Portuguese court arriving in Brazil|3
    1820|a Revolução Liberal do Porto|the Liberal Revolution in Porto|2
    1822|a independência do Brasil|the independence of Brazil|2
    1834|o fim da guerra civil (Convenção de Evoramonte)|the end of the civil war (Convention of Evoramonte)|3
    1856|a primeira viagem de comboio em Portugal|the first train journey in Portugal|3
    1867|a abolição da pena de morte para crimes civis|the abolition of the death penalty for civil crimes|3
    1890|o Ultimato inglês|the British Ultimatum|3
    1908|o Regicídio|the Regicide (assassination of King Carlos)|2
    1910|a implantação da República|the founding of the Republic|1
    1916|a entrada de Portugal na Primeira Guerra Mundial|Portugal entering the First World War|3
    1922|a primeira travessia aérea do Atlântico Sul|the first flight across the South Atlantic|3
    1926|o golpe de 28 de maio|the 28 May coup|3
    1933|a Constituição do Estado Novo|the Estado Novo constitution|3
    1949|a entrada de Portugal na NATO como membro fundador|Portugal joining NATO as a founding member|3
    1955|a entrada de Portugal na ONU|Portugal joining the United Nations|4
    1961|o início da Guerra Colonial|the start of the Colonial War|3
    1966|a inauguração da Ponte Salazar (hoje Ponte 25 de Abril)|the opening of the Salazar Bridge (now the 25 de Abril Bridge)|3
    1974|a Revolução dos Cravos (25 de Abril)|the Carnation Revolution (25 April)|1
    1975|a independência de Angola e Moçambique|the independence of Angola and Mozambique|2
    1976|a aprovação da Constituição da República|the approval of the Constitution of the Republic|3
    1986|a entrada de Portugal na CEE|Portugal joining the EEC|2
    1998|a Exposição Mundial (Expo) em Lisboa|the World Expo in Lisbon|2
    1999|a entrega de Macau à China|the handover of Macau to China|2
    2002|a entrada em circulação das moedas e notas de euro|euro coins and notes coming into circulation|2
    2004|o Campeonato Europeu de futebol organizado por Portugal|the European football championship hosted by Portugal|2
    2016|a vitória de Portugal no Europeu de futebol|Portugal winning the European football championship|1
    2017|a vitória de Portugal na Eurovisão|Portugal winning the Eurovision Song Contest|2
    868|a fundação do Condado Portucalense por Vímara Peres|the founding of the County of Portugal by Vímara Peres|4
    1096|a entrega do Condado Portucalense ao conde D. Henrique|the County of Portugal being granted to Count Henry|3
    1179|a bula Manifestis Probatum, em que o Papa reconheceu Portugal como reino|the papal bull Manifestis Probatum recognising Portugal as a kingdom|3
    1185|a morte de D. Afonso Henriques|the death of Afonso Henriques|3
    1189|a conquista de Silves por D. Sancho I|Sancho I taking Silves|4
    1217|a conquista de Alcácer do Sal|the conquest of Alcácer do Sal|4
    1254|as primeiras Cortes com representantes do povo, em Leiria|the first Cortes with representatives of the common people, in Leiria|4
    1279|o início do reinado de D. Dinis|the start of King Dinis's reign|3
    1319|a criação da Ordem de Cristo|the founding of the Order of Christ|4
    1325|a morte de D. Dinis|the death of King Dinis|4
    1340|a Batalha do Salado|the Battle of Salado|4
    1348|a chegada da Peste Negra a Portugal|the Black Death reaching Portugal|3
    1355|a morte de Inês de Castro|the death of Inês de Castro|3
    1383|o início da crise dinástica, com a morte de D. Fernando|the start of the dynastic crisis, on King Fernando's death|3
    1387|o casamento de D. João I com Filipa de Lencastre|the marriage of João I and Philippa of Lancaster|3
    1418|a chegada a Porto Santo|reaching Porto Santo|3
    1437|o desastre de Tânger|the failed attack on Tangier|4
    1449|a Batalha de Alfarrobeira|the Battle of Alfarrobeira|4
    1460|a morte do Infante D. Henrique|the death of Prince Henry the Navigator|3
    1471|a conquista de Arzila e Tânger|the conquest of Asilah and Tangier|4
    1476|a Batalha de Toro|the Battle of Toro|4
    1479|o Tratado de Alcáçovas|the Treaty of Alcáçovas|4
    1481|o início do reinado de D. João II|the start of King João II's reign|4
    1495|o início do reinado de D. Manuel I|the start of King Manuel I's reign|4
    1496|o decreto de D. Manuel I que expulsou os judeus|King Manuel I's decree expelling the Jews|4
    1497|a partida de Vasco da Gama para a Índia|Vasco da Gama setting sail for India|3
    1505|a nomeação de D. Francisco de Almeida como primeiro vice-rei da Índia|Francisco de Almeida becoming the first Viceroy of India|4
    1509|a Batalha de Diu|the Battle of Diu|4
    1521|a morte de D. Manuel I|the death of King Manuel I|4
    1536|a instalação da Inquisição em Portugal|the establishment of the Inquisition in Portugal|3
    1537|a mudança definitiva da universidade para Coimbra|the university's final move to Coimbra|3
    1549|a fundação de Salvador da Baía|the founding of Salvador da Bahia|4
    1565|a fundação do Rio de Janeiro|the founding of Rio de Janeiro|4
    1588|a partida da Armada Invencível de Lisboa|the Spanish Armada sailing from Lisbon|4
    1637|a revolta do Manuelinho, em Évora|the Manuelinho revolt in Évora|4
    1644|a Batalha do Montijo|the Battle of Montijo|4
    1654|a expulsão dos holandeses do Brasil|the expulsion of the Dutch from Brazil|4
    1659|a Batalha das Linhas de Elvas|the Battle of the Lines of Elvas|4
    1662|o casamento de Catarina de Bragança com Carlos II de Inglaterra|Catherine of Braganza marrying Charles II of England|3
    1663|a Batalha do Ameixial|the Battle of Ameixial|4
    1665|a Batalha de Montes Claros|the Battle of Montes Claros|4
    1706|o início do reinado de D. João V|the start of King João V's reign|4
    1709|a demonstração do balão de Bartolomeu de Gusmão|Bartolomeu de Gusmão's balloon demonstration|3
    1717|o início da construção do Palácio de Mafra|the start of building Mafra Palace|3
    1750|o início do reinado de D. José I|the start of King José I's reign|4
    1756|a criação da Região Demarcada do Douro|the creation of the Douro Demarcated Region|3
    1758|o atentado contra D. José (processo dos Távoras)|the attempt on King José's life (Távora affair)|4
    1761|a proibição de levar escravos para Portugal continental|the ban on bringing slaves into mainland Portugal|4
    1772|a reforma pombalina da Universidade de Coimbra|Pombal's reform of the University of Coimbra|4
    1777|a queda do Marquês de Pombal|the fall of the Marquis of Pombal|4
    1779|a fundação da Academia das Ciências de Lisboa|the founding of the Lisbon Academy of Sciences|4
    1801|a Guerra das Laranjas, em que se perdeu Olivença|the War of the Oranges, in which Olivenza was lost|3
    1809|a segunda invasão francesa|the second French invasion|3
    1810|a terceira invasão francesa e as Linhas de Torres Vedras|the third French invasion and the Lines of Torres Vedras|3
    1815|a criação do Reino Unido de Portugal, Brasil e Algarves|the creation of the United Kingdom of Portugal, Brazil and the Algarves|4
    1817|a conspiração de Gomes Freire de Andrade|Gomes Freire de Andrade's conspiracy|4
    1821|o regresso de D. João VI a Portugal|King João VI's return to Portugal|3
    1826|a Carta Constitucional outorgada por D. Pedro IV|the Constitutional Charter granted by Pedro IV|3
    1828|a aclamação de D. Miguel como rei absoluto|Miguel being acclaimed absolute king|4
    1832|o desembarque do Mindelo|the Mindelo landing|4
    1836|a Revolução de Setembro|the September Revolution|4
    1846|a revolta da Maria da Fonte|the Maria da Fonte revolt|3
    1851|o início da Regeneração|the start of the Regeneration|4
    1853|os primeiros selos postais portugueses|the first Portuguese postage stamps|4
    1869|a abolição da escravatura em todo o império português|the abolition of slavery throughout the Portuguese empire|4
    1876|a fundação do Partido Republicano Português|the founding of the Portuguese Republican Party|4
    1880|as comemorações do tricentenário de Camões|the tercentenary celebrations of Camões|4
    1886|o Mapa Cor-de-Rosa|the Pink Map|3
    1891|a revolta republicana de 31 de Janeiro, no Porto|the republican revolt of 31 January in Porto|3
    1911|a aprovação da primeira Constituição da República|the approval of the first Republican Constitution|3
    1917|as aparições de Fátima|the apparitions of Fátima|2
    1918|a Batalha de La Lys|the Battle of La Lys|3
    1932|a chegada de Salazar à chefia do Governo|Salazar becoming head of government|3
    1940|a Exposição do Mundo Português|the Portuguese World Exhibition|3
    1949|o Prémio Nobel da Medicina de Egas Moniz|Egas Moniz's Nobel Prize in Medicine|2
    1957|o início das emissões regulares da RTP|the start of RTP's regular TV broadcasts|3
    1958|a candidatura presidencial de Humberto Delgado|Humberto Delgado's presidential campaign|3
    1959|a inauguração do Metropolitano de Lisboa|the opening of the Lisbon Metro|3
    1959|a inauguração do Cristo Rei, em Almada|the inauguration of the Cristo Rei statue in Almada|3
    1961|a perda de Goa, Damão e Diu|the loss of Goa, Daman and Diu|3
    1962|a crise académica, com greves de estudantes em Lisboa e Coimbra|the student crisis, with student strikes in Lisbon and Coimbra|4
    1965|a Bola de Ouro de Eusébio|Eusébio's Ballon d'Or|3
    1966|o 3.º lugar de Portugal no Mundial de futebol|Portugal finishing third at the football World Cup|3
    1968|a substituição de Salazar por Marcelo Caetano|Marcelo Caetano replacing Salazar|3
    1970|a morte de Salazar|the death of Salazar|3
    1973|a declaração de independência da Guiné-Bissau|Guinea-Bissau declaring independence|4
    1975|as primeiras eleições livres, para a Assembleia Constituinte|the first free elections, for the Constituent Assembly|3
    1980|a morte de Sá Carneiro em Camarate|the death of Sá Carneiro at Camarate|3
    1982|a primeira revisão da Constituição|the first revision of the Constitution|4
    1984|a medalha de ouro de Carlos Lopes na maratona olímpica|Carlos Lopes's Olympic marathon gold medal|3
    1985|a assinatura do tratado de adesão à CEE|signing the treaty to join the EEC|4
    1988|a medalha de ouro de Rosa Mota na maratona olímpica|Rosa Mota's Olympic marathon gold medal|3
    1988|o incêndio do Chiado, em Lisboa|the Chiado fire in Lisbon|3
    1992|a primeira presidência portuguesa da Comunidade Europeia|Portugal's first presidency of the European Community|4
    1994|Lisboa como Capital Europeia da Cultura|Lisbon as European Capital of Culture|4
    1996|a fundação da CPLP|the founding of the CPLP (Community of Portuguese-Speaking Countries)|3
    1998|o Prémio Nobel da Literatura de José Saramago|José Saramago's Nobel Prize in Literature|2
    1998|a inauguração da Ponte Vasco da Gama|the opening of the Vasco da Gama Bridge|2
    2001|o Porto como Capital Europeia da Cultura|Porto as European Capital of Culture|4
    2007|a assinatura do Tratado de Lisboa|the signing of the Treaty of Lisbon|3
    2011|o pedido de ajuda financeira à troika|the request for financial aid from the troika|3
    2012|Guimarães como Capital Europeia da Cultura|Guimarães as European Capital of Culture|4
    2019|a vitória de Portugal na Liga das Nações|Portugal winning the UEFA Nations League|2
    2023|a Jornada Mundial da Juventude em Lisboa|World Youth Day in Lisbon|2
  `);

  // People in Portuguese history: name | known for (pt) | known for (en) | level
  var PEOPLE = rows(`
    Vasco da Gama|chegou à Índia por mar|reached India by sea|1
    Pedro Álvares Cabral|chegou ao Brasil em 1500|reached Brazil in 1500|1
    Bartolomeu Dias|dobrou o Cabo da Boa Esperança|rounded the Cape of Good Hope|2
    Gil Eanes|passou o Cabo Bojador|sailed past Cape Bojador|3
    Fernão de Magalhães|liderou a expedição da primeira viagem à volta do mundo|led the expedition of the first voyage around the world|2
    Diogo Cão|explorou a foz do rio Congo|explored the mouth of the Congo River|4
    Infante D. Henrique|impulsionou os Descobrimentos|drove the Age of Discovery|1
    Luís de Camões|escreveu Os Lusíadas|wrote The Lusiads|1
    Fernando Pessoa|escreveu com vários heterónimos|wrote under many heteronyms|2
    Marquês de Pombal|reconstruiu Lisboa depois do terramoto de 1755|rebuilt Lisbon after the 1755 earthquake|1
    Salgueiro Maia|liderou as tropas de Santarém no 25 de Abril|led the Santarém troops on 25 April|2
    Egas Moniz|ganhou o Prémio Nobel da Medicina|won the Nobel Prize in Medicine|3
    José Saramago|ganhou o Prémio Nobel da Literatura|won the Nobel Prize in Literature|2
    Amália Rodrigues|foi a grande voz do fado|was the great voice of fado|1
    Aristides de Sousa Mendes|deu vistos a milhares de refugiados em 1940|gave visas to thousands of refugees in 1940|2
    Gil Vicente|é considerado o pai do teatro português|is considered the father of Portuguese theatre|3
    Padre António Vieira|escreveu o "Sermão de Santo António aos Peixes"|wrote the "Sermon of Saint Anthony to the Fish"|3
    D. Nuno Álvares Pereira|comandou o exército em Aljubarrota|commanded the army at Aljubarrota|2
    Inês de Castro|foi coroada rainha depois de morta, segundo a lenda|was crowned queen after her death, as legend says|2
    Afonso de Albuquerque|conquistou Goa e Malaca|conquered Goa and Malacca|3
    Eça de Queirós|escreveu Os Maias|wrote The Maias|2
    Almeida Garrett|escreveu Viagens na Minha Terra|wrote Travels in My Homeland|3
    Camilo Castelo Branco|escreveu Amor de Perdição|wrote Doomed Love|3
    Gago Coutinho|atravessou o Atlântico Sul de avião com Sacadura Cabral|flew across the South Atlantic with Sacadura Cabral|3
    Brites de Almeida|é a padeira de Aljubarrota da lenda|is the baker of Aljubarrota in the legend|2
    Florbela Espanca|escreveu o "Livro de Mágoas" e o "Livro de Sóror Saudade"|wrote "Livro de Mágoas" and "Livro de Sóror Saudade"|3
    Sophia de Mello Breyner Andresen|escreveu A Menina do Mar|wrote The Girl from the Sea|2
    Cristiano Ronaldo|ganhou cinco Bolas de Ouro|won five Ballon d'Or awards|1
    Rosa Mota|ganhou a maratona olímpica em 1988|won the Olympic marathon in 1988|3
    Carlos Lopes|ganhou a maratona olímpica em 1984|won the Olympic marathon in 1984|3
    Siza Vieira|ganhou o Prémio Pritzker de arquitetura em 1992|won the Pritzker Prize for architecture in 1992|4
    Eusébio|foi o "Pantera Negra" do futebol do Benfica|was Benfica's "Black Panther" of football|1
    Luís Figo|ganhou a Bola de Ouro em 2000|won the Ballon d'Or in 2000|2
    José Mourinho|venceu a Liga dos Campeões como treinador do FC Porto|won the Champions League as FC Porto's coach|2
    Fernanda Ribeiro|foi campeã olímpica dos 10 000 metros em 1996|was the 1996 Olympic 10,000 m champion|3
    Nelson Évora|foi campeão olímpico do triplo salto em 2008|was the 2008 Olympic triple jump champion|3
    Joaquim Agostinho|foi um dos maiores ciclistas portugueses de sempre|was one of Portugal's greatest ever cyclists|4
    Telma Monteiro|é uma judoca com medalha olímpica|is an Olympic medal-winning judoka|3
    Maria Helena Vieira da Silva|foi uma pintora abstrata que viveu em Paris|was an abstract painter who lived in Paris|3
    Paula Rego|foi uma pintora conhecida pelos seus quadros que contam histórias|was a painter known for pictures that tell stories|3
    Amadeo de Souza-Cardoso|foi um pintor modernista amigo de Modigliani|was a modernist painter and friend of Modigliani|4
    Almada Negreiros|foi pintor e escritor do grupo do Orpheu|was a painter and writer of the Orpheu group|4
    Rafael Bordalo Pinheiro|criou a personagem Zé Povinho|created the character Zé Povinho|3
    Nuno Gonçalves|pintou os Painéis de São Vicente|painted the Saint Vincent Panels|4
    Grão Vasco|foi um pintor renascentista de Viseu|was a Renaissance painter from Viseu|4
    José Malhoa|pintou o quadro "O Fado"|painted "O Fado"|4
    Carlos Paredes|foi um mestre da guitarra portuguesa|was a master of the Portuguese guitar|3
    Zeca Afonso|cantou "Grândola, Vila Morena"|sang "Grândola, Vila Morena"|2
    Salvador Sobral|ganhou a Eurovisão em 2017|won Eurovision in 2017|2
    Manoel de Oliveira|foi um realizador de cinema que filmou até depois dos 100 anos|was a film director who kept working past 100|3
    Rui Veloso|é chamado o "pai do rock português"|is called the "father of Portuguese rock"|3
    Carlos do Carmo|foi um fadista que cantou "Lisboa, Menina e Moça"|was a fado singer who sang "Lisboa, Menina e Moça"|3
    Antero de Quental|foi um poeta da Geração de 70 que liderou a Questão Coimbrã|was a Generation of '70 poet who led the Coimbra Question|4
    Cesário Verde|escreveu "O Sentimento dum Ocidental"|wrote "O Sentimento dum Ocidental"|4
    Alexandre Herculano|escreveu "Eurico, o Presbítero" e uma História de Portugal|wrote "Eurico, o Presbítero" and a History of Portugal|4
    Júlio Dinis|escreveu "As Pupilas do Senhor Reitor"|wrote "As Pupilas do Senhor Reitor"|4
    Bocage|foi um poeta famoso pelas suas sátiras|was a poet famous for his satire|3
    Miguel Torga|escreveu o livro de contos "Bichos"|wrote the short-story book "Bichos"|3
    Agustina Bessa-Luís|escreveu "A Sibila"|wrote "A Sibila"|4
    Mário de Sá-Carneiro|foi poeta e grande amigo de Fernando Pessoa|was a poet and close friend of Fernando Pessoa|4
    Fernão Lopes|foi o primeiro grande cronista português|was the first great Portuguese chronicler|3
    Fernão Mendes Pinto|escreveu "Peregrinação"|wrote "Peregrinação"|3
    Pedro Nunes|foi um matemático que inventou o nónio|was a mathematician who invented the nonius|3
    Garcia de Orta|escreveu sobre as plantas medicinais da Índia|wrote about the medicinal plants of India|4
    Ricardo Jorge|foi um médico que combateu a peste no Porto|was a doctor who fought the plague in Porto|4
    Damião de Góis|foi um humanista e cronista do Renascimento|was a Renaissance humanist and chronicler|4
    Filipa de Lencastre|foi a rainha inglesa mãe da "Ínclita Geração"|was the English-born queen, mother of the "Illustrious Generation"|3
    Rainha Santa Isabel|está ligada ao "milagre das rosas"|is linked to the "miracle of the roses"|2
    Rainha D. Leonor|fundou as Misericórdias|founded the Misericórdias charity brotherhoods|4
    Santo António|foi um santo nascido em Lisboa, festejado a 13 de junho|was a saint born in Lisbon, celebrated on 13 June|2
    Martim Moniz|segundo a lenda, morreu entalado numa porta do castelo de Lisboa|according to legend, died wedged in a door of Lisbon castle|3
    Geraldo Sem Pavor|conquistou Évora aos mouros|took Évora from the Moors|4
    Viriato|foi um chefe lusitano que lutou contra os romanos|was a Lusitanian chief who fought the Romans|2
    Duarte Pacheco Pereira|escreveu "Esmeraldo de Situ Orbis"|wrote "Esmeraldo de Situ Orbis"|4
    Pêro da Covilhã|viajou por terra até à Índia e à Etiópia|travelled overland to India and Ethiopia|4
    João Gonçalves Zarco|chegou à ilha da Madeira|reached the island of Madeira|3
    Tristão da Cunha|deu nome a umas ilhas do Atlântico Sul|gave his name to islands in the South Atlantic|4
    Francisco de Almeida|foi o primeiro vice-rei da Índia|was the first Viceroy of India|3
    Serpa Pinto|atravessou a África de costa a costa|crossed Africa from coast to coast|3
    Mouzinho de Albuquerque|capturou Gungunhana em Moçambique|captured Gungunhana in Mozambique|4
    Bartolomeu de Gusmão|inventou a "Passarola", uma máquina voadora|invented the "Passarola", a flying machine|3
    Humberto Delgado|foi o "General sem Medo" que desafiou Salazar|was the "Fearless General" who challenged Salazar|2
    Otelo Saraiva de Carvalho|planeou as operações militares do 25 de Abril|planned the military operations of 25 April|3
    Mário Soares|fundou o Partido Socialista e foi Presidente da República|founded the Socialist Party and became President|2
    Francisco Sá Carneiro|fundou o PPD/PSD|founded the PPD/PSD party|3
    Álvaro Cunhal|liderou o Partido Comunista Português durante décadas|led the Portuguese Communist Party for decades|3
    Maria de Lourdes Pintasilgo|foi a primeira mulher primeira-ministra de Portugal|was Portugal's first woman prime minister|3
    Carolina Beatriz Ângelo|foi a primeira mulher a votar em Portugal|was the first woman to vote in Portugal|3
    Ana de Castro Osório|lutou pelos direitos das mulheres e escreveu livros para crianças|fought for women's rights and wrote children's books|4
    Elvira Fortunato|inventou o transístor de papel|invented the paper transistor|3
    José Relvas|proclamou a República da varanda da Câmara de Lisboa|proclaimed the Republic from the balcony of Lisbon City Hall|3
    Machado Santos|liderou os revolucionários da Rotunda em 1910|led the revolutionaries at the Rotunda in 1910|4
    Afonso Costa|fez a Lei da Separação entre o Estado e a Igreja|wrote the law separating Church and State|4
  `);

  // Geography: municipality | district or autonomous region (pt) | (en) | island | level
  var MUNICIPALITIES = rows(`
    Águeda|Distrito de Aveiro|Aveiro district||3
    Albergaria-a-Velha|Distrito de Aveiro|Aveiro district||3
    Anadia|Distrito de Aveiro|Aveiro district||3
    Arouca|Distrito de Aveiro|Aveiro district||3
    Aveiro|Distrito de Aveiro|Aveiro district||1
    Castelo de Paiva|Distrito de Aveiro|Aveiro district||3
    Espinho|Distrito de Aveiro|Aveiro district||2
    Estarreja|Distrito de Aveiro|Aveiro district||3
    Ílhavo|Distrito de Aveiro|Aveiro district||2
    Mealhada|Distrito de Aveiro|Aveiro district||3
    Murtosa|Distrito de Aveiro|Aveiro district||3
    Oliveira de Azeméis|Distrito de Aveiro|Aveiro district||3
    Oliveira do Bairro|Distrito de Aveiro|Aveiro district||3
    Ovar|Distrito de Aveiro|Aveiro district||2
    Santa Maria da Feira|Distrito de Aveiro|Aveiro district||2
    São João da Madeira|Distrito de Aveiro|Aveiro district||3
    Sever do Vouga|Distrito de Aveiro|Aveiro district||3
    Vagos|Distrito de Aveiro|Aveiro district||3
    Vale de Cambra|Distrito de Aveiro|Aveiro district||3
    Aljustrel|Distrito de Beja|Beja district||3
    Almodôvar|Distrito de Beja|Beja district||3
    Alvito|Distrito de Beja|Beja district||3
    Barrancos|Distrito de Beja|Beja district||3
    Beja|Distrito de Beja|Beja district||1
    Castro Verde|Distrito de Beja|Beja district||3
    Cuba|Distrito de Beja|Beja district||3
    Ferreira do Alentejo|Distrito de Beja|Beja district||3
    Mértola|Distrito de Beja|Beja district||3
    Moura|Distrito de Beja|Beja district||3
    Odemira|Distrito de Beja|Beja district||3
    Ourique|Distrito de Beja|Beja district||3
    Serpa|Distrito de Beja|Beja district||3
    Vidigueira|Distrito de Beja|Beja district||3
    Amares|Distrito de Braga|Braga district||3
    Barcelos|Distrito de Braga|Braga district||2
    Braga|Distrito de Braga|Braga district||1
    Cabeceiras de Basto|Distrito de Braga|Braga district||3
    Celorico de Basto|Distrito de Braga|Braga district||3
    Esposende|Distrito de Braga|Braga district||3
    Fafe|Distrito de Braga|Braga district||3
    Guimarães|Distrito de Braga|Braga district||2
    Póvoa de Lanhoso|Distrito de Braga|Braga district||3
    Terras de Bouro|Distrito de Braga|Braga district||3
    Vieira do Minho|Distrito de Braga|Braga district||3
    Vila Nova de Famalicão|Distrito de Braga|Braga district||2
    Vila Verde|Distrito de Braga|Braga district||3
    Vizela|Distrito de Braga|Braga district||3
    Alfândega da Fé|Distrito de Bragança|Bragança district||3
    Bragança|Distrito de Bragança|Bragança district||1
    Carrazeda de Ansiães|Distrito de Bragança|Bragança district||3
    Freixo de Espada à Cinta|Distrito de Bragança|Bragança district||3
    Macedo de Cavaleiros|Distrito de Bragança|Bragança district||3
    Miranda do Douro|Distrito de Bragança|Bragança district||3
    Mirandela|Distrito de Bragança|Bragança district||2
    Mogadouro|Distrito de Bragança|Bragança district||3
    Torre de Moncorvo|Distrito de Bragança|Bragança district||3
    Vila Flor|Distrito de Bragança|Bragança district||3
    Vimioso|Distrito de Bragança|Bragança district||3
    Vinhais|Distrito de Bragança|Bragança district||3
    Belmonte|Distrito de Castelo Branco|Castelo Branco district||3
    Castelo Branco|Distrito de Castelo Branco|Castelo Branco district||1
    Covilhã|Distrito de Castelo Branco|Castelo Branco district||2
    Fundão|Distrito de Castelo Branco|Castelo Branco district||2
    Idanha-a-Nova|Distrito de Castelo Branco|Castelo Branco district||3
    Oleiros|Distrito de Castelo Branco|Castelo Branco district||3
    Penamacor|Distrito de Castelo Branco|Castelo Branco district||3
    Proença-a-Nova|Distrito de Castelo Branco|Castelo Branco district||3
    Sertã|Distrito de Castelo Branco|Castelo Branco district||3
    Vila de Rei|Distrito de Castelo Branco|Castelo Branco district||3
    Vila Velha de Ródão|Distrito de Castelo Branco|Castelo Branco district||3
    Arganil|Distrito de Coimbra|Coimbra district||3
    Cantanhede|Distrito de Coimbra|Coimbra district||3
    Coimbra|Distrito de Coimbra|Coimbra district||1
    Condeixa-a-Nova|Distrito de Coimbra|Coimbra district||3
    Figueira da Foz|Distrito de Coimbra|Coimbra district||2
    Góis|Distrito de Coimbra|Coimbra district||3
    Lousã|Distrito de Coimbra|Coimbra district||3
    Mira|Distrito de Coimbra|Coimbra district||3
    Miranda do Corvo|Distrito de Coimbra|Coimbra district||3
    Montemor-o-Velho|Distrito de Coimbra|Coimbra district||3
    Oliveira do Hospital|Distrito de Coimbra|Coimbra district||3
    Pampilhosa da Serra|Distrito de Coimbra|Coimbra district||3
    Penacova|Distrito de Coimbra|Coimbra district||3
    Penela|Distrito de Coimbra|Coimbra district||3
    Soure|Distrito de Coimbra|Coimbra district||3
    Tábua|Distrito de Coimbra|Coimbra district||3
    Vila Nova de Poiares|Distrito de Coimbra|Coimbra district||3
    Alandroal|Distrito de Évora|Évora district||3
    Arraiolos|Distrito de Évora|Évora district||3
    Borba|Distrito de Évora|Évora district||3
    Estremoz|Distrito de Évora|Évora district||2
    Évora|Distrito de Évora|Évora district||1
    Montemor-o-Novo|Distrito de Évora|Évora district||3
    Mora|Distrito de Évora|Évora district||3
    Mourão|Distrito de Évora|Évora district||3
    Portel|Distrito de Évora|Évora district||3
    Redondo|Distrito de Évora|Évora district||3
    Reguengos de Monsaraz|Distrito de Évora|Évora district||3
    Vendas Novas|Distrito de Évora|Évora district||3
    Viana do Alentejo|Distrito de Évora|Évora district||3
    Vila Viçosa|Distrito de Évora|Évora district||3
    Albufeira|Distrito de Faro|Faro district||2
    Alcoutim|Distrito de Faro|Faro district||3
    Aljezur|Distrito de Faro|Faro district||3
    Castro Marim|Distrito de Faro|Faro district||3
    Faro|Distrito de Faro|Faro district||1
    Lagoa (Algarve)|Distrito de Faro|Faro district||3
    Lagos|Distrito de Faro|Faro district||2
    Loulé|Distrito de Faro|Faro district||2
    Monchique|Distrito de Faro|Faro district||3
    Olhão|Distrito de Faro|Faro district||2
    Portimão|Distrito de Faro|Faro district||2
    São Brás de Alportel|Distrito de Faro|Faro district||3
    Silves|Distrito de Faro|Faro district||2
    Tavira|Distrito de Faro|Faro district||2
    Vila do Bispo|Distrito de Faro|Faro district||3
    Vila Real de Santo António|Distrito de Faro|Faro district||3
    Aguiar da Beira|Distrito da Guarda|Guarda district||3
    Almeida|Distrito da Guarda|Guarda district||3
    Celorico da Beira|Distrito da Guarda|Guarda district||3
    Figueira de Castelo Rodrigo|Distrito da Guarda|Guarda district||3
    Fornos de Algodres|Distrito da Guarda|Guarda district||3
    Gouveia|Distrito da Guarda|Guarda district||3
    Guarda|Distrito da Guarda|Guarda district||1
    Manteigas|Distrito da Guarda|Guarda district||3
    Mêda|Distrito da Guarda|Guarda district||3
    Pinhel|Distrito da Guarda|Guarda district||3
    Sabugal|Distrito da Guarda|Guarda district||3
    Seia|Distrito da Guarda|Guarda district||2
    Trancoso|Distrito da Guarda|Guarda district||3
    Vila Nova de Foz Côa|Distrito da Guarda|Guarda district||3
    Alcobaça|Distrito de Leiria|Leiria district||2
    Alvaiázere|Distrito de Leiria|Leiria district||3
    Ansião|Distrito de Leiria|Leiria district||3
    Batalha|Distrito de Leiria|Leiria district||2
    Bombarral|Distrito de Leiria|Leiria district||3
    Caldas da Rainha|Distrito de Leiria|Leiria district||2
    Castanheira de Pera|Distrito de Leiria|Leiria district||3
    Figueiró dos Vinhos|Distrito de Leiria|Leiria district||3
    Leiria|Distrito de Leiria|Leiria district||1
    Marinha Grande|Distrito de Leiria|Leiria district||2
    Nazaré|Distrito de Leiria|Leiria district||2
    Óbidos|Distrito de Leiria|Leiria district||2
    Pedrógão Grande|Distrito de Leiria|Leiria district||3
    Peniche|Distrito de Leiria|Leiria district||2
    Pombal|Distrito de Leiria|Leiria district||3
    Porto de Mós|Distrito de Leiria|Leiria district||3
    Alenquer|Distrito de Lisboa|Lisbon district||3
    Amadora|Distrito de Lisboa|Lisbon district||2
    Arruda dos Vinhos|Distrito de Lisboa|Lisbon district||3
    Azambuja|Distrito de Lisboa|Lisbon district||3
    Cadaval|Distrito de Lisboa|Lisbon district||3
    Cascais|Distrito de Lisboa|Lisbon district||2
    Lisboa|Distrito de Lisboa|Lisbon district||1
    Loures|Distrito de Lisboa|Lisbon district||2
    Lourinhã|Distrito de Lisboa|Lisbon district||3
    Mafra|Distrito de Lisboa|Lisbon district||2
    Odivelas|Distrito de Lisboa|Lisbon district||2
    Oeiras|Distrito de Lisboa|Lisbon district||2
    Sintra|Distrito de Lisboa|Lisbon district||2
    Sobral de Monte Agraço|Distrito de Lisboa|Lisbon district||3
    Torres Vedras|Distrito de Lisboa|Lisbon district||2
    Vila Franca de Xira|Distrito de Lisboa|Lisbon district||2
    Alter do Chão|Distrito de Portalegre|Portalegre district||3
    Arronches|Distrito de Portalegre|Portalegre district||3
    Avis|Distrito de Portalegre|Portalegre district||3
    Campo Maior|Distrito de Portalegre|Portalegre district||3
    Castelo de Vide|Distrito de Portalegre|Portalegre district||3
    Crato|Distrito de Portalegre|Portalegre district||3
    Elvas|Distrito de Portalegre|Portalegre district||2
    Fronteira|Distrito de Portalegre|Portalegre district||3
    Gavião|Distrito de Portalegre|Portalegre district||3
    Marvão|Distrito de Portalegre|Portalegre district||3
    Monforte|Distrito de Portalegre|Portalegre district||3
    Nisa|Distrito de Portalegre|Portalegre district||3
    Ponte de Sor|Distrito de Portalegre|Portalegre district||3
    Portalegre|Distrito de Portalegre|Portalegre district||1
    Sousel|Distrito de Portalegre|Portalegre district||3
    Amarante|Distrito do Porto|Porto district||2
    Baião|Distrito do Porto|Porto district||3
    Felgueiras|Distrito do Porto|Porto district||3
    Gondomar|Distrito do Porto|Porto district||2
    Lousada|Distrito do Porto|Porto district||3
    Maia|Distrito do Porto|Porto district||2
    Marco de Canaveses|Distrito do Porto|Porto district||3
    Matosinhos|Distrito do Porto|Porto district||2
    Paços de Ferreira|Distrito do Porto|Porto district||3
    Paredes|Distrito do Porto|Porto district||3
    Penafiel|Distrito do Porto|Porto district||3
    Porto|Distrito do Porto|Porto district||1
    Póvoa de Varzim|Distrito do Porto|Porto district||2
    Santo Tirso|Distrito do Porto|Porto district||3
    Trofa|Distrito do Porto|Porto district||3
    Valongo|Distrito do Porto|Porto district||3
    Vila do Conde|Distrito do Porto|Porto district||2
    Vila Nova de Gaia|Distrito do Porto|Porto district||2
    Abrantes|Distrito de Santarém|Santarém district||3
    Alcanena|Distrito de Santarém|Santarém district||3
    Almeirim|Distrito de Santarém|Santarém district||3
    Alpiarça|Distrito de Santarém|Santarém district||3
    Benavente|Distrito de Santarém|Santarém district||3
    Cartaxo|Distrito de Santarém|Santarém district||3
    Chamusca|Distrito de Santarém|Santarém district||3
    Constância|Distrito de Santarém|Santarém district||3
    Coruche|Distrito de Santarém|Santarém district||3
    Entroncamento|Distrito de Santarém|Santarém district||3
    Ferreira do Zêzere|Distrito de Santarém|Santarém district||3
    Golegã|Distrito de Santarém|Santarém district||3
    Mação|Distrito de Santarém|Santarém district||3
    Ourém|Distrito de Santarém|Santarém district||2
    Rio Maior|Distrito de Santarém|Santarém district||3
    Salvaterra de Magos|Distrito de Santarém|Santarém district||3
    Santarém|Distrito de Santarém|Santarém district||1
    Sardoal|Distrito de Santarém|Santarém district||3
    Tomar|Distrito de Santarém|Santarém district||2
    Torres Novas|Distrito de Santarém|Santarém district||3
    Vila Nova da Barquinha|Distrito de Santarém|Santarém district||3
    Alcácer do Sal|Distrito de Setúbal|Setúbal district||3
    Alcochete|Distrito de Setúbal|Setúbal district||3
    Almada|Distrito de Setúbal|Setúbal district||2
    Barreiro|Distrito de Setúbal|Setúbal district||2
    Grândola|Distrito de Setúbal|Setúbal district||3
    Moita|Distrito de Setúbal|Setúbal district||3
    Montijo|Distrito de Setúbal|Setúbal district||2
    Palmela|Distrito de Setúbal|Setúbal district||2
    Santiago do Cacém|Distrito de Setúbal|Setúbal district||3
    Seixal|Distrito de Setúbal|Setúbal district||2
    Sesimbra|Distrito de Setúbal|Setúbal district||2
    Setúbal|Distrito de Setúbal|Setúbal district||1
    Sines|Distrito de Setúbal|Setúbal district||2
    Arcos de Valdevez|Distrito de Viana do Castelo|Viana do Castelo district||3
    Caminha|Distrito de Viana do Castelo|Viana do Castelo district||3
    Melgaço|Distrito de Viana do Castelo|Viana do Castelo district||3
    Monção|Distrito de Viana do Castelo|Viana do Castelo district||3
    Paredes de Coura|Distrito de Viana do Castelo|Viana do Castelo district||3
    Ponte da Barca|Distrito de Viana do Castelo|Viana do Castelo district||3
    Ponte de Lima|Distrito de Viana do Castelo|Viana do Castelo district||3
    Valença|Distrito de Viana do Castelo|Viana do Castelo district||3
    Viana do Castelo|Distrito de Viana do Castelo|Viana do Castelo district||1
    Vila Nova de Cerveira|Distrito de Viana do Castelo|Viana do Castelo district||3
    Alijó|Distrito de Vila Real|Vila Real district||3
    Boticas|Distrito de Vila Real|Vila Real district||3
    Chaves|Distrito de Vila Real|Vila Real district||2
    Mesão Frio|Distrito de Vila Real|Vila Real district||3
    Mondim de Basto|Distrito de Vila Real|Vila Real district||3
    Montalegre|Distrito de Vila Real|Vila Real district||3
    Murça|Distrito de Vila Real|Vila Real district||3
    Peso da Régua|Distrito de Vila Real|Vila Real district||2
    Ribeira de Pena|Distrito de Vila Real|Vila Real district||3
    Sabrosa|Distrito de Vila Real|Vila Real district||3
    Santa Marta de Penaguião|Distrito de Vila Real|Vila Real district||3
    Valpaços|Distrito de Vila Real|Vila Real district||3
    Vila Pouca de Aguiar|Distrito de Vila Real|Vila Real district||3
    Vila Real|Distrito de Vila Real|Vila Real district||1
    Armamar|Distrito de Viseu|Viseu district||3
    Carregal do Sal|Distrito de Viseu|Viseu district||3
    Castro Daire|Distrito de Viseu|Viseu district||3
    Cinfães|Distrito de Viseu|Viseu district||3
    Lamego|Distrito de Viseu|Viseu district||2
    Mangualde|Distrito de Viseu|Viseu district||3
    Moimenta da Beira|Distrito de Viseu|Viseu district||3
    Mortágua|Distrito de Viseu|Viseu district||3
    Nelas|Distrito de Viseu|Viseu district||3
    Oliveira de Frades|Distrito de Viseu|Viseu district||3
    Penalva do Castelo|Distrito de Viseu|Viseu district||3
    Penedono|Distrito de Viseu|Viseu district||3
    Resende|Distrito de Viseu|Viseu district||3
    Santa Comba Dão|Distrito de Viseu|Viseu district||3
    São João da Pesqueira|Distrito de Viseu|Viseu district||3
    São Pedro do Sul|Distrito de Viseu|Viseu district||3
    Sátão|Distrito de Viseu|Viseu district||3
    Sernancelhe|Distrito de Viseu|Viseu district||3
    Tabuaço|Distrito de Viseu|Viseu district||3
    Tarouca|Distrito de Viseu|Viseu district||3
    Tondela|Distrito de Viseu|Viseu district||3
    Vila Nova de Paiva|Distrito de Viseu|Viseu district||3
    Viseu|Distrito de Viseu|Viseu district||1
    Vouzela|Distrito de Viseu|Viseu district||3
    Angra do Heroísmo|Região Autónoma dos Açores|Azores (autonomous region)|Terceira|1
    Calheta (Açores)|Região Autónoma dos Açores|Azores (autonomous region)|São Jorge|3
    Corvo|Região Autónoma dos Açores|Azores (autonomous region)|Corvo|3
    Horta|Região Autónoma dos Açores|Azores (autonomous region)|Faial|1
    Lagoa (Açores)|Região Autónoma dos Açores|Azores (autonomous region)|São Miguel|3
    Lajes das Flores|Região Autónoma dos Açores|Azores (autonomous region)|Flores|3
    Lajes do Pico|Região Autónoma dos Açores|Azores (autonomous region)|Pico|3
    Madalena|Região Autónoma dos Açores|Azores (autonomous region)|Pico|3
    Nordeste|Região Autónoma dos Açores|Azores (autonomous region)|São Miguel|3
    Ponta Delgada|Região Autónoma dos Açores|Azores (autonomous region)|São Miguel|1
    Povoação|Região Autónoma dos Açores|Azores (autonomous region)|São Miguel|3
    Ribeira Grande|Região Autónoma dos Açores|Azores (autonomous region)|São Miguel|2
    Santa Cruz da Graciosa|Região Autónoma dos Açores|Azores (autonomous region)|Graciosa|3
    Santa Cruz das Flores|Região Autónoma dos Açores|Azores (autonomous region)|Flores|3
    São Roque do Pico|Região Autónoma dos Açores|Azores (autonomous region)|Pico|3
    Velas|Região Autónoma dos Açores|Azores (autonomous region)|São Jorge|3
    Praia da Vitória|Região Autónoma dos Açores|Azores (autonomous region)|Terceira|3
    Vila do Porto|Região Autónoma dos Açores|Azores (autonomous region)|Santa Maria|3
    Vila Franca do Campo|Região Autónoma dos Açores|Azores (autonomous region)|São Miguel|3
    Calheta (Madeira)|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|3
    Câmara de Lobos|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|2
    Funchal|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|1
    Machico|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|2
    Ponta do Sol|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|3
    Porto Moniz|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|3
    Porto Santo|Região Autónoma da Madeira|Madeira (autonomous region)|Porto Santo|2
    Ribeira Brava|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|3
    Santa Cruz|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|3
    Santana|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|3
    São Vicente|Região Autónoma da Madeira|Madeira (autonomous region)|Madeira|3
  `);

  // Monuments and landmarks: name | municipality | level
  var MONUMENTS = rows(`
    Torre de Belém|Lisboa|1
    Mosteiro dos Jerónimos|Lisboa|1
    Castelo de São Jorge|Lisboa|1
    Padrão dos Descobrimentos|Lisboa|1
    Aqueduto das Águas Livres|Lisboa|2
    Elevador de Santa Justa|Lisboa|2
    Oceanário|Lisboa|1
    Museu Calouste Gulbenkian|Lisboa|2
    Museu Nacional dos Coches|Lisboa|3
    Palácio de Belém|Lisboa|2
    Palácio de São Bento|Lisboa|2
    Cristo Rei|Almada|2
    Torre dos Clérigos|Porto|1
    Estação de São Bento|Porto|2
    Livraria Lello|Porto|2
    Palácio da Bolsa|Porto|3
    Casa da Música|Porto|2
    Fundação de Serralves|Porto|3
    Caves do vinho do Porto|Vila Nova de Gaia|2
    Palácio da Pena|Sintra|1
    Quinta da Regaleira|Sintra|2
    Castelo dos Mouros|Sintra|2
    Palácio Nacional de Queluz|Sintra|3
    Convento de Cristo|Tomar|2
    Templo de Diana|Évora|2
    Capela dos Ossos|Évora|2
    Cromeleque dos Almendres|Évora|3
    Biblioteca Joanina|Coimbra|2
    Portugal dos Pequenitos|Coimbra|1
    Sé Velha|Coimbra|3
    Ruínas de Conímbriga|Condeixa-a-Nova|3
    Santuário do Bom Jesus do Monte|Braga|2
    Mosteiro de Tibães|Braga|4
    Paço dos Duques de Bragança|Guimarães|3
    Ponte de Trajano|Chaves|3
    Castelo de Almourol|Vila Nova da Barquinha|4
    Mosteiro de Santa Maria da Vitória|Batalha|3
    Ponta da Piedade|Lagos|3
    Fortaleza de Sagres|Vila do Bispo|3
    Cabo de São Vicente|Vila do Bispo|3
    Palácio do Buçaco|Mealhada|4
    Santuário de Santa Luzia|Viana do Castelo|3
    Palácio da Brejoeira|Monção|4
    Gravuras rupestres do Côa|Vila Nova de Foz Côa|3
    Aldeia histórica de Monsanto|Idanha-a-Nova|3
    Castelo de Monsaraz|Reguengos de Monsaraz|3
    Lagoa das Sete Cidades|Ponta Delgada|2
    Vale das Furnas|Povoação|3
    Cabo Girão|Câmara de Lobos|3
    Mercado dos Lavradores|Funchal|3
  `);

  // Food and products: name | where it comes from | level | English name
  var FOODS = rows(`
    a francesinha|Porto|1|francesinha (layered sandwich)
    os ovos moles|Aveiro|1|ovos moles (egg-yolk sweets)
    os pastéis de Belém|Lisboa|1|pastéis de Belém (custard tarts)
    os travesseiros|Sintra|2|travesseiros (almond puff pastries)
    o leitão assado|Bairrada|2|roast suckling pig
    a alheira|Mirandela|2|alheira sausage
    o bolo do caco|Madeira|2|bolo do caco flatbread
    o cozido das Furnas|Açores|2|cozido das Furnas (stew cooked in volcanic ground)
    a cataplana|Algarve|2|cataplana (seafood stew)
    o caldo verde|Minho|2|caldo verde (kale soup)
    as migas com carne de porco|Alentejo|3|migas (bread dish) with pork
    o vinho do Porto|Douro|1|Port wine
    o vinho verde|Minho|2|vinho verde ("green wine")
    as cavacas|Caldas da Rainha|3|cavacas (glazed biscuits)
    a posta mirandesa|Miranda do Douro|2|posta mirandesa (veal steak)
    o ananás|Açores|2|pineapple
    a banana|Madeira|2|banana
    as tripas|Porto|2|tripe stew (tripas)
    o morgado de figo|Algarve|4|morgado (fig and almond sweet)
    os pastéis de Tentúgal|Coimbra|3|pastéis de Tentúgal (thin-pastry sweets)
  `);

  // Rivers: river | city where it reaches the sea | level
  var RIVER_MOUTHS = rows(`
    Tejo|Lisboa|1
    Douro|Porto|1
    Mondego|Figueira da Foz|2
    Vouga|Aveiro|3
    Lima|Viana do Castelo|2
    Minho|Caminha|3
    Sado|Setúbal|2
    Guadiana|Vila Real de Santo António|2
    Cávado|Esposende|3
    Ave|Vila do Conde|3
    Arade|Portimão|3
    Mira|Vila Nova de Milfontes|4
  `);

  // Rivers: city | river that flows through it | level
  var RIVER_CITIES = rows(`
    Coimbra|Mondego|1
    Santarém|Tejo|2
    Peso da Régua|Douro|2
    Chaves|Tâmega|3
    Amarante|Tâmega|3
    Ponte de Lima|Lima|2
    Tomar|Nabão|3
    Leiria|Lis|3
    Mértola|Guadiana|3
    Alcácer do Sal|Sado|3
    Silves|Arade|3
    Abrantes|Tejo|3
    Vila Franca de Xira|Tejo|2
    Miranda do Douro|Douro|2
    Valença|Minho|2
    Ponte da Barca|Lima|3
    Barcelos|Cávado|3
    Tavira|Gilão|4
    Viseu|Pavia|4
    Mirandela|Tua|4
  `);

  // Prime ministers (constitutional governments): a year fully inside the term | prime minister
  var PM_YEARS = rows(`
    1977|Mário Soares
    1982|Pinto Balsemão
    1984|Mário Soares
    1986|Cavaco Silva
    1987|Cavaco Silva
    1988|Cavaco Silva
    1989|Cavaco Silva
    1990|Cavaco Silva
    1991|Cavaco Silva
    1992|Cavaco Silva
    1993|Cavaco Silva
    1994|Cavaco Silva
    1996|António Guterres
    1997|António Guterres
    1998|António Guterres
    1999|António Guterres
    2000|António Guterres
    2001|António Guterres
    2003|Durão Barroso
    2006|José Sócrates
    2007|José Sócrates
    2008|José Sócrates
    2009|José Sócrates
    2010|José Sócrates
    2012|Passos Coelho
    2013|Passos Coelho
    2014|Passos Coelho
    2016|António Costa
    2017|António Costa
    2018|António Costa
    2019|António Costa
    2020|António Costa
    2021|António Costa
    2022|António Costa
    2023|António Costa
    2025|Luís Montenegro
  `);

  // Prime ministers and their party
  var PM_PARTY = rows(`
    Mário Soares|PS
    Sá Carneiro|PSD
    Pinto Balsemão|PSD
    Cavaco Silva|PSD
    António Guterres|PS
    Durão Barroso|PSD
    Santana Lopes|PSD
    José Sócrates|PS
    Passos Coelho|PSD
    António Costa|PS
    Luís Montenegro|PSD
  `);

  // ------------------------------------------------------------ politics
  // Civics and politics, shown on History squares as "Política".
  // level | question pt | question en | answers, right one first, "pt~en"
  var POLITICS = rows(`
    1|Com que idade se pode votar em Portugal?|At what age can you vote in Portugal?|18 anos~18|16 anos~16|21 anos~21|25 anos~25
    1|Quem chefia o Governo em Portugal?|Who heads the Government in Portugal?|Primeiro-Ministro~Prime Minister|Presidente da República~President of the Republic|Presidente da Assembleia~Speaker of Parliament|Provedor de Justiça~Ombudsman
    1|Quem é o chefe de Estado em Portugal?|Who is the head of state in Portugal?|Presidente da República~President of the Republic|Primeiro-Ministro~Prime Minister|Presidente da Assembleia~Speaker of Parliament|Presidente da Câmara de Lisboa~Mayor of Lisbon
    1|Como se chama o documento com as leis fundamentais de um país?|What is the document with a country's fundamental laws called?|Constituição~Constitution|Código da Estrada~Highway Code|Orçamento~Budget|Decreto~Decree
    1|Em que cidade da Antiguidade nasceu a democracia?|In which ancient city was democracy born?|Atenas~Athens|Roma~Rome|Esparta~Sparta|Alexandria~Alexandria
    1|Como se chama um regime em que um só governante tem todo o poder, sem eleições livres?|What is a regime where one ruler holds all power, with no free elections, called?|Ditadura~Dictatorship|Democracia~Democracy|Federação~Federation|Parlamentarismo~Parliamentarism
    1|Que tipo de regime tem Portugal desde 1910?|What kind of regime has Portugal had since 1910?|República~Republic|Monarquia~Monarchy|Império~Empire|Teocracia~Theocracy
    1|Quem lidera uma câmara municipal?|Who leads a town council (câmara municipal)?|Presidente da câmara~Mayor|Primeiro-Ministro~Prime Minister|Juiz~Judge|Presidente da República~President of the Republic
    1|Que português se tornou Secretário-Geral da ONU em 2017?|Which Portuguese man became UN Secretary-General in 2017?|António Guterres~António Guterres|Durão Barroso~Durão Barroso|Mário Soares~Mário Soares|Cavaco Silva~Cavaco Silva
    2|Quantos deputados tem a Assembleia da República?|How many members does the Assembly of the Republic have?|230~230|200~200|250~250|180~180
    2|Por quantos anos é eleito o Presidente da República?|For how many years is the President of the Republic elected?|5~5|4~4|6~6|7~7
    2|Em que palácio funciona a Assembleia da República?|In which palace does the Assembly of the Republic meet?|Palácio de São Bento~São Bento Palace|Palácio de Belém~Belém Palace|Palácio da Ajuda~Ajuda Palace|Palácio de Queluz~Queluz Palace
    2|Qual é a residência oficial do Presidente da República?|What is the official residence of the President of the Republic?|Palácio de Belém~Belém Palace|Palácio de São Bento~São Bento Palace|Palácio de Mafra~Mafra Palace|Palácio da Pena~Pena Palace
    2|Em que ano foi aprovada a Constituição portuguesa atual?|In which year was Portugal's current Constitution approved?|1976~1976|1974~1974|1933~1933|1986~1986
    2|O que significa "democracia", em grego?|What does "democracy" mean in Greek?|Governo do povo~Rule by the people|Governo dos melhores~Rule by the best|Governo de um só~Rule by one|Governo dos ricos~Rule by the rich
    2|Como se chama uma votação em que os cidadãos respondem "sim" ou "não" a uma pergunta?|What is a vote where citizens answer "yes" or "no" to a question called?|Referendo~Referendum|Eleição legislativa~General election|Moção de censura~Motion of censure|Petição~Petition
    2|Quantas regiões autónomas tem Portugal?|How many autonomous regions does Portugal have?|2~2|3~3|5~5|7~7
    2|Onde fica a sede da Comissão Europeia?|Where is the European Commission based?|Bruxelas~Brussels|Estrasburgo~Strasbourg|Luxemburgo~Luxembourg|Frankfurt~Frankfurt
    2|Onde fica a sede da ONU?|Where are the United Nations headquarters?|Nova Iorque~New York|Genebra~Geneva|Paris~Paris|Bruxelas~Brussels
    2|Que órgão de soberania é o principal responsável por fazer as leis?|Which sovereign body is mainly responsible for making the laws?|Assembleia da República~Assembly of the Republic|Tribunais~Courts|Presidente da República~President of the Republic|Câmaras municipais~Town councils
    2|Quantos países fazem parte da União Europeia?|How many countries are in the European Union?|27~27|28~28|25~25|30~30
    3|Quantos anos dura uma legislatura da Assembleia da República?|How many years does a term of the Assembly of the Republic last?|4~4|5~5|3~3|6~6
    3|Quem nomeia o Primeiro-Ministro?|Who appoints the Prime Minister?|Presidente da República~President of the Republic|Assembleia da República~Assembly of the Republic|Tribunal Constitucional~Constitutional Court|Conselho de Estado~Council of State
    3|Quantos mandatos seguidos pode cumprir um Presidente da República?|How many consecutive terms can a President of the Republic serve?|2~2|1~1|3~3|Sem limite~No limit
    3|Que tribunal verifica se as leis respeitam a Constituição?|Which court checks that laws respect the Constitution?|Tribunal Constitucional~Constitutional Court|Tribunal de Contas~Court of Auditors|Supremo Tribunal de Justiça~Supreme Court of Justice|Tribunal da Relação~Court of Appeal
    3|Quem é o Comandante Supremo das Forças Armadas?|Who is the Supreme Commander of the Armed Forces?|Presidente da República~President of the Republic|Primeiro-Ministro~Prime Minister|Ministro da Defesa~Minister of Defence|Chefe do Estado-Maior~Chief of Staff
    3|Que poder pertence aos tribunais?|Which power belongs to the courts?|Poder judicial~Judicial power|Poder legislativo~Legislative power|Poder executivo~Executive power|Poder local~Local power
    3|Que pensador francês defendeu a separação dos poderes legislativo, executivo e judicial?|Which French thinker argued for separating legislative, executive and judicial power?|Montesquieu~Montesquieu|Voltaire~Voltaire|Rousseau~Rousseau|Descartes~Descartes
    3|Quando o Presidente da República recusa promulgar uma lei, diz-se que a…|When the President refuses to sign a law, it is said that he or she…|vetou~vetoed it|promulgou~enacted it|revogou~repealed it|referendou~countersigned it
    3|Em que cidade fica a sede oficial do Parlamento Europeu?|In which city is the European Parliament's official seat?|Estrasburgo~Strasbourg|Bruxelas~Brussels|Luxemburgo~Luxembourg|Haia~The Hague
    3|Que português presidiu à Comissão Europeia de 2004 a 2014?|Which Portuguese man led the European Commission from 2004 to 2014?|Durão Barroso~Durão Barroso|António Guterres~António Guterres|António Costa~António Costa|Cavaco Silva~Cavaco Silva
    3|Que português se tornou Presidente do Conselho Europeu em 2024?|Which Portuguese man became President of the European Council in 2024?|António Costa~António Costa|Durão Barroso~Durão Barroso|António Guterres~António Guterres|Marcelo Rebelo de Sousa~Marcelo Rebelo de Sousa
    3|O que é a NATO?|What is NATO?|Uma aliança militar~A military alliance|Um banco europeu~A European bank|Uma agência espacial~A space agency|Um tribunal internacional~An international court
    4|Quantos órgãos de soberania tem Portugal?|How many sovereign bodies does Portugal have?|4~4|3~3|2~2|5~5
    4|Quem substitui o Presidente da República quando está impedido?|Who stands in for the President of the Republic when unable to serve?|Presidente da Assembleia da República~Speaker of the Assembly of the Republic|Primeiro-Ministro~Prime Minister|Presidente do Tribunal Constitucional~President of the Constitutional Court|Ministro da Administração Interna~Minister of Internal Affairs
    4|Quantos municípios tem Portugal?|How many municipalities does Portugal have?|308~308|278~278|412~412|250~250
    4|Quem aprova o Orçamento do Estado?|Who approves the State Budget?|Assembleia da República~Assembly of the Republic|Governo~Government|Presidente da República~President of the Republic|Banco de Portugal~Bank of Portugal
    4|A que entidade pode um cidadão queixar-se de uma injustiça da administração pública?|To whom can a citizen complain about unfair treatment by public services?|Provedor de Justiça~Ombudsman|Tribunal de Contas~Court of Auditors|Conselho de Estado~Council of State|Banco de Portugal~Bank of Portugal
    4|Que órgão aconselha o Presidente da República em decisões importantes?|Which body advises the President of the Republic on major decisions?|Conselho de Estado~Council of State|Conselho de Ministros~Council of Ministers|Tribunal Constitucional~Constitutional Court|Provedor de Justiça~Ombudsman
    4|Como se chama a votação no parlamento que pode fazer cair o Governo?|What is the parliamentary vote that can bring down the Government called?|Moção de censura~Motion of censure|Referendo~Referendum|Veto~Veto|Petição~Petition
  `);

  // Former Portuguese territories: country | capital | year of independence | level
  //   | country with its article ("o Brasil"), '' when none | English country | English capital
  var COLONIES = rows(`
    Brasil|Brasília|1822|2|o Brasil|Brazil|Brasília
    Guiné-Bissau|Bissau||3|a Guiné-Bissau|Guinea-Bissau|Bissau
    Angola|Luanda|1975|2||Angola|Luanda
    Moçambique|Maputo|1975|2||Mozambique|Maputo
    Cabo Verde|Praia|1975|2||Cape Verde|Praia
    São Tomé e Príncipe|São Tomé|1975|3||São Tomé and Príncipe|São Tomé
    Timor-Leste|Díli||3||East Timor|Dili
  `);

  // ------------------------------------------------------------- science
  // Elements: atomic number | symbol | pt | en | group ('' none) | level
  var ELEMENTS = rows(`
    1|H|Hidrogénio|Hydrogen||1
    2|He|Hélio|Helium|noble|1
    3|Li|Lítio|Lithium|alkali|3
    4|Be|Berílio|Beryllium||4
    5|B|Boro|Boron||4
    6|C|Carbono|Carbon||1
    7|N|Azoto|Nitrogen||2
    8|O|Oxigénio|Oxygen||1
    9|F|Flúor|Fluorine|halogen|3
    10|Ne|Néon|Neon|noble|2
    11|Na|Sódio|Sodium|alkali|2
    12|Mg|Magnésio|Magnesium||3
    13|Al|Alumínio|Aluminium||2
    14|Si|Silício|Silicon||3
    15|P|Fósforo|Phosphorus||3
    16|S|Enxofre|Sulfur||3
    17|Cl|Cloro|Chlorine|halogen|2
    18|Ar|Árgon|Argon|noble|3
    19|K|Potássio|Potassium|alkali|2
    20|Ca|Cálcio|Calcium||2
    21|Sc|Escândio|Scandium||4
    22|Ti|Titânio|Titanium||3
    23|V|Vanádio|Vanadium||4
    24|Cr|Crómio|Chromium||4
    25|Mn|Manganês|Manganese||4
    26|Fe|Ferro|Iron||1
    27|Co|Cobalto|Cobalt||4
    28|Ni|Níquel|Nickel||3
    29|Cu|Cobre|Copper||2
    30|Zn|Zinco|Zinc||3
    31|Ga|Gálio|Gallium||4
    32|Ge|Germânio|Germanium||4
    33|As|Arsénio|Arsenic||4
    34|Se|Selénio|Selenium||4
    35|Br|Bromo|Bromine|halogen|4
    36|Kr|Crípton|Krypton|noble|4
    37|Rb|Rubídio|Rubidium|alkali|4
    38|Sr|Estrôncio|Strontium||4
    39|Y|Ítrio|Yttrium||4
    40|Zr|Zircónio|Zirconium||4
    41|Nb|Nióbio|Niobium||4
    42|Mo|Molibdénio|Molybdenum||4
    43|Tc|Tecnécio|Technetium||4
    44|Ru|Ruténio|Ruthenium||4
    45|Rh|Ródio|Rhodium||4
    46|Pd|Paládio|Palladium||4
    47|Ag|Prata|Silver||2
    48|Cd|Cádmio|Cadmium||4
    49|In|Índio|Indium||4
    50|Sn|Estanho|Tin||3
    51|Sb|Antimónio|Antimony||4
    52|Te|Telúrio|Tellurium||4
    53|I|Iodo|Iodine|halogen|3
    54|Xe|Xénon|Xenon|noble|4
    55|Cs|Césio|Caesium|alkali|4
    56|Ba|Bário|Barium||4
    57|La|Lantânio|Lanthanum||4
    58|Ce|Cério|Cerium||4
    59|Pr|Praseodímio|Praseodymium||4
    60|Nd|Neodímio|Neodymium||4
    61|Pm|Promécio|Promethium||4
    62|Sm|Samário|Samarium||4
    63|Eu|Európio|Europium||4
    64|Gd|Gadolínio|Gadolinium||4
    65|Tb|Térbio|Terbium||4
    66|Dy|Disprósio|Dysprosium||4
    67|Ho|Hólmio|Holmium||4
    68|Er|Érbio|Erbium||4
    69|Tm|Túlio|Thulium||4
    70|Yb|Itérbio|Ytterbium||4
    71|Lu|Lutécio|Lutetium||4
    72|Hf|Háfnio|Hafnium||4
    73|Ta|Tântalo|Tantalum||4
    74|W|Tungsténio|Tungsten||4
    75|Re|Rénio|Rhenium||4
    76|Os|Ósmio|Osmium||4
    77|Ir|Irídio|Iridium||4
    78|Pt|Platina|Platinum||3
    79|Au|Ouro|Gold||1
    80|Hg|Mercúrio|Mercury||2
    81|Tl|Tálio|Thallium||4
    82|Pb|Chumbo|Lead||2
    83|Bi|Bismuto|Bismuth||4
    84|Po|Polónio|Polonium||4
    85|At|Ástato|Astatine|halogen|4
    86|Rn|Rádon|Radon|noble|4
    87|Fr|Frâncio|Francium|alkali|4
    88|Ra|Rádio|Radium||4
    89|Ac|Actínio|Actinium||4
    90|Th|Tório|Thorium||4
    91|Pa|Protactínio|Protactinium||4
    92|U|Urânio|Uranium||3
    93|Np|Neptúnio|Neptunium||4
    94|Pu|Plutónio|Plutonium||4
    95|Am|Amerício|Americium||4
    96|Cm|Cúrio|Curium||4
    97|Bk|Berquélio|Berkelium||4
    98|Cf|Califórnio|Californium||4
    99|Es|Einsténio|Einsteinium||4
    100|Fm|Férmio|Fermium||4
    101|Md|Mendelévio|Mendelevium||4
    102|No|Nobélio|Nobelium||4
    103|Lr|Laurêncio|Lawrencium||4
  `);
  var ELEMENT_GROUPS = {
    noble: { pt: 'um gás nobre', en: 'a noble gas' },
    alkali: { pt: 'um metal alcalino', en: 'an alkali metal' },
    halogen: { pt: 'um halogéneo', en: 'a halogen' }
  };

  // Animals: pt | en | class | level
  var ANIMALS = rows(`
    cão|dog|mammal|1
    gato|cat|mammal|1
    vaca|cow|mammal|1
    cavalo|horse|mammal|1
    baleia|whale|mammal|1
    golfinho|dolphin|mammal|1
    morcego|bat|mammal|2
    ornitorrinco|platypus|mammal|3
    canguru|kangaroo|mammal|1
    elefante|elephant|mammal|1
    leão|lion|mammal|1
    urso|bear|mammal|1
    coelho|rabbit|mammal|1
    foca|seal|mammal|2
    lince-ibérico|Iberian lynx|mammal|2
    ouriço-cacheiro|hedgehog|mammal|2
    toupeira|mole|mammal|2
    hipopótamo|hippopotamus|mammal|2
    girafa|giraffe|mammal|1
    orca|orca|mammal|2
    pinguim|penguin|bird|1
    avestruz|ostrich|bird|1
    águia|eagle|bird|1
    coruja|owl|bird|1
    galinha|chicken|bird|1
    pato|duck|bird|1
    papagaio|parrot|bird|1
    cegonha|stork|bird|2
    gaivota|seagull|bird|1
    pardal|sparrow|bird|1
    flamingo|flamingo|bird|2
    colibri|hummingbird|bird|2
    kiwi|kiwi (bird)|bird|3
    tartaruga|turtle|reptile|1
    crocodilo|crocodile|reptile|1
    cobra|snake|reptile|1
    lagartixa|wall lizard|reptile|2
    camaleão|chameleon|reptile|2
    iguana|iguana|reptile|2
    jacaré|alligator|reptile|2
    víbora|viper|reptile|2
    sapo|toad|amphibian|2
    rã|frog|amphibian|2
    salamandra|salamander|amphibian|2
    tritão|newt|amphibian|3
    axolote|axolotl|amphibian|3
    tubarão|shark|fish|1
    sardinha|sardine|fish|1
    atum|tuna|fish|1
    salmão|salmon|fish|1
    cavalo-marinho|seahorse|fish|2
    enguia|eel|fish|3
    raia|ray (fish)|fish|3
    bacalhau|cod|fish|1
    peixe-palhaço|clownfish|fish|2
    carpa|carp|fish|2
    formiga|ant|insect|1
    abelha|bee|insect|1
    borboleta|butterfly|insect|1
    joaninha|ladybird|insect|1
    mosca|fly|insect|1
    gafanhoto|grasshopper|insect|2
    libelinha|dragonfly|insect|2
    barata|cockroach|insect|2
    louva-a-deus|praying mantis|insect|2
    aranha|spider|arachnid|2
    escorpião|scorpion|arachnid|2
    carraça|tick|arachnid|3
    polvo|octopus|mollusc|2
    caracol|snail|mollusc|2
    lula|squid|mollusc|2
    mexilhão|mussel|mollusc|3
    amêijoa|clam|mollusc|3
    caranguejo|crab|crustacean|2
    lagosta|lobster|crustacean|2
    camarão|shrimp|crustacean|2
    percebe|goose barnacle|crustacean|4
    coala|koala|mammal|2
    panda|panda|mammal|1
    rinoceronte|rhinoceros|mammal|1
    zebra|zebra|mammal|1
    camelo|camel|mammal|1
    dromedário|dromedary|mammal|2
    lama|llama|mammal|2
    gorila|gorilla|mammal|1
    chimpanzé|chimpanzee|mammal|1
    orangotango|orangutan|mammal|2
    lontra|otter|mammal|2
    castor|beaver|mammal|2
    esquilo|squirrel|mammal|1
    morsa|walrus|mammal|2
    leão-marinho|sea lion|mammal|3
    urso-polar|polar bear|mammal|1
    javali|wild boar|mammal|2
    veado|deer|mammal|1
    alce|moose|mammal|2
    rena|reindeer|mammal|2
    bisonte|bison|mammal|2
    búfalo|buffalo|mammal|2
    hiena|hyena|mammal|2
    chita|cheetah|mammal|1
    leopardo|leopard|mammal|1
    jaguar|jaguar|mammal|2
    puma|puma|mammal|2
    lobo|wolf|mammal|1
    raposa|fox|mammal|1
    texugo|badger|mammal|2
    doninha|weasel|mammal|3
    furão|ferret|mammal|2
    hamster|hamster|mammal|1
    porquinho-da-índia|guinea pig|mammal|1
    equidna|echidna|mammal|4
    tatu|armadillo|mammal|3
    preguiça|sloth|mammal|2
    papa-formigas|anteater|mammal|2
    burro|donkey|mammal|1
    lebre|hare|mammal|2
    ratazana|rat|mammal|1
    touro|bull|mammal|1
    tigre|tiger|mammal|1
    macaco|monkey|mammal|1
    lémure|lemur|mammal|3
    manatim|manatee|mammal|3
    narval|narwhal|mammal|3
    cachalote|sperm whale|mammal|2
    falcão|falcon|bird|1
    abutre|vulture|bird|2
    emu|emu|bird|3
    pelicano|pelican|bird|1
    garça|heron|bird|2
    pombo|pigeon|bird|1
    rola|turtle dove|bird|2
    andorinha|swallow|bird|1
    melro|blackbird|bird|2
    rouxinol|nightingale|bird|2
    canário|canary|bird|1
    periquito|budgerigar|bird|1
    arara|macaw|bird|2
    tucano|toucan|bird|1
    pica-pau|woodpecker|bird|1
    corvo|raven|bird|1
    pavão|peacock|bird|1
    peru|turkey|bird|1
    galo|rooster|bird|1
    ganso|goose|bird|1
    cisne|swan|bird|1
    perdiz|partridge|bird|2
    codorniz|quail|bird|2
    faisão|pheasant|bird|2
    cuco|cuckoo|bird|2
    poupa|hoopoe|bird|3
    guarda-rios|kingfisher|bird|3
    albatroz|albatross|bird|2
    condor|condor|bird|2
    cágado|terrapin|reptile|2
    píton|python|reptile|1
    jiboia|boa|reptile|2
    cascavel|rattlesnake|reptile|1
    osga|gecko|reptile|2
    dragão-de-komodo|Komodo dragon|reptile|2
    lagarto|lizard|reptile|1
    naja|cobra|reptile|2
    truta|trout|fish|1
    espadarte|swordfish|fish|2
    linguado|sole|fish|2
    robalo|sea bass|fish|2
    dourada|gilt-head bream|fish|2
    piranha|piranha|fish|1
    peixe-dourado|goldfish|fish|1
    moreia|moray eel|fish|2
    carapau|horse mackerel|fish|2
    cavala|mackerel|fish|2
    pescada|hake|fish|2
    vespa|wasp|insect|1
    mosquito|mosquito|insect|1
    traça|clothes moth|insect|2
    grilo|cricket|insect|1
    pulga|flea|insect|2
    piolho|louse|insect|2
    besouro|beetle|insect|1
    cigarra|cicada|insect|2
    térmita|termite|insect|2
    pirilampo|firefly|insect|2
    tarântula|tarantula|arachnid|2
    viúva-negra|black widow|arachnid|2
    ácaro|mite|arachnid|3
    opilião|harvestman|arachnid|4
    lesma|slug|mollusc|2
    choco|cuttlefish|mollusc|2
    ostra|oyster|mollusc|2
    berbigão|cockle|mollusc|3
    búzio|whelk|mollusc|3
    lapa|limpet|mollusc|3
    náutilo|nautilus|mollusc|4
    lagostim|langoustine|crustacean|2
    santola|spider crab|crustacean|2
    bicho-de-conta|woodlouse|crustacean|4
    craca|acorn barnacle|crustacean|4
  `);
  // Class name, and the same with its article ("uma ave", "an insect").
  var ANIMAL_CLASSES = {
    mammal: { pt: 'mamífero', en: 'mammal', apt: 'um mamífero', aen: 'a mammal' },
    bird: { pt: 'ave', en: 'bird', apt: 'uma ave', aen: 'a bird' },
    reptile: { pt: 'réptil', en: 'reptile', apt: 'um réptil', aen: 'a reptile' },
    amphibian: { pt: 'anfíbio', en: 'amphibian', apt: 'um anfíbio', aen: 'an amphibian' },
    fish: { pt: 'peixe', en: 'fish', apt: 'um peixe', aen: 'a fish' },
    insect: { pt: 'inseto', en: 'insect', apt: 'um inseto', aen: 'an insect' },
    arachnid: { pt: 'aracnídeo', en: 'arachnid', apt: 'um aracnídeo', aen: 'an arachnid' },
    mollusc: { pt: 'molusco', en: 'mollusc', apt: 'um molusco', aen: 'a mollusc' },
    crustacean: { pt: 'crustáceo', en: 'crustacean', apt: 'um crustáceo', aen: 'a crustacean' }
  };

  // The body: part (pt) | part (en) | what it does (pt) | (en) | level
  var BODY = rows(`
    coração|heart|bombeia o sangue pelo corpo|pumps blood around the body|1
    pulmões|lungs|fazem as trocas de oxigénio e dióxido de carbono|exchange oxygen and carbon dioxide|1
    estômago|stomach|mistura e digere os alimentos com ácido|mixes and digests food with acid|1
    fígado|liver|produz a bílis|produces bile|2
    rins|kidneys|filtram o sangue e produzem a urina|filter the blood and make urine|2
    cérebro|brain|controla o corpo e o pensamento|controls the body and thinking|1
    intestino delgado|small intestine|absorve os nutrientes dos alimentos|absorbs nutrients from food|2
    intestino grosso|large intestine|absorve a água e forma as fezes|absorbs water and forms faeces|3
    pâncreas|pancreas|produz insulina|produces insulin|3
    bexiga|bladder|guarda a urina|stores urine|2
    traqueia|windpipe (trachea)|leva o ar até aos pulmões|carries air to the lungs|2
    esófago|oesophagus|leva os alimentos da boca ao estômago|carries food from the mouth to the stomach|2
    glóbulos vermelhos|red blood cells|transportam o oxigénio|carry oxygen|2
    glóbulos brancos|white blood cells|defendem o corpo das infeções|defend the body against infections|2
    plaquetas|platelets|ajudam o sangue a coagular|help the blood to clot|3
    pele|skin|é o maior órgão do corpo|is the largest organ of the body|2
    fémur|femur|é o osso mais comprido do corpo|is the longest bone in the body|2
    estribo|stapes (stirrup)|é o osso mais pequeno do corpo, no ouvido|is the smallest bone in the body, in the ear|3
    crânio|skull|protege o cérebro|protects the brain|1
    costelas|ribs|protegem o coração e os pulmões|protect the heart and lungs|1
    rótula|kneecap|protege a articulação do joelho|protects the knee joint|2
    coluna vertebral|spine|protege a medula espinal|protects the spinal cord|2
    diafragma|diaphragm|é o músculo principal da respiração|is the main breathing muscle|3
    córnea|cornea|é a parte transparente da frente do olho|is the clear front part of the eye|3
    tímpano|eardrum|vibra com o som|vibrates with sound|3
  `);

  // Planets in order from the Sun, with size rank (1 = biggest): pt | en | size | rocky (1) or giant (0)
  var PLANETS = rows(`
    Mercúrio|Mercury|8|1
    Vénus|Venus|6|1
    Terra|Earth|5|1
    Marte|Mars|7|1
    Júpiter|Jupiter|1|0
    Saturno|Saturn|2|0
    Úrano|Uranus|3|0
    Neptuno|Neptune|4|0
  `);

  // SI quantities: quantity pt | en | unit (pt) | unit (en) | symbol | level
  var UNITS = rows(`
    comprimento|length|metro|metre|m|1
    massa|mass|quilograma|kilogram|kg|1
    tempo|time|segundo|second|s|1
    força|force|newton|newton|N|2
    energia|energy|joule|joule|J|2
    potência|power|watt|watt|W|2
    pressão|pressure|pascal|pascal|Pa|3
    temperatura (absoluta)|(absolute) temperature|kelvin|kelvin|K|3
    corrente elétrica|electric current|ampere|ampere|A|3
    tensão elétrica|voltage|volt|volt|V|2
    resistência elétrica|electrical resistance|ohm|ohm|Ω|3
    frequência|frequency|hertz|hertz|Hz|3
    carga elétrica|electric charge|coulomb|coulomb|C|4
    quantidade de matéria|amount of substance|mole|mole|mol|4
    intensidade luminosa|luminous intensity|candela|candela|cd|4
  `);

  // Continents and oceans, biggest first: pt | en
  var CONTINENTS = rows(`
    Ásia|Asia
    África|Africa
    América do Norte|North America
    América do Sul|South America
    Antártida|Antarctica
    Europa|Europe
    Oceânia|Oceania
  `);
  var OCEANS = rows(`
    Pacífico|Pacific
    Atlântico|Atlantic
    Índico|Indian
    Antártico|Southern
    Ártico|Arctic
  `);

  // Discoveries and inventions: year | who (pt) | who (en) | what pt | what en | level
  var DISCOVERIES = rows(`
    1687|Isaac Newton|Isaac Newton|publicou a lei da gravitação universal|published the law of universal gravitation|3
    1859|Charles Darwin|Charles Darwin|publicou A Origem das Espécies|published On the Origin of Species|3
    1876|Alexander Graham Bell|Alexander Graham Bell|patenteou o telefone|patented the telephone|2
    1879|Thomas Edison|Thomas Edison|criou uma lâmpada elétrica prática|made a practical electric light bulb|2
    1895|Wilhelm Röntgen|Wilhelm Röntgen|descobriu os raios X|discovered X-rays|3
    1898|Marie Curie|Marie Curie|descobriu o rádio e o polónio|discovered radium and polonium|3
    1903|os irmãos Wright|the Wright brothers|fizeram o primeiro voo de avião a motor|made the first powered aeroplane flight|2
    1905|Albert Einstein|Albert Einstein|publicou a teoria da relatividade restrita|published the theory of special relativity|3
    1928|Alexander Fleming|Alexander Fleming|descobriu a penicilina|discovered penicillin|2
    1953|Watson e Crick|Watson and Crick|descreveram a dupla hélice do ADN|described the double helix of DNA|4
    1957|a União Soviética|the Soviet Union|lançou o Sputnik, o primeiro satélite artificial|launched Sputnik, the first artificial satellite|3
    1961|Yuri Gagarin|Yuri Gagarin|foi o primeiro ser humano no espaço|became the first human in space|2
    1969|Neil Armstrong|Neil Armstrong|foi o primeiro a pisar a Lua|became the first person to walk on the Moon|1
    1885|Louis Pasteur|Louis Pasteur|testou a vacina contra a raiva|tested the rabies vaccine|3
    1610|Galileu Galilei|Galileo Galilei|observou as luas de Júpiter com um telescópio|observed Jupiter's moons through a telescope|3
    1543|Nicolau Copérnico|Nicolaus Copernicus|publicou o livro que pôs o Sol no centro do Universo|published the book that put the Sun at the centre of the Universe|3
    1869|Dmitri Mendeleiev|Dmitri Mendeleev|publicou a tabela periódica que previu elementos ainda por descobrir|published the periodic table that predicted undiscovered elements|3
    1990|a NASA|NASA|lançou o telescópio espacial Hubble|launched the Hubble Space Telescope|3
  `);

  // ---------------------------------------------------------- portuguese
  // Regular verbs, by ending.
  // Regular verbs. Spelling changes (ficar → fiquei, chegar → chegue, começar → comecei)
  // are applied by the generator; verbs with other changes are left out.
  var VERBS_AR = (
    'falar cantar andar estudar trabalhar morar nadar jantar gostar lavar levar olhar ajudar chamar comprar cozinhar desenhar ' +
    'escutar esperar gritar saltar pintar viajar visitar mandar tomar usar entrar tirar guardar ganhar acabar acordar deitar ' +
    'mostrar perguntar pensar preparar procurar sonhar voltar saltitar abandonar abanar abraçar abrandar acalmar acampar ' +
    'aceitar acelerar acenar acertar achar acompanhar aconselhar acreditar acusar adivinhar adorar afastar afinar afirmar ' +
    'afogar agarrar agitar agrupar aguentar ajustar alargar alcançar alegrar alertar alimentar alinhar almoçar alterar alugar ' +
    'amar amarrar amassar ameaçar analisar animar anotar apagar apanhar apelar apertar aplicar apoiar apontar apostar ' +
    'apresentar apressar aproveitar aproximar aprovar arrancar arranjar arrastar arrumar assaltar assar assinar assustar ' +
    'atacar atar aterrar atirar atrasar atravessar atuar aumentar autorizar avançar avisar baixar balançar batizar beijar ' +
    'bocejar brilhar brincar brindar buscar calar calcular calçar caminhar cancelar cansar capturar carimbar carregar casar ' +
    'castigar causar cavar celebrar cercar chegar cheirar chocar chorar chutar circular citar classificar cobrar colar ' +
    'colecionar colocar comandar combinar começar comentar comparar completar complicar comunicar concordar confirmar ' +
    'conjugar conquistar consertar conservar consolar consultar contar continuar contratar controlar conversar convidar ' +
    'cortar costurar cravar criticar cruzar cuidar culpar cultivar cumprimentar curar dançar declarar decorar dedicar deixar ' +
    'demorar depositar derrubar descansar descascar desculpar desejar desfilar desligar desmontar despejar despertar destacar ' +
    'determinar devorar discordar disfarçar disparar dispensar dobrar dominar durar editar educar efetuar eliminar ' +
    'embrulhar empatar empregar emprestar empurrar encaixar encantar encerrar encontrar enfeitar enfrentar enganar engordar ' +
    'enrolar ensinar enterrar entregar enumerar equipar errar escalar escapar escovar esforçar esfregar esgotar espalhar ' +
    'espantar espetar espirrar espreitar estacionar esticar estimar estragar evitar exagerar examinar experimentar ' +
    'explicar explorar expressar expulsar fabricar falhar faltar fechar felicitar festejar ficar filmar fixar flutuar formar ' +
    'fotografar fritar fumar funcionar furar gaguejar galopar gastar gelar gerar girar governar gravar habitar habituar ' +
    'herdar hesitar iluminar imaginar imitar importar impressionar inclinar informar inspirar instalar interessar interrogar ' +
    'inundar inventar investigar irritar isolar jogar juntar jurar lamentar lançar largar lembrar levantar libertar lidar ' +
    'ligar limitar limpar livrar localizar lutar mamar manchar marcar mastigar matar memorizar mencionar mergulhar ' +
    'mimar misturar molhar montar mudar multiplicar murchar namorar narrar navegar necessitar negar notar observar obrigar ' +
    'ocupar operar ordenar organizar orientar pagar parar participar passar patinar pedalar pegar pendurar perfurar perturbar ' +
    'pesar pescar picar pilotar pisar plantar posar pousar praticar precisar preocupar preservar pressionar prestar programar ' +
    'projetar prolongar provar provocar publicar puxar quebrar queimar raspar rasgar realizar reciclar reclamar ' +
    'recomendar recordar recuperar recusar refrescar regar registar regressar relaxar remar remendar renovar reparar reservar ' +
    'resgatar resmungar respeitar respirar retirar revelar rezar rimar riscar rodar roubar salgar salvar ' +
    'sangrar secar segurar sentar separar serrar simular sinalizar situar sobrar soltar somar soprar sublinhar sujar suportar ' +
    'suspirar sustentar tapar tatuar telefonar temperar tentar terminar testar tocar tornar transformar transportar tratar ' +
    'travar treinar trepar tricotar triunfar trocar ultrapassar utilizar vacinar validar vasculhar vendar verificar vibrar ' +
    'vingar virar votar zangar zelar zombar'
  ).split(' ');
  var VERBS_ER = (
    'aprender beber comer correr escrever vender viver responder receber meter bater entender depender esconder varrer sofrer ' +
    'absolver absorver acender acolher apreender atender ceder colher combater cometer comover compreender comprometer ' +
    'conceber conceder corresponder debater defender desenvolver devolver dissolver empreender encher envolver escolher ' +
    'escorrer estender exceder intrometer lamber mexer morder morrer mover ofender percorrer perceber preencher ' +
    'pretender proceder prometer promover recolher recorrer remover render repreender resolver revolver socorrer sorver ' +
    'submeter suceder surpreender suspender temer tremer'
  ).split(' ');
  var VERBS_IR = (
    'partir abrir assistir decidir dividir discutir existir garantir imprimir insistir permitir resistir unir cumprir admitir ' +
    'aplaudir assumir aludir coincidir comprimir confundir definir deprimir desistir difundir emitir evadir ' +
    'exibir expandir exprimir fundir iludir inibir invadir nutrir omitir oprimir persistir persuadir presidir ' +
    'presumir repartir reprimir residir resumir subsistir sucumbir suprimir transmitir'
  ).split(' ');
  // Irregular verbs: infinitive | present (eu, tu, ele, nós, eles) | preterite | imperfect | future (same order)
  var VERBS_IRREGULAR = rows(`
    ser|sou,és,é,somos,são|fui,foste,foi,fomos,foram|era,eras,era,éramos,eram|serei,serás,será,seremos,serão
    estar|estou,estás,está,estamos,estão|estive,estiveste,esteve,estivemos,estiveram|estava,estavas,estava,estávamos,estavam|estarei,estarás,estará,estaremos,estarão
    ter|tenho,tens,tem,temos,têm|tive,tiveste,teve,tivemos,tiveram|tinha,tinhas,tinha,tínhamos,tinham|terei,terás,terá,teremos,terão
    ir|vou,vais,vai,vamos,vão|fui,foste,foi,fomos,foram|ia,ias,ia,íamos,iam|irei,irás,irá,iremos,irão
    fazer|faço,fazes,faz,fazemos,fazem|fiz,fizeste,fez,fizemos,fizeram|fazia,fazias,fazia,fazíamos,faziam|farei,farás,fará,faremos,farão
    dizer|digo,dizes,diz,dizemos,dizem|disse,disseste,disse,dissemos,disseram|dizia,dizias,dizia,dizíamos,diziam|direi,dirás,dirá,diremos,dirão
    poder|posso,podes,pode,podemos,podem|pude,pudeste,pôde,pudemos,puderam|podia,podias,podia,podíamos,podiam|poderei,poderás,poderá,poderemos,poderão
    querer|quero,queres,quer,queremos,querem|quis,quiseste,quis,quisemos,quiseram|queria,querias,queria,queríamos,queriam|quererei,quererás,quererá,quereremos,quererão
    ver|vejo,vês,vê,vemos,veem|vi,viste,viu,vimos,viram|via,vias,via,víamos,viam|verei,verás,verá,veremos,verão
    vir|venho,vens,vem,vimos,vêm|vim,vieste,veio,viemos,vieram|vinha,vinhas,vinha,vínhamos,vinham|virei,virás,virá,viremos,virão
    dar|dou,dás,dá,damos,dão|dei,deste,deu,demos,deram|dava,davas,dava,dávamos,davam|darei,darás,dará,daremos,darão
    saber|sei,sabes,sabe,sabemos,sabem|soube,soubeste,soube,soubemos,souberam|sabia,sabias,sabia,sabíamos,sabiam|saberei,saberás,saberá,saberemos,saberão
    pôr|ponho,pões,põe,pomos,põem|pus,puseste,pôs,pusemos,puseram|punha,punhas,punha,púnhamos,punham|porei,porás,porá,poremos,porão
    trazer|trago,trazes,traz,trazemos,trazem|trouxe,trouxeste,trouxe,trouxemos,trouxeram|trazia,trazias,trazia,trazíamos,traziam|trarei,trarás,trará,traremos,trarão
    ler|leio,lês,lê,lemos,leem|li,leste,leu,lemos,leram|lia,lias,lia,líamos,liam|lerei,lerás,lerá,leremos,lerão
    ouvir|ouço,ouves,ouve,ouvimos,ouvem|ouvi,ouviste,ouviu,ouvimos,ouviram|ouvia,ouvias,ouvia,ouvíamos,ouviam|ouvirei,ouvirás,ouvirá,ouviremos,ouvirão
    pedir|peço,pedes,pede,pedimos,pedem|pedi,pediste,pediu,pedimos,pediram|pedia,pedias,pedia,pedíamos,pediam|pedirei,pedirás,pedirá,pediremos,pedirão
    dormir|durmo,dormes,dorme,dormimos,dormem|dormi,dormiste,dormiu,dormimos,dormiram|dormia,dormias,dormia,dormíamos,dormiam|dormirei,dormirás,dormirá,dormiremos,dormirão
    sair|saio,sais,sai,saímos,saem|saí,saíste,saiu,saímos,saíram|saía,saías,saía,saíamos,saíam|sairei,sairás,sairá,sairemos,sairão
  `);

  // Plurals: singular | plural
  var PLURALS = rows(`
    avião|aviões
    botão|botões
    coração|corações
    limão|limões
    leão|leões
    balão|balões
    camião|camiões
    canção|canções
    lição|lições
    estação|estações
    melão|melões
    televisão|televisões
    ladrão|ladrões
    portão|portões
    cartão|cartões
    pulmão|pulmões
    feijão|feijões
    pão|pães
    cão|cães
    alemão|alemães
    capitão|capitães
    escrivão|escrivães
    mão|mãos
    irmão|irmãos
    cidadão|cidadãos
    cristão|cristãos
    órgão|órgãos
    órfão|órfãos
    grão|grãos
    chão|chãos
    sótão|sótãos
    animal|animais
    jornal|jornais
    canal|canais
    hospital|hospitais
    sinal|sinais
    quintal|quintais
    postal|postais
    pardal|pardais
    metal|metais
    papel|papéis
    anel|anéis
    pastel|pastéis
    hotel|hotéis
    painel|painéis
    túnel|túneis
    móvel|móveis
    nível|níveis
    automóvel|automóveis
    farol|faróis
    lençol|lençóis
    caracol|caracóis
    girassol|girassóis
    anzol|anzóis
    espanhol|espanhóis
    barril|barris
    funil|funis
    réptil|répteis
    fóssil|fósseis
    fácil|fáceis
    útil|úteis
    difícil|difíceis
    azul|azuis
    flor|flores
    mar|mares
    colher|colheres
    mulher|mulheres
    motor|motores
    professor|professores
    luz|luzes
    nariz|narizes
    rapaz|rapazes
    cruz|cruzes
    voz|vozes
    vez|vezes
    país|países
    mês|meses
    inglês|ingleses
    português|portugueses
    gás|gases
    lápis|lápis
    pires|pires
    vírus|vírus
    tórax|tórax
    cais|cais
    atlas|atlas
    jardim|jardins
    homem|homens
    nuvem|nuvens
    viagem|viagens
    som|sons
    atum|atuns
    bombom|bombons
    chapéu|chapéus
    troféu|troféus
    céu|céus
    guarda-chuva|guarda-chuvas
    beija-flor|beija-flores
    segunda-feira|segundas-feiras
    cachorro-quente|cachorros-quentes
    obra-prima|obras-primas
  `);

  // Masculine | feminine
  var FEMININES = rows(`
    ator|atriz
    cão|cadela
    cavalo|égua
    boi|vaca
    galo|galinha
    carneiro|ovelha
    bode|cabra
    rei|rainha
    príncipe|princesa
    imperador|imperatriz
    herói|heroína
    poeta|poetisa
    padrinho|madrinha
    genro|nora
    padrasto|madrasta
    homem|mulher
    pai|mãe
    irmão|irmã
    avô|avó
    frade|freira
    leão|leoa
    ladrão|ladra
    alemão|alemã
    cidadão|cidadã
    campeão|campeã
    patrão|patroa
    conde|condessa
    duque|duquesa
    barão|baronesa
    sacerdote|sacerdotisa
    juiz|juíza
    freguês|freguesa
    rapaz|rapariga
    cavalheiro|dama
    czar|czarina
    tigre|tigresa
    pavão|pavoa
    porco|porca
    lobo|loba
    doutor|doutora
    deus|deusa
    abade|abadessa
    sultão|sultana
    cantor|cantora
    autor|autora
    compadre|comadre
  `);

  // Collective noun | what it groups (pt) | (en)
  var COLLECTIVES = rows(`
    cardume|peixes|fish
    alcateia|lobos|wolves
    enxame|abelhas|bees
    rebanho|ovelhas|sheep
    bando|aves|birds
    arquipélago|ilhas|islands
    constelação|estrelas|stars
    biblioteca|livros|books
    cordilheira|montanhas|mountains
    frota|navios|ships
    esquadrilha|aviões|aeroplanes
    multidão|pessoas aglomeradas|people crowded together
    orquestra|instrumentistas|instrumentalists
    exército|soldados|soldiers
    turma|alunos|pupils
    vara|porcos|pigs
    pinhal|pinheiros|pine trees
    olival|oliveiras|olive trees
    laranjal|laranjeiras|orange trees
    ramalhete|flores|flowers
    molho|chaves|keys
    réstia|cebolas ou alhos|onions or garlic
    resma|folhas de papel|sheets of paper
    vocabulário|palavras|words
    álbum|fotografias|photographs
    cáfila|camelos|camels
    atlas|mapas|maps
    elenco|atores|actors
    coro|cantores|singers
    ninhada|crias nascidas juntas|young born together
    girândola|foguetes|fireworks
    fauna|animais de uma região|animals of a region
    flora|plantas de uma região|plants of a region
    manada|bois ou elefantes|cattle or elephants
    tripulação|marinheiros de um navio|sailors of a ship
  `);

  // Synonym groups (words in a group mean the same)
  var SYNONYMS = rows(`
    feliz|contente|alegre
    começar|iniciar|principiar
    acabar|terminar|concluir
    bonito|belo|lindo
    rápido|veloz|ligeiro
    casa|lar|moradia
    carro|automóvel|viatura
    olhar|observar|fitar
    andar|caminhar
    construir|edificar|erguer
    destruir|demolir|arrasar
    medo|receio|pavor
    coragem|bravura|valentia
    esperto|inteligente|perspicaz
    tolo|parvo|tonto
    cansado|exausto|fatigado
    calmo|sereno|tranquilo
    zangado|irritado|furioso
    grande|enorme|gigante
    rico|abastado
    difícil|complicado|árduo
    limpo|asseado
    sujo|imundo
    escuro|sombrio
    cheio|repleto
    forte|robusto
    fraco|débil
    pedir|solicitar|rogar
    oferecer|presentear
    esconder|ocultar
    mostrar|exibir
    lembrar|recordar
    acreditar|crer
    desejar|ansiar
    morrer|falecer
    perigo|risco
    erro|engano|falha
    ajuda|auxílio|apoio
    caminho|trilho|via
    rosto|cara|face
    barriga|ventre
    aluno|estudante
    professor|docente
    trabalho|emprego|ofício
    presente|oferta|prenda
    fim|término|final
    início|começo|princípio
    nunca|jamais
    talvez|porventura
  `);

  // Antonym pairs (each word appears once)
  var ANTONYMS = rows(`
    alto|baixo
    rápido|lento
    alegre|triste
    grande|pequeno
    quente|frio
    claro|escuro
    cheio|vazio
    novo|velho
    forte|fraco
    rico|pobre
    fácil|difícil
    aberto|fechado
    limpo|sujo
    longe|perto
    cedo|tarde
    gordo|magro
    subir|descer
    entrar|sair
    ganhar|perder
    comprar|vender
    acender|apagar
    dia|noite
    verdade|mentira
    início|fim
    doce|amargo
    duro|mole
    molhado|seco
    largo|estreito
    pesado|leve
    corajoso|medroso
    bom|mau
    bem|mal
    muito|pouco
    tudo|nada
    sempre|nunca
    antes|depois
    dentro|fora
    frente|trás
    esquerda|direita
    norte|sul
    amor|ódio
    paz|guerra
    vida|morte
    curto|comprido
    grosso|fino
    liso|rugoso
    barato|caro
    primeiro|último
    presente|ausente
    possível|impossível
    legal|ilegal
    agradável|desagradável
    útil|inútil
    visível|invisível
    igual|diferente
    verdadeiro|falso
    certo|errado
    mais|menos
    maior|menor
    melhor|pior
    ontem|amanhã
    chegar|partir
    lembrar|esquecer
    aceitar|recusar
    amar|odiar
    abrir|fechar
    ligar|desligar
    nascer|morrer
    rir|chorar
    perguntar|responder
    empurrar|puxar
    encher|esvaziar
    atacar|defender
    aumentar|diminuir
    aparecer|desaparecer
    ensinar|aprender
    dar|receber
    vestir|despir
    construir|destruir
    mostrar|esconder
    juntar|separar
    cru|cozido
    acordado|adormecido
    vencedor|vencido
    entrada|saída
    pergunta|resposta
  `);

  // Word classes: word | class (noun, verb, adj, adv)
  var WORD_CLASSES = rows(`
    mesa|noun
    cadeira|noun
    livro|noun
    cidade|noun
    amizade|noun
    felicidade|noun
    árvore|noun
    computador|noun
    janela|noun
    escola|noun
    montanha|noun
    liberdade|noun
    coragem|noun
    professor|noun
    girafa|noun
    oceano|noun
    bicicleta|noun
    chocolate|noun
    música|noun
    viagem|noun
    correr|verb
    saltar|verb
    escrever|verb
    pensar|verb
    dormir|verb
    construir|verb
    nadar|verb
    aprender|verb
    descobrir|verb
    sorrir|verb
    partilhar|verb
    imaginar|verb
    cozinhar|verb
    viajar|verb
    ouvir|verb
    desenhar|verb
    proteger|verb
    explicar|verb
    responder|verb
    crescer|verb
    bonito|adj
    veloz|adj
    feliz|adj
    enorme|adj
    corajoso|adj
    inteligente|adj
    simpático|adj
    delicioso|adj
    frágil|adj
    barulhento|adj
    silencioso|adj
    cansado|adj
    generoso|adj
    redondo|adj
    perigoso|adj
    macio|adj
    invisível|adj
    rapidamente|adv
    devagar|adv
    ontem|adv
    hoje|adv
    amanhã|adv
    sempre|adv
    nunca|adv
    aqui|adv
    ali|adv
    longe|adv
    perto|adv
    felizmente|adv
    calmamente|adv
    talvez|adv
    depressa|adv
    sim|adv
    não|adv
  `);
  var WORD_CLASS_NAMES = {
    noun: { pt: 'nome (substantivo)', en: 'noun', aen: 'a noun' },
    verb: { pt: 'verbo', en: 'verb', aen: 'a verb' },
    adj: { pt: 'adjetivo', en: 'adjective', aen: 'an adjective' },
    adv: { pt: 'advérbio', en: 'adverb', aen: 'an adverb' }
  };

  // Spelling: correct | wrong | wrong | wrong | level
  var SPELLING = rows(`
    cabeleireiro|cabelereiro|cabeleleiro|cabeleiriro|3
    sobrancelha|sombrancelha|sobrançelha|sobranselha|2
    privilégio|previlégio|priviléjio|privilegiu|3
    esquisito|esquesito|esquizito|isquisito|3
    cebola|sebola|cebolla|cébola|1
    açúcar|assúcar|açucar|açúcare|2
    mexer|mecher|mexê|mechêr|2
    enxada|enchada|inxada|enxáda|2
    hesitar|exitar|hezitar|esitar|3
    quase|quasi|cuase|quaze|1
    através|atravez|atráves|atravéz|2
    paralisar|paralizar|parelisar|paralisár|3
    analisar|analizar|analissar|ánalisar|3
    pesquisa|pesquiza|pesquissa|pesquisá|2
    surpresa|surpreza|surpressa|surprêsa|2
    beleza|belesa|beleça|belleza|1
    certeza|certesa|serteza|certeça|1
    cozinha|cosinha|cozinia|cuzinha|1
    vizinho|visinho|vizinhu|vezinho|1
    rapidez|rapidês|rapides|rapidéz|2
    ascensão|assensão|acensão|ascenção|4
    discussão|discução|discusão|discursão|3
    pretensão|pretenção|pertensão|pretenssão|4
    obsessão|obcessão|obseção|obssessão|4
    excesso|exesso|escesso|excessso|3
    nascer|naser|nasser|nacer|2
    crescer|creser|cresser|crecer|2
    piscina|pissina|picina|psicina|1
    disciplina|diciplina|disiplina|dissiplina|2
    consciência|conciência|consiência|conssiência|4
    adolescente|adolecente|adolessente|adolescênte|3
    mortadela|mortandela|mortadella|mortedela|2
    mendigo|mendingo|mendijo|mendigu|2
    asterisco|asterístico|asteristico|asterísco|3
    bicarbonato|bicabornato|bicarbunato|bicarbonáto|3
    problema|poblema|probrema|prublema|1
    próprio|própio|próprivo|proprio|2
    frustrado|frustado|fustrado|frustradu|2
    beneficente|beneficiente|beneficênte|benificente|4
    gorjeta|gorgeta|gurjeta|gorjêta|3
    majestade|magestade|majestáde|magistade|3
    berbequim|berbiquim|brebequim|berbequin|4
    trouxe|trousse|trusse|troxe|2
    chávena|xávena|chavéna|chavêna|2
  `);

  // -------------------------------------------------------------- english
  // Vocabulary: category | pt | en
  // English regular verbs: base form (* = doubles its last letter: stop → stopped) | Portuguese
  var EN_REGULAR_VERBS = rows(`
    accept|aceitar
    add|adicionar
    admire|admirar
    agree|concordar
    allow|permitir
    answer|responder
    appear|aparecer
    argue|discutir
    arrive|chegar
    attack|atacar
    attend|frequentar
    bake|cozer no forno
    believe|acreditar
    boil|ferver
    borrow|pedir emprestado
    breathe|respirar
    brush|escovar
    carry|carregar
    celebrate|celebrar
    change|mudar
    chase|perseguir
    chat*|conversar (informalmente)
    check|verificar
    clap*|bater palmas
    clean|limpar
    climb|escalar
    close|fechar
    collect|colecionar
    compare|comparar
    complain|queixar-se
    continue|continuar
    cook|cozinhar
    copy|copiar
    count|contar
    cover|cobrir
    crash|chocar
    cross|atravessar
    cry|chorar
    dance|dançar
    decide|decidir
    deliver|entregar
    deserve|merecer
    destroy|destruir
    discover|descobrir
    dislike|não gostar
    doubt|duvidar
    drop*|deixar cair
    drown|afogar-se
    dry|secar
    earn|ganhar (dinheiro)
    explore|explorar
    enjoy|desfrutar
    enter|entrar
    escape|fugir
    explain|explicar
    fail|falhar
    fetch|ir buscar
    fill|encher
    finish|acabar
    film|filmar
    float|flutuar
    fold|dobrar
    follow|seguir
    frighten|assustar
    fry|fritar
    greet|cumprimentar
    guess|adivinhar
    happen|acontecer
    hate|odiar
    help|ajudar
    hope|ter esperança
    hug*|abraçar
    hunt|caçar
    hurry|apressar-se
    identify|identificar
    ignore|ignorar
    imagine|imaginar
    improve|melhorar
    include|incluir
    inform|informar
    interrupt|interromper
    introduce|apresentar
    invent|inventar
    invite|convidar
    jog*|fazer jogging
    join|juntar-se
    juggle|fazer malabarismos
    jump|saltar
    kick|dar um pontapé
    kill|matar
    kiss|beijar
    knock|bater à porta
    laugh|rir
    lift|levantar
    like|gostar
    listen|escutar
    live|viver
    lock|trancar
    look|olhar
    love|amar
    marry|casar
    measure|medir
    miss|sentir a falta
    mix|misturar
    move|mover
    need|precisar
    nod*|acenar com a cabeça
    notice|notar
    obey|obedecer
    offer|oferecer
    open|abrir
    order|encomendar
    own|possuir
    pack|fazer as malas
    paint|pintar
    park|estacionar
    pass|passar
    phone|telefonar
    pick|colher (fruta, flores)
    plan*|planear
    plant|plantar
    play|jogar
    point|apontar
    pour|verter
    practise|praticar
    pray|rezar
    prefer*|preferir
    prepare|preparar
    pretend|fingir
    print|imprimir
    produce|produzir
    promise|prometer
    pronounce|pronunciar
    protect|proteger
    pull|puxar
    punish|castigar
    push|empurrar
    rain|chover
    reach|alcançar
    receive|receber
    record|gravar
    recycle|reciclar
    reduce|reduzir
    refuse|recusar
    relax|relaxar
    remember|lembrar-se
    remove|remover
    rent|alugar
    repair|consertar
    repeat|repetir
    replace|substituir
    rescue|resgatar
    rest|descansar
    retire|reformar-se
    return|regressar
    rob*|assaltar
    sail|velejar
    save|poupar (dinheiro)
    scratch|coçar
    search|procurar
    serve|servir
    share|partilhar
    shave|fazer a barba
    shop*|fazer compras
    shout|gritar
    sign|assinar
    ski|esquiar
    smell|cheirar
    smile|sorrir
    sneeze|espirrar
    snow|nevar
    solve|resolver
    squeeze|apertar
    start|começar
    stay|ficar
    stir*|mexer
    stop*|parar
    study|estudar
    succeed|ter sucesso
    suffer|sofrer
    suggest|sugerir
    surprise|surpreender
    talk|falar
    taste|provar (comida)
    thank|agradecer
    tidy|arrumar
    tie|atar
    touch|tocar
    train|treinar
    travel*|viajar
    trust|confiar
    try|tentar
    turn|virar
    type|teclar
    unlock|destrancar
    use|usar
    visit|visitar
    vote|votar
    wait|esperar (por alguém)
    walk|caminhar
    want|querer
    warn|avisar
    wash|lavar
    watch|ver
    wave|acenar com a mão
    wish|desejar
    wonder|perguntar-se
    work|trabalhar
    worry|preocupar-se
    wrap*|embrulhar
    yawn|bocejar
  `);

  var VOCAB = rows(`
    animal|cão|dog
    animal|gato|cat
    animal|cavalo|horse
    animal|pássaro|bird
    animal|peixe|fish
    animal|coelho|rabbit
    animal|urso|bear
    animal|ovelha|sheep
    animal|vaca|cow
    animal|porco|pig
    animal|galinha|chicken
    animal|rato|mouse
    animal|leão|lion
    animal|tigre|tiger
    animal|elefante|elephant
    animal|macaco|monkey
    animal|cobra|snake
    animal|sapo|frog
    animal|abelha|bee
    animal|borboleta|butterfly
    animal|aranha|spider
    animal|lobo|wolf
    animal|raposa|fox
    animal|pato|duck
    animal|cabra|goat
    animal|tartaruga|turtle
    animal|baleia|whale
    animal|coruja|owl
    animal|girafa|giraffe
    animal|formiga|ant
    food|maçã|apple
    food|pão|bread
    food|leite|milk
    food|queijo|cheese
    food|morango|strawberry
    food|cenoura|carrot
    food|banana|banana
    food|laranja|orange
    food|uva|grape
    food|pera|pear
    food|limão|lemon
    food|ovo|egg
    food|manteiga|butter
    food|arroz|rice
    food|sopa|soup
    food|bolo|cake
    food|batata|potato
    food|tomate|tomato
    food|cebola|onion
    food|carne|meat
    food|frango|chicken (meat)
    food|açúcar|sugar
    food|sal|salt
    food|mel|honey
    food|gelado|ice cream
    food|sumo|juice
    food|bolacha|biscuit
    food|cereja|cherry
    food|melancia|watermelon
    food|ananás|pineapple
    body|mão|hand
    body|cabeça|head
    body|olho|eye
    body|orelha|ear
    body|perna|leg
    body|braço|arm
    body|pé|foot
    body|nariz|nose
    body|boca|mouth
    body|dente|tooth
    body|cabelo|hair
    body|dedo|finger
    body|joelho|knee
    body|ombro|shoulder
    body|pescoço|neck
    body|costas|back
    body|barriga|belly
    body|coração|heart
    body|língua|tongue
    body|lábio|lip
    house|casa|house
    house|mesa|table
    house|cadeira|chair
    house|janela|window
    house|porta|door
    house|cozinha|kitchen
    house|quarto|bedroom
    house|cama|bed
    house|casa de banho|bathroom
    house|sala|living room
    house|telhado|roof
    house|parede|wall
    house|chão|floor
    house|escadas|stairs
    house|jardim|garden
    house|frigorífico|fridge
    house|candeeiro|lamp
    house|espelho|mirror
    house|sofá|sofa
    house|chave|key
    school|escola|school
    school|livro|book
    school|lápis|pencil
    school|caneta|pen
    school|borracha|rubber (eraser)
    school|régua|ruler
    school|mochila|schoolbag
    school|caderno|notebook
    school|quadro|board
    school|professor|teacher
    school|aluno|pupil
    school|tesoura|scissors
    school|cola|glue
    school|recreio|break time
    school|trabalho de casa|homework
    colour|vermelho|red
    colour|azul|blue
    colour|verde|green
    colour|amarelo|yellow
    colour|preto|black
    colour|branco|white
    colour|cor de laranja|orange (colour)
    colour|roxo|purple
    colour|cor-de-rosa|pink
    colour|castanho|brown
    colour|cinzento|grey
    colour|dourado|golden
    family|irmão|brother
    family|irmã|sister
    family|pai|father
    family|mãe|mother
    family|avó|grandmother
    family|avô|grandfather
    family|tio|uncle
    family|tia|aunt
    family|primo|cousin
    family|filho|son
    family|filha|daughter
    family|neto|grandson
    family|marido|husband
    family|mulher (esposa)|wife
    family|bebé|baby
    clothes|sapato|shoe
    clothes|camisola|jumper
    clothes|calças|trousers
    clothes|saia|skirt
    clothes|vestido|dress
    clothes|chapéu|hat
    clothes|casaco|coat
    clothes|meias|socks
    clothes|luvas|gloves
    clothes|cachecol|scarf
    clothes|camisa|shirt
    clothes|botas|boots
    clothes|cinto|belt
    clothes|pijama|pyjamas
    weather|chuva|rain
    weather|neve|snow
    weather|vento|wind
    weather|sol|sun
    weather|nuvem|cloud
    weather|trovoada|thunderstorm
    weather|relâmpago|lightning
    weather|nevoeiro|fog
    weather|arco-íris|rainbow
    weather|granizo|hail
    time|segunda-feira|Monday
    time|terça-feira|Tuesday
    time|quarta-feira|Wednesday
    time|quinta-feira|Thursday
    time|sexta-feira|Friday
    time|sábado|Saturday
    time|domingo|Sunday
    time|janeiro|January
    time|fevereiro|February
    time|março|March
    time|abril|April
    time|maio|May
    time|junho|June
    time|julho|July
    time|agosto|August
    time|setembro|September
    time|outubro|October
    time|novembro|November
    time|dezembro|December
    time|inverno|winter
    time|verão|summer
    time|outono|autumn
    time|primavera|spring
    time|manhã|morning
    time|tarde|afternoon
    time|noite|night
    time|ontem|yesterday
    time|amanhã|tomorrow
    time|semana|week
    time|mês|month
    time|ano|year
    place|ponte|bridge
    place|castelo|castle
    place|montanha|mountain
    place|rio|river
    place|praia|beach
    place|floresta|forest
    place|cidade|city
    place|aldeia|village
    place|hospital|hospital
    place|biblioteca|library
    place|museu|museum
    place|igreja|church
    place|parque|park
    place|loja|shop
    place|mercado|market
    place|estação|station
    place|aeroporto|airport
    place|ilha|island
    place|lago|lake
    place|rua|street
    transport|carro|car
    transport|comboio|train
    transport|navio|ship
    transport|avião|aeroplane
    transport|autocarro|bus
    transport|bicicleta|bicycle
    transport|barco|boat
    transport|mota|motorbike
    transport|camião|lorry
    transport|helicóptero|helicopter
    job|médico|doctor
    job|enfermeiro|nurse
    job|bombeiro|firefighter
    job|polícia|police officer
    job|cozinheiro|cook (person)
    job|agricultor|farmer
    job|carteiro|postman
    job|cantor|singer
    job|piloto|pilot
    job|dentista|dentist
    job|padeiro|baker
    job|pescador|fisherman
    job|veterinário|vet
    job|juiz|judge
    job|jornalista|journalist
    verb|correr|run
    verb|saltar|jump
    verb|nadar|swim
    verb|comer|eat
    verb|beber|drink
    verb|dormir|sleep
    verb|ler|read
    verb|escrever|write
    verb|cantar|sing
    verb|dançar|dance
    verb|brincar|play
    verb|ouvir|hear
    verb|ver|see
    verb|falar|speak
    verb|andar|walk
    verb|abrir|open
    verb|fechar|close
    verb|comprar|buy
    verb|vender|sell
    verb|ajudar|help
    verb|aprender|learn
    verb|ensinar|teach
    verb|cozinhar|cook
    verb|lavar|wash
    verb|chorar|cry
    verb|rir|laugh
    verb|pensar|think
    verb|esperar|wait
    verb|voar|fly
    verb|conduzir|drive
    adj|feliz|happy
    adj|triste|sad
    adj|grande|big
    adj|pequeno|small
    adj|rápido|fast
    adj|lento|slow
    adj|quente|hot
    adj|frio|cold
    adj|alto|tall
    adj|baixo|short
    adj|novo|new
    adj|velho|old
    adj|bonito|beautiful
    adj|feio|ugly
    adj|forte|strong
    adj|fraco|weak
    adj|cansado|tired
    adj|zangado|angry
    adj|limpo|clean
    adj|sujo|dirty
    adj|cheio|full
    adj|vazio|empty
    adj|barato|cheap
    adj|caro|expensive
    adj|fácil|easy
    adj|difícil|difficult
    adj|engraçado|funny
    adj|assustado|scared
    adj|com fome|hungry
    adj|simpático|friendly
    animal|camelo|camel
    animal|canguru|kangaroo
    animal|golfinho|dolphin
    animal|tubarão|shark
    animal|polvo|octopus
    animal|caracol|snail
    animal|minhoca|worm
    animal|morcego|bat
    animal|esquilo|squirrel
    animal|veado|deer
    animal|burro|donkey
    animal|pinguim|penguin
    animal|papagaio|parrot
    animal|águia|eagle
    animal|pombo|pigeon
    animal|gaivota|seagull
    animal|mosca|housefly
    animal|joaninha|ladybird
    animal|caranguejo|crab
    animal|lagosta|lobster
    animal|hipopótamo|hippo
    animal|rinoceronte|rhino
    animal|crocodilo|crocodile
    animal|cisne|swan
    animal|peru|turkey
    animal|galo|rooster
    animal|foca|seal
    animal|ganso|goose
    animal|gafanhoto|grasshopper
    animal|lagarta|caterpillar
    animal|ouriço|hedgehog
    animal|toupeira|mole
    animal|urso-polar|polar bear
    animal|cachorrinho|puppy
    animal|gatinho|kitten
    animal|cordeiro|lamb
    animal|potro|foal
    animal|pintainho|chick
    animal|vespa|wasp
    animal|lesma|slug
    animal|medusa|jellyfish
    animal|estrela-do-mar|starfish
    animal|cavalo-marinho|seahorse
    animal|pavão|peacock
    animal|avestruz|ostrich
    animal|javali|wild boar
    animal|pica-pau|woodpecker
    animal|andorinha|swallow
    animal|pardal|sparrow
    animal|corvo|crow
    animal|lontra|otter
    animal|castor|beaver
    food|massa|pasta
    food|salada|salad
    food|fiambre|ham
    food|salsicha|sausage
    food|iogurte|yoghurt
    food|água|water
    food|café|coffee
    food|chá|tea
    food|pimenta|pepper
    food|azeite|olive oil
    food|alface|lettuce
    food|pepino|cucumber
    food|cogumelo|mushroom
    food|milho|sweetcorn
    food|ervilhas|peas
    food|feijão|beans
    food|alho|garlic
    food|pêssego|peach
    food|ameixa|plum
    food|framboesa|raspberry
    food|coco|coconut
    food|manga|mango
    food|figo|fig
    food|abóbora|pumpkin
    food|beringela|aubergine
    food|sanduíche|sandwich
    food|batatas fritas|chips
    food|compota|jam
    food|farinha|flour
    food|natas|cream
    food|sobremesa|dessert
    food|pequeno-almoço|breakfast
    food|almoço|lunch
    food|jantar|dinner
    food|lanche|afternoon snack
    food|rebuçado|boiled sweet
    food|pipocas|popcorn
    food|torrada|toast
    food|vinagre|vinegar
    food|mostarda|mustard
    food|noz|walnut
    food|amendoim|peanut
    food|amêndoa|almond
    body|cotovelo|elbow
    body|pulso|wrist
    body|tornozelo|ankle
    body|unha|nail
    body|testa|forehead
    body|bochecha|cheek
    body|queixo|chin
    body|sobrancelha|eyebrow
    body|pestana|eyelash
    body|peito|chest
    body|estômago|stomach
    body|pulmão|lung
    body|osso|bone
    body|sangue|blood
    body|pele|skin
    body|cérebro|brain
    body|dedo do pé|toe
    body|polegar|thumb
    body|garganta|throat
    body|cara|face
    body|calcanhar|heel
    body|anca|hip
    body|coxa|thigh
    house|armário|cupboard
    house|gaveta|drawer
    house|forno|oven
    house|fogão|cooker
    house|lava-loiça|sink
    house|banheira|bath
    house|chuveiro|shower
    house|sanita|toilet
    house|tapete|rug
    house|cortina|curtain
    house|prateleira|shelf
    house|relógio|clock
    house|televisão|television
    house|computador|computer
    house|telefone|telephone
    house|varanda|balcony
    house|chaminé|chimney
    house|elevador|lift
    house|cave|cellar
    house|sótão|attic
    house|colher|spoon
    house|garfo|fork
    house|faca|knife
    house|prato|plate
    house|copo|glass
    house|chávena|cup
    house|panela|saucepan
    house|toalha|towel
    house|sabonete|soap
    house|escova de dentes|toothbrush
    house|pente|comb
    house|vassoura|broom
    house|balde|bucket
    house|cobertor|blanket
    house|lençol|bed sheet
    house|lâmpada|light bulb
    house|máquina de lavar|washing machine
    school|sala de aula|classroom
    school|secretária|desk
    school|giz|chalk
    school|dicionário|dictionary
    school|mapa|map
    school|calculadora|calculator
    school|estojo|pencil case
    school|afia|pencil sharpener
    school|folha de papel|piece of paper
    school|exame|exam
    school|aula|lesson
    school|horário|timetable
    school|ginásio|gym
    school|cantina|canteen
    school|diretor|head teacher
    school|colega|classmate
    school|pergunta|question
    school|resposta|answer
    school|nota|mark
    school|matemática|maths
    school|história|history
    school|geografia|geography
    school|ciências|science
    school|música|music
    school|desenho|drawing
    school|educação física|PE
    family|sobrinho|nephew
    family|sobrinha|niece
    family|neta|granddaughter
    family|pais|parents
    family|padrinho|godfather
    family|madrinha|godmother
    family|gémeos|twins
    family|família|family
    family|amigo|friend
    family|vizinho|neighbour
    clothes|gravata|tie
    clothes|blusa|blouse
    clothes|calções|shorts
    clothes|fato|suit
    clothes|fato de banho|swimsuit
    clothes|sandálias|sandals
    clothes|sapatilhas|trainers
    clothes|gorro|woolly hat
    clothes|boné|cap
    clothes|óculos|glasses
    clothes|relógio de pulso|watch
    clothes|anel|ring
    clothes|colar|necklace
    clothes|brincos|earrings
    clothes|guarda-chuva|umbrella
    clothes|impermeável|raincoat
    clothes|bolso|pocket
    clothes|botão|button
    clothes|chinelos|slippers
    weather|calor|heat
    weather|tempestade|storm
    weather|gelo|ice
    weather|céu|sky
    weather|temperatura|temperature
    weather|furacão|hurricane
    weather|geada|frost
    weather|seca|drought
    weather|cheia|flood
    weather|onda de calor|heatwave
    nature|mar|sea
    nature|oceano|ocean
    nature|deserto|desert
    nature|vulcão|volcano
    nature|cascata|waterfall
    nature|gruta|cave
    nature|campo|field
    nature|colina|hill
    nature|vale|valley
    nature|pedra|stone
    nature|areia|sand
    nature|flor|flower
    nature|árvore|tree
    nature|folha|leaf
    nature|erva|grass
    nature|ramo|branch
    nature|raiz|root
    nature|semente|seed
    nature|estrela|star
    nature|lua|moon
    nature|planeta|planet
    place|padaria|bakery
    place|farmácia|chemist's
    place|supermercado|supermarket
    place|teatro|theatre
    place|banco|bank
    place|correios|post office
    place|esquadra|police station
    place|jardim zoológico|zoo
    place|piscina|swimming pool
    place|estádio|stadium
    place|porto|harbour
    place|praça|square
    place|rotunda|roundabout
    place|semáforo|traffic lights
    place|passadeira|zebra crossing
    place|quinta|farm
    place|país|country
    place|mundo|world
    place|centro comercial|shopping centre
    place|livraria|bookshop
    place|câmara municipal|town hall
    place|cemitério|cemetery
    place|universidade|university
    transport|metro|underground
    transport|trotinete|scooter
    transport|ambulância|ambulance
    transport|foguetão|rocket
    transport|submarino|submarine
    transport|carrinha|van
    transport|trator|tractor
    transport|elétrico|tram
    transport|barco a remos|rowing boat
    transport|balão de ar quente|hot-air balloon
    job|advogado|lawyer
    job|engenheiro|engineer
    job|arquiteto|architect
    job|cabeleireiro|hairdresser
    job|empregado de mesa|waiter
    job|canalizador|plumber
    job|eletricista|electrician
    job|carpinteiro|carpenter
    job|mecânico|mechanic
    job|pintor|painter
    job|escritor|writer
    job|ator|actor
    job|futebolista|footballer
    job|cientista|scientist
    job|astronauta|astronaut
    job|motorista|driver
    job|soldado|soldier
    job|vendedor|shop assistant
    job|talhante|butcher
    job|jardineiro|gardener
    job|fotógrafo|photographer
    job|músico|musician
    job|bailarino|dancer
    sport|futebol|football
    sport|ténis|tennis
    sport|natação|swimming
    sport|ciclismo|cycling
    sport|basquetebol|basketball
    sport|voleibol|volleyball
    sport|andebol|handball
    sport|ginástica|gymnastics
    sport|xadrez|chess
    sport|golfe|golf
    sport|atletismo|athletics
    sport|equitação|horse riding
    sport|esqui|skiing
    sport|patinagem|skating
    sport|vela|sailing
    sport|remo|rowing
    sport|bola|ball
    sport|baliza|goal
    sport|árbitro|referee
    sport|equipa|team
    sport|jogo|match
    sport|jogador|player
    sport|medalha|medal
    sport|campeão|champion
    adj|inteligente|clever
    adj|corajoso|brave
    adj|preguiçoso|lazy
    adj|rico|rich
    adj|pobre|poor
    adj|doente|ill
    adj|molhado|wet
    adj|seco|dry
    adj|pesado|heavy
    adj|leve|light
    adj|escuro|dark
    adj|comprido|long
    adj|largo|wide
    adj|estreito|narrow
    adj|macio|soft
    adj|duro|hard
    adj|doce|sweet
    adj|salgado|salty
    adj|amargo|bitter
    adj|barulhento|noisy
    adj|silencioso|quiet
    adj|educado|polite
    adj|mal-educado|rude
    adj|famoso|famous
    adj|perigoso|dangerous
    adj|ocupado|busy
    adj|interessante|interesting
    adj|estranho|strange
    adj|tímido|shy
    adj|orgulhoso|proud
    adj|nervoso|nervous
    adj|ciumento|jealous
    adj|surpreendido|surprised
    adj|pronto|ready
    adj|vivo|alive
    adj|morto|dead
    adj|jovem|young
    adj|moderno|modern
    verb|acordar|wake up
    verb|levantar-se|get up
    verb|vestir-se|get dressed
    verb|chegar|arrive
    verb|ir embora|leave
    verb|entrar|go in
    verb|sair|go out
    verb|subir|go up
    verb|descer|go down
    verb|cair|fall
    verb|dar|give
    verb|receber|receive
    verb|mostrar|show
    verb|procurar|look for
    verb|encontrar|find
    verb|perder|lose
    verb|ganhar|win
    verb|começar|start
    verb|acabar|finish
    verb|chamar|call
    verb|perguntar|ask
    verb|responder|answer (a question)
    verb|saber|know
    verb|compreender|understand
    verb|esquecer|forget
    verb|gostar|like
    verb|querer|want
    verb|poder|can
    verb|usar|use
    verb|trabalhar|work
    verb|estudar|study
    verb|viajar|travel
    verb|visitar|visit
    verb|pagar|pay
    verb|custar|cost
    verb|construir|build
    verb|desenhar|draw
    verb|pintar|paint
    verb|cortar|cut
    verb|empurrar|push
    verb|puxar|pull
    verb|atirar|throw
    verb|apanhar|catch
    verb|trazer|bring
    verb|enviar|send
    verb|mudar|change
    verb|ligar|turn on
    verb|desligar|turn off
    verb|sorrir|smile
    verb|gritar|shout
    verb|morrer|die
    verb|nascer|be born
    verb|crescer|grow
    verb|viver|live
    verb|sentar-se|sit down
    verb|beijar|kiss
    verb|arrumar|tidy up
    time|hoje|today
    time|agora|now
    time|hora|hour
    time|minuto|minute
    time|segundo|second
    time|dia|day
    time|fim de semana|weekend
    time|meia-noite|midnight
    time|meio-dia|midday
    time|cedo|early
    time|sempre|always
    time|nunca|never
    time|às vezes|sometimes
    time|depois|afterwards
    time|antes|before
  `);
  // Words that sit in a category but don't answer "which of these is <category>?":
  // a friend is not a family member, an umbrella is not worn.
  var VOCAB_NOT_IN_CATEGORY = ['família', 'amigo', 'vizinho', 'guarda-chuva', 'bolso', 'botão', 'céu', 'temperatura'];
  // Words close enough in meaning that one can't be a wrong answer for the other
  // ("novo" also means young; "sair" also means leave). Used by the English and
  // French vocabulary questions.
  var VOCAB_CLASH = [
    ['novo', 'jovem'], ['duro', 'difícil'], ['sair', 'ir embora'], ['barriga', 'estômago'],
    ['navio', 'barco'], ['tempestade', 'trovoada'], ['mar', 'oceano'],
    // French: doux is also sweet, tirer also shoots, la salade is also lettuce,
    // drôle is also odd, partir is also to go out, a lampe is what a lâmpada sounds like.
    ['macio', 'doce'], ['puxar', 'atirar'], ['salada', 'alface'], ['engraçado', 'estranho'],
    ['ir embora', 'sair'], ['candeeiro', 'lâmpada']
  ];
  function vocabClash(a, b) {
    return VOCAB_CLASH.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; });
  }
  var VOCAB_CATEGORIES = {
    animal: { pt: 'um animal', en: 'an animal' },
    food: { pt: 'comida ou bebida', en: 'food or drink' },
    body: { pt: 'uma parte do corpo', en: 'a part of the body' },
    house: { pt: 'algo da casa', en: 'something in a house' },
    school: { pt: 'algo da escola', en: 'something at school' },
    colour: { pt: 'uma cor', en: 'a colour' },
    family: { pt: 'um membro da família', en: 'a family member' },
    clothes: { pt: 'uma peça de roupa ou um acessório que se traz vestido', en: 'something you wear' },
    weather: { pt: 'um fenómeno meteorológico', en: 'a kind of weather' },
    place: { pt: 'um lugar', en: 'a place' },
    transport: { pt: 'um meio de transporte', en: 'a means of transport' },
    job: { pt: 'uma profissão', en: 'a job' }
  };

  // Irregular verbs: base | past | past participle | pt meaning ('' when shared)
  var IRREGULAR = rows(`
    begin|began|begun|começar
    break|broke|broken|partir (quebrar)
    bring|brought|brought|trazer
    build|built|built|construir
    buy|bought|bought|comprar
    catch|caught|caught|apanhar
    choose|chose|chosen|escolher
    come|came|come|vir
    cost|cost|cost|custar
    cut|cut|cut|cortar
    do|did|done|
    draw|drew|drawn|desenhar
    drink|drank|drunk|beber
    drive|drove|driven|conduzir
    eat|ate|eaten|comer
    fall|fell|fallen|cair
    feel|felt|felt|sentir
    fight|fought|fought|lutar
    find|found|found|encontrar
    fly|flew|flown|voar
    forget|forgot|forgotten|esquecer
    give|gave|given|dar
    go|went|gone|ir
    grow|grew|grown|crescer
    have|had|had|ter
    hear|heard|heard|ouvir
    hide|hid|hidden|esconder
    hit|hit|hit|bater
    hold|held|held|segurar
    hurt|hurt|hurt|magoar
    keep|kept|kept|guardar
    know|knew|known|saber
    leave|left|left|sair
    lend|lent|lent|emprestar
    let|let|let|permitir
    lose|lost|lost|perder
    make|made|made|
    meet|met|met|conhecer (pela primeira vez)
    pay|paid|paid|pagar
    put|put|put|pôr
    read|read|read|ler
    ride|rode|ridden|andar (de bicicleta ou a cavalo)
    ring|rang|rung|tocar (a campainha)
    run|ran|run|correr
    say|said|said|dizer
    see|saw|seen|ver
    sell|sold|sold|vender
    send|sent|sent|enviar
    shine|shone|shone|brilhar
    shoot|shot|shot|disparar
    forbid|forbade|forbidden|proibir
    shut|shut|shut|fechar
    sing|sang|sung|cantar
    sink|sank|sunk|afundar
    sit|sat|sat|sentar-se
    sleep|slept|slept|dormir
    speak|spoke|spoken|falar
    spend|spent|spent|gastar
    stand|stood|stood|estar de pé
    steal|stole|stolen|roubar
    swim|swam|swum|nadar
    take|took|taken|levar
    teach|taught|taught|ensinar
    tear|tore|torn|rasgar
    tell|told|told|contar (uma história)
    think|thought|thought|pensar
    throw|threw|thrown|atirar
    understand|understood|understood|compreender
    wake|woke|woken|acordar
    wear|wore|worn|vestir
    win|won|won|ganhar
    write|wrote|written|escrever
    blow|blew|blown|soprar
    bite|bit|bitten|morder
    bend|bent|bent|dobrar
    feed|fed|fed|alimentar
    forgive|forgave|forgiven|perdoar
    freeze|froze|frozen|congelar
    lead|led|led|liderar
    bleed|bled|bled|sangrar
    mean|meant|meant|significar
    rise|rose|risen|erguer-se
    seek|sought|sought|procurar
    shake|shook|shaken|abanar
    spin|spun|spun|girar
    sting|stung|stung|picar
    sweep|swept|swept|varrer
    swing|swung|swung|baloiçar
    dig|dug|dug|cavar
  `);

  // English opposites
  var EN_OPPOSITES = rows(`
    hot|cold
    big|small
    happy|sad
    fast|slow
    tall|short
    old|young
    open|closed
    full|empty
    clean|dirty
    rich|poor
    strong|weak
    light|dark
    early|late
    easy|difficult
    hard|soft
    wet|dry
    thick|thin
    cheap|expensive
    loud|quiet
    near|far
    first|last
    true|false
    right|wrong
    up|down
    in|out
    push|pull
    buy|sell
    win|lose
    give|take
    always|never
    before|after
    day|night
    question|answer
    love|hate
    remember|forget
    arrive|leave
    alive|dead
    safe|dangerous
    awake|asleep
    friend|enemy
    inside|outside
    north|south
    east|west
    above|below
    sweet|sour
    wide|narrow
    deep|shallow
    smooth|rough
    brave|cowardly
    polite|rude
    tidy|messy
    noisy|silent
    sharp|blunt
    begin|end
    laugh|cry
    accept|refuse
    increase|decrease
    borrow|lend
  `);

  // Related words: a wrong answer is never taken from the same cluster as the
  // question, so no option is "also right".
  var ANTONYM_CLUSTERS = [
    'grande pequeno maior menor alto baixo curto comprido largo estreito grosso fino gordo magro pesado leve cheio vazio encher esvaziar',
    'bom mau bem mal melhor pior certo errado verdadeiro falso verdade mentira',
    'muito pouco mais menos tudo nada aumentar diminuir',
    'cedo tarde antes depois sempre nunca ontem amanhã dia noite início fim primeiro último presente ausente frente trás',
    'alegre triste corajoso medroso amar odiar amor ódio rir chorar',
    'vida morte nascer morrer vencedor vencido ganhar perder',
    'subir descer entrar sair chegar partir entrada saída dentro fora',
    'aberto fechado abrir fechar ligar desligar acender apagar',
    'dar receber comprar vender aceitar recusar',
    'claro escuro visível invisível aparecer desaparecer mostrar esconder',
    'rápido lento',
    'perguntar responder pergunta resposta'
  ].map(function (c) { return c.split(' '); });
  var EN_OPPOSITE_CLUSTERS = [
    'big small tall short thick thin wide narrow deep shallow full empty',
    'early late before after always never first last day night begin end',
    'easy difficult hard soft smooth rough',
    'loud quiet noisy silent',
    'true false right wrong',
    'up down above below in out inside outside north south east west',
    'happy sad laugh cry love hate friend enemy',
    'buy sell give take win lose borrow lend accept refuse',
    'open closed',
    'arrive leave',
    'alive dead safe dangerous',
    'clean dirty tidy messy'
  ].map(function (c) { return c.split(' '); });

  // English irregular and tricky plurals: singular | plural
  var EN_PLURALS = rows(`
    child|children
    man|men
    woman|women
    foot|feet
    tooth|teeth
    mouse|mice
    goose|geese
    sheep|sheep
    deer|deer
    ox|oxen
    knife|knives
    wife|wives
    leaf|leaves
    wolf|wolves
    half|halves
    life|lives
    loaf|loaves
    potato|potatoes
    tomato|tomatoes
    hero|heroes
    box|boxes
    bus|buses
    city|cities
    baby|babies
    lady|ladies
    party|parties
    church|churches
    watch|watches
    dish|dishes
    glass|glasses
    key|keys
    toy|toys
    day|days
    roof|roofs
    photo|photos
    piano|pianos
    zoo|zoos
    crisis|crises
    fox|foxes
    shelf|shelves
    thief|thieves
  `);

  // Adjective | comparative | superlative
  var EN_COMPARE = rows(`
    big|bigger|biggest
    good|better|best
    bad|worse|worst
    happy|happier|happiest
    easy|easier|easiest
    hot|hotter|hottest
    thin|thinner|thinnest
    sad|sadder|saddest
    wet|wetter|wettest
    large|larger|largest
    nice|nicer|nicest
    safe|safer|safest
    tall|taller|tallest
    small|smaller|smallest
    short|shorter|shortest
    long|longer|longest
    old|older|oldest
    young|younger|youngest
    fast|faster|fastest
    slow|slower|slowest
    cold|colder|coldest
    warm|warmer|warmest
    strong|stronger|strongest
    rich|richer|richest
    clean|cleaner|cleanest
    high|higher|highest
    kind|kinder|kindest
    busy|busier|busiest
    funny|funnier|funniest
    heavy|heavier|heaviest
    early|earlier|earliest
    pretty|prettier|prettiest
    dirty|dirtier|dirtiest
    wide|wider|widest
    brave|braver|bravest
    cheap|cheaper|cheapest
    beautiful|more beautiful|most beautiful
    expensive|more expensive|most expensive
    interesting|more interesting|most interesting
    important|more important|most important
    difficult|more difficult|most difficult
    comfortable|more comfortable|most comfortable
    careful|more careful|most careful
    famous|more famous|most famous
    dangerous|more dangerous|most dangerous
    delicious|more delicious|most delicious
  `);

  // ============================================= genius: physics, chemistry
  // Compounds: name pt | name en | formula (with subscripts) | composition (El:count,…)
  var COMPOUNDS = rows(`
    água|water|H₂O|H:2,O:1
    dióxido de carbono|carbon dioxide|CO₂|C:1,O:2
    monóxido de carbono|carbon monoxide|CO|C:1,O:1
    cloreto de sódio (sal de cozinha)|sodium chloride (table salt)|NaCl|Na:1,Cl:1
    metano|methane|CH₄|C:1,H:4
    amoníaco|ammonia|NH₃|N:1,H:3
    ozono|ozone|O₃|O:3
    ácido sulfúrico|sulfuric acid|H₂SO₄|H:2,S:1,O:4
    ácido clorídrico|hydrochloric acid|HCl|H:1,Cl:1
    hidróxido de sódio|sodium hydroxide|NaOH|Na:1,O:1,H:1
    glicose|glucose|C₆H₁₂O₆|C:6,H:12,O:6
    carbonato de cálcio|calcium carbonate|CaCO₃|Ca:1,C:1,O:3
    peróxido de hidrogénio (água oxigenada)|hydrogen peroxide|H₂O₂|H:2,O:2
    dióxido de enxofre|sulfur dioxide|SO₂|S:1,O:2
    ácido nítrico|nitric acid|HNO₃|H:1,N:1,O:3
    bicarbonato de sódio|sodium bicarbonate|NaHCO₃|Na:1,H:1,C:1,O:3
    óxido de ferro(III) (ferrugem)|iron(III) oxide (rust)|Fe₂O₃|Fe:2,O:3
    etanol|ethanol|C₂H₆O|C:2,H:6,O:1
    oxigénio (molécula)|oxygen (molecule)|O₂|O:2
    azoto (molécula)|nitrogen (molecule)|N₂|N:2
    óxido de cálcio (cal viva)|calcium oxide (quicklime)|CaO|Ca:1,O:1
    sulfato de cobre(II)|copper(II) sulfate|CuSO₄|Cu:1,S:1,O:4
  `);
  // Rounded molar masses used in school (g/mol)
  var ATOMIC_MASS = { H: 1, C: 12, N: 14, O: 16, Na: 23, S: 32, Cl: 35.5, Ca: 40, Fe: 56, Cu: 63.5 };

  // Isotopes: symbol | mass number (Z comes from ELEMENTS)
  var ISOTOPES = rows(`
    H|1
    H|2
    He|4
    C|12
    C|14
    N|14
    O|16
    O|18
    Na|23
    Mg|24
    Al|27
    Cl|35
    Cl|37
    K|39
    Ca|40
    Fe|56
    Cu|63
    Ag|107
    Au|197
    Pb|208
    U|235
    U|238
  `);
  // Ions: symbol | charge
  var IONS = rows(`
    Na|1
    K|1
    Li|1
    Mg|2
    Ca|2
    Al|3
    F|-1
    Cl|-1
    Br|-1
    O|-2
    S|-2
  `);

  // Everyday substances: pt | en | acid / neutral / base
  var PH_SUBSTANCES = rows(`
    sumo de limão|lemon juice|acid
    vinagre|vinegar|acid
    suco gástrico|stomach acid|acid
    refrigerante de cola|cola drink|acid
    café|coffee|acid
    água pura|pure water|neutral
    lixívia|bleach|base
    sabão|soap|base
    amoníaco de limpeza|household ammonia|base
    solução de bicarbonato de sódio|baking soda solution|base
    leite de magnésia|milk of magnesia|base
    desentupidor de canos|drain cleaner|base
  `);
  var PH_NAMES = {
    acid: { pt: 'ácida', en: 'acidic', apt: 'ácida', aen: 'acidic' },
    neutral: { pt: 'neutra', en: 'neutral', apt: 'neutra', aen: 'neutral' },
    base: { pt: 'básica (alcalina)', en: 'basic (alkaline)', apt: 'básica', aen: 'basic' }
  };

  // Changes: pt | en | physical or chemical
  var CHANGES = rows(`
    a água a ferver|water boiling|physical
    o gelo a derreter|ice melting|physical
    o açúcar a dissolver-se na água|sugar dissolving in water|physical
    um copo a partir-se|a glass breaking|physical
    a água do mar a evaporar|seawater evaporating|physical
    o chocolate a derreter|chocolate melting|physical
    o vapor a condensar no vidro|steam condensing on glass|physical
    a manteiga a derreter|butter melting|physical
    um papel a ser rasgado|paper being torn|physical
    o papel a arder|paper burning|chemical
    o ferro a enferrujar|iron rusting|chemical
    um ovo a cozer|an egg cooking|chemical
    a fruta a apodrecer|fruit rotting|chemical
    o leite a azedar|milk going sour|chemical
    o fogo de artifício a explodir|fireworks exploding|chemical
    a fotossíntese nas folhas|photosynthesis in leaves|chemical
    a digestão dos alimentos|digesting food|chemical
    a massa do pão a levedar|bread dough rising|chemical
  `);

  // Separation techniques: mixture pt | mixture en | technique pt | technique en
  var SEPARATION = rows(`
    areia e água|sand and water|filtração|filtration
    sal dissolvido em água (para obter o sal)|salt dissolved in water (to get the salt)|evaporação|evaporation
    água e álcool|water and alcohol|destilação fracionada|fractional distillation
    limalha de ferro e areia|iron filings and sand|separação magnética|magnetic separation
    azeite e água|olive oil and water|funil de decantação|separating funnel
    os pigmentos da tinta de uma caneta|the pigments in pen ink|cromatografia|chromatography
  `);

  // Conductors and insulators: pt | en | conductor (1) or insulator (0)
  var CONDUCTORS = rows(`
    cobre|copper|1
    alumínio|aluminium|1
    ferro|iron|1
    prata|silver|1
    ouro|gold|1
    grafite|graphite|1
    água salgada|salt water|1
    plástico|plastic|0
    borracha|rubber|0
    vidro|glass|0
    madeira seca|dry wood|0
    cerâmica|ceramic|0
    papel|paper|0
    ar seco|dry air|0
  `);

  // Physics facts: question pt | question en | right pt~en | wrong pt~en ×3
  var PHYSICS_FACTS = rows(`
    Qual é aproximadamente a velocidade da luz no vazio?|What is the approximate speed of light in a vacuum?|300 000 km/s~300,000 km/s|300 km/s~300 km/s|340 m/s~340 m/s|30 000 km/h~30,000 km/h
    Qual é aproximadamente a velocidade do som no ar?|What is the approximate speed of sound in air?|340 m/s~340 m/s|300 000 km/s~300,000 km/s|34 m/s~34 m/s|3400 km/s~3,400 km/s
    Qual é o valor aproximado da aceleração da gravidade na Terra?|What is the approximate acceleration due to gravity on Earth?|9,8 m/s²~9.8 m/s²|1,6 m/s²~1.6 m/s²|98 m/s²~98 m/s²|0,98 m/s²~0.98 m/s²
    Que lei diz que um corpo mantém o seu movimento se nenhuma força o alterar?|Which law says a body keeps its motion unless a force changes it?|1.ª lei de Newton (inércia)~Newton's 1st law (inertia)|2.ª lei de Newton~Newton's 2nd law|3.ª lei de Newton~Newton's 3rd law|Lei de Ohm~Ohm's law
    Que lei de Newton diz que F = m × a?|Which of Newton's laws says F = m × a?|2.ª lei~2nd law|1.ª lei~1st law|3.ª lei~3rd law|Lei da gravitação~Law of gravitation
    Que lei diz que a toda a ação corresponde uma reação igual e oposta?|Which law says every action has an equal and opposite reaction?|3.ª lei de Newton~Newton's 3rd law|1.ª lei de Newton~Newton's 1st law|2.ª lei de Newton~Newton's 2nd law|Lei de Hooke~Hooke's law
    A que temperatura corresponde o zero absoluto?|What temperature is absolute zero?|−273,15 °C~−273.15 °C|0 °C~0 °C|−100 °C~−100 °C|−459 °C~−459 °C
    O som propaga-se no vazio?|Does sound travel through a vacuum?|Não, precisa de um meio~No, it needs a medium|Sim, mais depressa~Yes, faster|Sim, à mesma velocidade~Yes, at the same speed|Só se for agudo~Only high-pitched sound
    O que mede um ano-luz?|What does a light year measure?|Uma distância~A distance|Um tempo~A time|Uma velocidade~A speed|Uma energia~An energy
    Quem propôs a equação E = mc²?|Who proposed the equation E = mc²?|Albert Einstein~Albert Einstein|Isaac Newton~Isaac Newton|Niels Bohr~Niels Bohr|Galileu~Galileo
    Que partícula do átomo tem carga negativa?|Which particle of the atom has a negative charge?|Eletrão~Electron|Protão~Proton|Neutrão~Neutron|Núcleo~Nucleus
    Que partícula do átomo não tem carga elétrica?|Which particle of the atom has no electric charge?|Neutrão~Neutron|Protão~Proton|Eletrão~Electron|Ião~Ion
    Como se chama a mudança de direção da luz ao passar do ar para a água?|What is it called when light changes direction going from air into water?|Refração~Refraction|Reflexão~Reflection|Difração~Diffraction|Dispersão~Dispersion
    Que cor da luz visível tem maior comprimento de onda?|Which colour of visible light has the longest wavelength?|Vermelho~Red|Violeta~Violet|Verde~Green|Azul~Blue
    O que acontece ao período de um pêndulo se o fio for mais comprido?|What happens to a pendulum's period if the string is longer?|Aumenta~It increases|Diminui~It decreases|Fica igual~It stays the same|Passa a zero~It becomes zero
    Num circuito em série, se uma lâmpada fundir, o que acontece às outras?|In a series circuit, if one bulb blows, what happens to the others?|Apagam-se~They go out|Brilham mais~They shine brighter|Não mudam~Nothing changes|Brilham menos~They shine less
    Que tipo de energia tem um corpo em movimento?|What kind of energy does a moving body have?|Energia cinética~Kinetic energy|Energia potencial~Potential energy|Energia química~Chemical energy|Energia nuclear~Nuclear energy
    Que tipo de energia tem uma pedra no alto de um penhasco?|What kind of energy does a rock on top of a cliff have?|Energia potencial gravítica~Gravitational potential energy|Energia cinética~Kinetic energy|Energia térmica~Thermal energy|Energia sonora~Sound energy
    Que instrumento mede a corrente elétrica?|Which instrument measures electric current?|Amperímetro~Ammeter|Voltímetro~Voltmeter|Dinamómetro~Newton meter|Barómetro~Barometer
    Que instrumento mede a força?|Which instrument measures force?|Dinamómetro~Newton meter (dynamometer)|Termómetro~Thermometer|Amperímetro~Ammeter|Higrómetro~Hygrometer
  `);
  // Chemistry facts, same shape
  var CHEMISTRY_FACTS = rows(`
    Quantos períodos (linhas) tem a tabela periódica?|How many periods (rows) does the periodic table have?|7~7|8~8|18~18|9~9
    Quantos grupos (colunas) tem a tabela periódica?|How many groups (columns) does the periodic table have?|18~18|7~7|8~8|16~16
    Qual é o pH da água pura a 25 °C?|What is the pH of pure water at 25 °C?|7~7|0~0|14~14|1~1
    Como se chama a ligação em que dois átomos partilham eletrões?|What is the bond called where two atoms share electrons?|Ligação covalente~Covalent bond|Ligação iónica~Ionic bond|Ligação metálica~Metallic bond|Ponte de hidrogénio~Hydrogen bond
    Que tipo de ligação existe no cloreto de sódio (NaCl)?|What kind of bond holds sodium chloride (NaCl) together?|Iónica~Ionic|Covalente~Covalent|Metálica~Metallic|Não tem ligações~It has no bonds
    Que gás se liberta quando um metal como o zinco reage com um ácido?|Which gas is released when a metal like zinc reacts with an acid?|Hidrogénio~Hydrogen|Oxigénio~Oxygen|Dióxido de carbono~Carbon dioxide|Azoto~Nitrogen
    Que gás turva a água de cal?|Which gas turns limewater cloudy?|Dióxido de carbono~Carbon dioxide|Oxigénio~Oxygen|Hidrogénio~Hydrogen|Azoto~Nitrogen
    Que gás é o mais abundante no ar?|Which gas is the most abundant in air?|Azoto~Nitrogen|Oxigénio~Oxygen|Dióxido de carbono~Carbon dioxide|Árgon~Argon
    Que cor fica o papel de tornesol azul numa solução ácida?|What colour does blue litmus paper turn in an acidic solution?|Vermelho~Red|Azul~Blue|Verde~Green|Amarelo~Yellow
    Como se chama uma reação que liberta calor?|What is a reaction that releases heat called?|Exotérmica~Exothermic|Endotérmica~Endothermic|Fotossíntese~Photosynthesis|Sublimação~Sublimation
    Ácido + base dá sal + água. Como se chama esta reação?|Acid + base gives salt + water. What is this reaction called?|Neutralização~Neutralisation|Combustão~Combustion|Oxidação~Oxidation|Fermentação~Fermentation
    Que três elementos formam o triângulo do fogo?|Which three things make up the fire triangle?|Combustível, comburente e energia (calor)~Fuel, oxygen and heat|Água, ar e terra~Water, air and earth|Carbono, hidrogénio e azoto~Carbon, hydrogen and nitrogen|Madeira, papel e gás~Wood, paper and gas
    Quem organizou a primeira tabela periódica moderna?|Who organised the first modern periodic table?|Dmitri Mendeleiev~Dmitri Mendeleev|Antoine Lavoisier~Antoine Lavoisier|John Dalton~John Dalton|Marie Curie~Marie Curie
    Quem enunciou a lei da conservação da massa?|Who stated the law of conservation of mass?|Antoine Lavoisier~Antoine Lavoisier|Dmitri Mendeleiev~Dmitri Mendeleev|Isaac Newton~Isaac Newton|Niels Bohr~Niels Bohr
    Como se chama a passagem direta de sólido a gasoso?|What is it called when a solid turns straight into a gas?|Sublimação~Sublimation|Fusão~Melting|Vaporização~Vaporisation|Solidificação~Freezing
    Quanto vale a constante de Avogadro (aproximadamente)?|What is Avogadro's constant (approximately)?|6,02 × 10²³ mol⁻¹~6.02 × 10²³ mol⁻¹|3,00 × 10⁸ mol⁻¹~3.00 × 10⁸ mol⁻¹|9,8 × 10²³ mol⁻¹~9.8 × 10²³ mol⁻¹|1,60 × 10⁻¹⁹ mol⁻¹~1.60 × 10⁻¹⁹ mol⁻¹
  `);

  var api = {
    MONARCHS: MONARCHS, MONARCH_NO_SEQUENCE: MONARCH_NO_SEQUENCE, PRESIDENT_NO_SEQUENCE: PRESIDENT_NO_SEQUENCE, DYNASTIES: DYNASTIES,
    PRESIDENTS: PRESIDENTS, EVENTS: EVENTS, PEOPLE: PEOPLE, COLONIES: COLONIES,
    POLITICS: POLITICS, MUNICIPALITIES: MUNICIPALITIES, MONUMENTS: MONUMENTS, FOODS: FOODS, RIVER_MOUTHS: RIVER_MOUTHS, RIVER_CITIES: RIVER_CITIES,
    PM_YEARS: PM_YEARS, PM_PARTY: PM_PARTY,
    ELEMENTS: ELEMENTS, ELEMENT_GROUPS: ELEMENT_GROUPS, ANIMALS: ANIMALS, ANIMAL_CLASSES: ANIMAL_CLASSES,
    BODY: BODY, PLANETS: PLANETS, UNITS: UNITS, CONTINENTS: CONTINENTS, OCEANS: OCEANS, DISCOVERIES: DISCOVERIES,
    VERBS_AR: VERBS_AR, VERBS_ER: VERBS_ER, VERBS_IR: VERBS_IR, VERBS_IRREGULAR: VERBS_IRREGULAR,
    PLURALS: PLURALS, FEMININES: FEMININES, COLLECTIVES: COLLECTIVES, SYNONYMS: SYNONYMS, ANTONYMS: ANTONYMS,
    WORD_CLASSES: WORD_CLASSES, WORD_CLASS_NAMES: WORD_CLASS_NAMES, SPELLING: SPELLING,
    VOCAB: VOCAB, EN_REGULAR_VERBS: EN_REGULAR_VERBS, VOCAB_CATEGORIES: VOCAB_CATEGORIES, VOCAB_NOT_IN_CATEGORY: VOCAB_NOT_IN_CATEGORY,
    VOCAB_CLASH: VOCAB_CLASH, vocabClash: vocabClash, IRREGULAR: IRREGULAR,
    COMPOUNDS: COMPOUNDS, ATOMIC_MASS: ATOMIC_MASS, ISOTOPES: ISOTOPES, IONS: IONS, PH_SUBSTANCES: PH_SUBSTANCES, PH_NAMES: PH_NAMES,
    CHANGES: CHANGES, SEPARATION: SEPARATION, CONDUCTORS: CONDUCTORS, PHYSICS_FACTS: PHYSICS_FACTS, CHEMISTRY_FACTS: CHEMISTRY_FACTS,
    EN_OPPOSITES: EN_OPPOSITES, ANTONYM_CLUSTERS: ANTONYM_CLUSTERS, EN_OPPOSITE_CLUSTERS: EN_OPPOSITE_CLUSTERS, EN_PLURALS: EN_PLURALS, EN_COMPARE: EN_COMPARE
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PensaFacts = api;
})(this);

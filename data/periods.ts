/**
 * Inclusive atlas windows, in civil years (negative BCE, no zero). An entry
 * can focus on one chapter of a longer history. Windows may overlap.
 * WGS84 [longitude, latitude] points indicate a representative town, region
 * or landmark. Other anchors belong to the period as a whole, not every year
 * within it. None of these points are territory, route or population data.
 */
export type Period = {
  name: string
  start: number
  end: number
  place: string
  pos: [number, number]
  summary: string
  uncertainty: string
  source: [string, string]
  anchors?: { name: string; pos: [number, number] }[]
}

const earlyMedieval: Period['source'] = [
  'NCERT · Empires and Kingdoms, 6th to 10th Centuries',
  'https://ncert.nic.in/textbook/pdf/gees203.pdf',
]
const afterMaurya: Period['source'] = [
  'NCERT · Kingdoms after the Maurya Empire',
  'https://ncert.nic.in/textbook/pdf/gees106.pdf',
]
const magadha: Period['source'] = [
  'NCERT · The Rise of Empires',
  'https://ncert.nic.in/textbook/pdf/gees105.pdf',
]
const earlyMughal: Period['source'] = [
  'The Met · South Asia, 1400–1600',
  'https://www.metmuseum.org/toah/ht/08/ssa.html',
]

export const periods: Period[] = [
  {
    name: 'Early Harappan settlements',
    start: -3000,
    end: -2600,
    place: 'Harappa, Punjab',
    pos: [72.86, 30.63],
    summary:
      'At Harappa, archaeologists distinguish an early Ravi phase and a subsequent Kot Diji phase. Both precede the city’s mature urban development.',
    uncertainty:
      'The atlas begins within the Ravi phase. Dates describe layers at this site and vary across the Indus region.',
    source: ['Harappa · Archaeological chronology', 'https://www.harappa.com/content/timeline'],
  },
  {
    name: 'Indus Valley Civilization',
    start: -2600,
    end: -1900,
    place: 'Mohenjo-daro, Sindh',
    pos: [68.14, 27.33],
    anchors: [{ name: 'Harappa', pos: [72.86, 30.63] }],
    summary:
      'Mohenjo-daro and Harappa grew into large cities linked by craft traditions and long-distance exchange. Archaeologists have recovered seals with inscriptions that remain undeciphered.',
    uncertainty:
      'Approximate mature urban phase. Similar layouts and seals alone cannot tell us whether one authority governed the cities.',
    source: ['The Met · South Asia, 8000–2000 BCE', 'https://www.metmuseum.org/toah/ht/02/ssa.html'],
  },
  {
    name: 'Late Harappan communities',
    start: -1900,
    end: -1300,
    place: 'Harappa, Punjab',
    pos: [72.86, 30.63],
    summary:
      'As large cities declined, communities developed more local material traditions. The sequence at Harappa includes the Cemetery H phase.',
    uncertainty:
      'The transition began around 1900 BCE. The boundary between phases is approximate even at Harappa itself.',
    source: ['Harappa · Archaeological chronology', 'https://www.harappa.com/content/timeline'],
  },
  {
    name: 'Vedic period',
    start: -1500,
    end: -500,
    place: 'Northwest South Asia · regional marker',
    pos: [75.5, 31],
    summary:
      'Generations of poets composed the hymns of the Rigveda. Oral transmission preserved these works, and later generations developed other collections and commentaries in Vedic Sanskrit.',
    uncertainty:
      'This broad literary chronology follows Stephanie Jamison. The marker locates the early regional setting only. No single political realm is implied.',
    source: [
      'S. W. Jamison · Sanskrit, Cambridge University Press',
      'https://www.cambridge.org/core/books/abs/ancient-languages-of-asia-and-the-americas/sanskrit/CF7D5B91F9736880C0CECAC672754AEB',
    ],
  },
  {
    name: 'Mahajanapadas',
    start: -600,
    end: -400,
    place: 'Rajagriha, present-day Rajgir',
    pos: [85.42, 25.02],
    anchors: [
      { name: 'Ujjayini, Avanti', pos: [75.78, 23.18] },
      { name: 'Kaushambi, Vatsa', pos: [81.39, 25.34] },
    ],
    summary:
      'Early texts describe large states such as Magadha, Kosala, Vatsa and Avanti. At Rajagriha, stone defences offer evidence of the investment in fortified capitals.',
    uncertainty:
      'This window illustrates the era of competing states. Individual states rose, merged or declined at different times.',
    source: [
      'NCERT · The mahajanapadas, map and discussion',
      'https://ncert.nic.in/textbook/pdf/gees104.pdf#page=5',
    ],
  },
  {
    name: 'Nanda dynasty',
    start: -400,
    end: -322,
    place: 'Magadha · Patna area',
    pos: [85.16, 25.6],
    summary:
      'The Nandas expanded Magadha’s authority across much of the eastern Gangetic plain. Coins and accounts of their army point to the resources available to the court.',
    uncertainty: 'A selected late window. Accounts disagree on the origins and chronology of the dynasty.',
    source: magadha,
  },
  {
    name: 'Mauryan Empire',
    start: -321,
    end: -185,
    place: 'Pataliputra, present-day Patna',
    pos: [85.16, 25.6],
    anchors: [
      { name: 'Taxila', pos: [72.85, 33.74] },
      { name: 'Ujjayini', pos: [75.78, 23.18] },
      { name: 'Dhauli', pos: [85.84, 20.19] },
    ],
    summary:
      'Chandragupta Maurya took over the Nanda realm. Under his grandson Ashoka, inscriptions on rocks and pillars carried royal messages to communities far from Pataliputra.',
    uncertainty:
      'The founding date varies by a few years across chronologies. Sites span several reigns and do not establish a continuous frontier.',
    source: magadha,
  },
  {
    name: 'Shunga dynasty',
    start: -185,
    end: -75,
    place: 'Bharhut, Madhya Pradesh',
    pos: [80.89, 24.44],
    summary:
      'At Bharhut, sculptors worked stories from the Buddha’s life into the carved stone railings of a stupa. The site helps trace changes in visual storytelling after the Mauryas.',
    uncertainty:
      'The marker identifies an artistic site associated with this period. Dating the carvings does not establish who paid for each one.',
    source: afterMaurya,
  },
  {
    name: 'Satavahana dynasty',
    start: -100,
    end: 225,
    place: 'Pratishthana, present-day Paithan',
    pos: [75.38, 19.48],
    anchors: [{ name: 'Amaravati', pos: [80.36, 16.57] }],
    summary:
      'The Satavahanas held parts of the Deccan. Paithan on the Godavari and Amaravati near the Krishna were important centres at different times in a region rich in trade.',
    uncertainty:
      'A representative interval from a debated chronology. Power fragmented in the third century CE.',
    source: afterMaurya,
  },
  {
    name: 'Kushan Empire',
    start: 75,
    end: 275,
    place: 'Purushapura, present-day Peshawar',
    pos: [71.58, 34.01],
    anchors: [{ name: 'Mathura', pos: [77.67, 27.5] }],
    summary:
      'Kanishka’s court connected Purushapura and Mathura. Trade and Buddhist patronage helped sculptors in Gandhara and Mathura develop distinct ways of representing the Buddha.',
    uncertainty:
      'This window focuses on the South Asian centres. The dating of individual reigns, including Kanishka’s, remains debated.',
    source: [
      'The Met · Kushan Empire',
      'https://www.metmuseum.org/essays/kushan-empire-ca-second-century-b-c-third-century-a-d',
    ],
  },
  {
    name: 'Vakataka kingdom',
    start: 275,
    end: 500,
    place: 'Nandivardhana, near Nagpur',
    pos: [79.32, 21.35],
    summary:
      'The Vakatakas governed parts of central India. Prabhavati Gupta, daughter of Chandragupta II, married into the ruling family and later governed as regent for her sons.',
    uncertainty:
      'Approximate period for several related rulers. This marker represents the Nandivardhana branch.',
    source: [
      'NCERT · The Gupta Era and neighbouring kingdoms',
      'https://ncert.nic.in/textbook/pdf/gees107.pdf',
    ],
  },
  {
    name: 'Gupta Empire',
    start: 320,
    end: 550,
    place: 'Pataliputra, present-day Patna',
    pos: [85.16, 25.6],
    anchors: [
      { name: 'Prayaga', pos: [81.86, 25.44] },
      { name: 'Ujjayini', pos: [75.78, 23.18] },
    ],
    summary:
      'The Gupta court drew tribute from rulers beyond the middle Ganga basin. Around 500, Aryabhata wrote about the motion of the planets and Earth’s rotation near present-day Patna.',
    uncertainty:
      'Approximate imperial phase. Inscriptions praising a king’s victories can include rulers who retained local authority.',
    source: ['NCERT · The Gupta Era', 'https://ncert.nic.in/textbook/pdf/gees107.pdf'],
  },
  {
    name: 'Kamarupa under the Varmans',
    start: 350,
    end: 650,
    place: 'Pragjyotisha · Guwahati area',
    pos: [91.74, 26.18],
    summary:
      'Kamarupa emerged in the Brahmaputra valley. In the seventh century its Varman rulers allied with Harsha, whose court lay far to the west at Kannauj.',
    uncertainty:
      'Approximate Varman period and regional capital location. Other dynasties continued to rule in Kamarupa.',
    source: earlyMedieval,
  },
  {
    name: 'Pallava dynasty',
    start: 500,
    end: 890,
    place: 'Kanchipuram',
    pos: [79.7, 12.84],
    anchors: [{ name: 'Mamallapuram', pos: [80.19, 12.62] }],
    summary:
      'From Kanchipuram the Pallavas vied with Chalukya rulers. At coastal Mamallapuram, artisans cut shrines from solid rock and later built the Shore Temple.',
    uncertainty: 'Selected period of Pallava prominence. The dynasty’s origins precede this window.',
    source: earlyMedieval,
  },
  {
    name: 'Chalukyas of Badami',
    start: 550,
    end: 753,
    place: 'Vatapi, present-day Badami',
    pos: [75.68, 15.92],
    anchors: [
      { name: 'Aihole', pos: [75.88, 16.02] },
      { name: 'Pattadakal', pos: [75.82, 15.95] },
    ],
    summary:
      'Pulakeshin II expanded Chalukya rule in the Deccan and checked Harsha’s advance. Temples and inscriptions around Badami preserve accounts of the court and its patrons.',
    uncertainty: 'Approximate Badami branch only. Court inscriptions can exaggerate military successes.',
    source: earlyMedieval,
  },
  {
    name: 'Harsha’s kingdom',
    start: 606,
    end: 647,
    place: 'Kannauj',
    pos: [79.92, 27.05],
    summary:
      'Harsha made Kannauj a centre of political and literary life. The traveller Xuanzang and court writer Bana left very different descriptions of this world.',
    uncertainty:
      'The dates follow Harsha’s reign. The strength of his authority varied with local alliances.',
    source: earlyMedieval,
  },
  {
    name: 'Pala dynasty',
    start: 750,
    end: 1160,
    place: 'Somapura, present-day Paharpur',
    pos: [88.98, 25.03],
    anchors: [
      { name: 'Vikramashila', pos: [87.29, 25.32] },
      { name: 'Nalanda', pos: [85.44, 25.14] },
    ],
    summary:
      'Pala patronage sustained Buddhist learning across Bengal and Bihar. Dharmapala supported Somapura and Vikramashila, where scholars travelled to study in monastic communities.',
    uncertainty:
      'Approximate dynastic window. The points mark places of learning that flourished at different times.',
    source: earlyMedieval,
  },
  {
    name: 'Rashtrakuta dynasty',
    start: 753,
    end: 973,
    place: 'Manyakheta, present-day Malkhed',
    pos: [77.16, 17.2],
    anchors: [{ name: 'Ellora', pos: [75.18, 20.03] }],
    summary:
      'The Rashtrakutas displaced the Badami Chalukyas and made Manyakheta a centre of power. At Ellora, workers cut the monumental Kailasa temple out of a hillside.',
    uncertainty:
      'Approximate dynastic dates. The court moved over time, and northern campaigns brought only intermittent control.',
    source: earlyMedieval,
  },
  {
    name: 'Gurjara-Pratiharas',
    start: 755,
    end: 1025,
    place: 'Bhinmal, Rajasthan',
    pos: [72.27, 25],
    anchors: [{ name: 'Kannauj', pos: [79.92, 27.05] }],
    summary:
      'From an early base in western India, the Gurjara-Pratiharas contested Kannauj with the Palas and Rashtrakutas. The city linked the politics of the Ganga valley and the Deccan.',
    uncertainty: 'Broad dates. Bhinmal and Kannauj represent different periods of the dynasty’s history.',
    source: earlyMedieval,
  },
  {
    name: 'Chola dynasty',
    start: 880,
    end: 1279,
    place: 'Thanjavur',
    pos: [79.13, 10.78],
    anchors: [{ name: 'Gangaikonda Cholapuram', pos: [79.45, 11.21] }],
    summary:
      'Rajaraja I commissioned the great Brihadishvara temple at Thanjavur. Under Rajendra I the court moved to Gangaikonda Cholapuram and expeditions crossed the Bay of Bengal.',
    uncertainty:
      'This chronology follows The Met for the later dynasty. Earlier Tamil sources also mention Chola rulers.',
    source: ['The Met · South India, 1000–1400', 'https://www.metmuseum.org/toah/ht/07/sss.html'],
  },
  {
    name: 'Delhi Sultanate',
    start: 1206,
    end: 1526,
    place: 'Delhi · Mehrauli area',
    pos: [77.19, 28.52],
    anchors: [{ name: 'Tughlaqabad', pos: [77.26, 28.51] }],
    summary:
      'Qutb al-Din Aibak became sultan in 1206. Successive dynasties built and rebuilt urban centres around Delhi, leaving fortified settlements such as Tughlaqabad.',
    uncertainty:
      'The dates span several ruling houses. Delhi’s authority over other regions shifted repeatedly.',
    source: ['The Met · North India, 1000–1400', 'https://www.metmuseum.org/toah/ht/07/ssn.html'],
  },
  {
    name: 'Ahom kingdom',
    start: 1228,
    end: 1826,
    place: 'Charaideo, Assam',
    pos: [94.876, 26.941],
    anchors: [{ name: 'Garhgaon', pos: [94.75, 26.93] }],
    summary:
      'Sukapha entered the upper Brahmaputra valley and later established a capital at Charaideo. Ahom rulers confronted other regional powers, including the Chutiyas, as their kingdom expanded.',
    uncertainty:
      'The window runs from Sukapha’s arrival to the Treaty of Yandabo. It includes periods of disrupted rule and several changes of capital.',
    source: [
      'Census of India · Dibrugarh District Handbook, history',
      'https://censusindia.gov.in/nada/index.php/catalog/210/download/490/DH_2011_1811_PART_A_DCHB_DIBRUGARH.pdf#page=17',
    ],
  },
  {
    name: 'Vijayanagara Empire',
    start: 1336,
    end: 1565,
    place: 'Vijayanagara, present-day Hampi',
    pos: [76.46, 15.34],
    summary:
      'On the Tungabhadra, merchants, temple patrons and the royal court built a city of markets, palaces and sacred precincts among the granite hills.',
    uncertainty:
      'The window follows the capital at Hampi through its sack in 1565. Successor courts continued elsewhere.',
    source: ['UNESCO · Group of Monuments at Hampi', 'https://whc.unesco.org/en/list/241/'],
  },
  {
    name: 'Deccan Sultanates',
    start: 1489,
    end: 1687,
    place: 'Bijapur, present-day Vijayapura',
    pos: [75.71, 16.83],
    anchors: [
      { name: 'Golconda', pos: [78.4, 17.38] },
      { name: 'Ahmadnagar', pos: [74.74, 19.09] },
      { name: 'Bidar', pos: [77.52, 17.91] },
    ],
    summary:
      'Bijapur, Golconda, Ahmadnagar, Bidar and Berar supported independent courts. At Bijapur, Ibrahim Adil Shah II brought poets, musicians and painters together from many regions.',
    uncertainty: 'A combined window for separate sultanates. Their beginnings, alliances and ends differ.',
    source: [
      'The Met · Islamic Art of the Deccan',
      'https://www.metmuseum.org/essays/islamic-art-of-the-deccan',
    ],
  },
  {
    name: 'Early Mughal rule',
    start: 1526,
    end: 1540,
    place: 'Panipat',
    pos: [76.97, 29.39],
    summary:
      'Babur defeated Ibrahim Lodi at Panipat in 1526. His successor Humayun lost his position in northern India to Sher Shah in 1540.',
    uncertainty: 'Panipat marks the opening battle. This window ends with the interruption of Mughal rule.',
    source: earlyMughal,
  },
  {
    name: 'Sur dynasty',
    start: 1540,
    end: 1555,
    place: 'Delhi',
    pos: [77.24, 28.61],
    summary:
      'Sher Shah and his successors governed much of northern India between Humayun’s two periods of rule. Humayun retook Delhi in 1555.',
    uncertainty:
      'This window tracks control of Delhi. Rival claims and resistance continued beyond the transfer of the city.',
    source: earlyMughal,
  },
  {
    name: 'Mughal Empire',
    start: 1555,
    end: 1858,
    place: 'Agra',
    pos: [78.02, 27.18],
    anchors: [
      { name: 'Delhi', pos: [77.24, 28.65] },
      { name: 'Lahore', pos: [74.31, 31.59] },
    ],
    summary:
      'Mughal rulers used alliances and court patronage to connect regions across South Asia. Artisans at Agra, Delhi and Lahore brought different artistic traditions to imperial commissions.',
    uncertainty:
      'The window resumes after the Sur interlude. Imperial authority had shrunk greatly before the dynasty’s formal end in 1858.',
    source: [
      'The Met · The Mughal Court',
      'https://www.metmuseum.org/learn/educators/curriculum-resources/art-of-the-islamic-world/unit-five/chapter-four/introduction',
    ],
  },
  {
    name: 'Kingdom of Manipur',
    start: 1597,
    end: 1891,
    place: 'Kangla, Imphal',
    pos: [93.942, 24.808],
    summary:
      'At Kangla, the Meitei court brought royal residence, ritual and defence together. The old palace grounds and moats remain central to how people in Imphal remember the kingdom.',
    uncertainty:
      'Selected later chapter from Khagemba’s reign to the British occupation of Kangla. The kingdom predates this interval. Early royal chronologies draw on tradition.',
    source: [
      'Ministry of Tourism · Kangla Fort',
      'https://www.incredibleindia.gov.in/en/manipur/imphal/kangla-fort',
    ],
  },
  {
    name: 'Kingdom of Sikkim',
    start: 1642,
    end: 1975,
    place: 'Yuksom, Sikkim',
    pos: [88.22, 27.37],
    summary:
      'Tradition places the consecration of Phuntsog Namgyal at Yuksom in 1642. Political movements in the twentieth century sought reforms to landholding and representation. Sikkim joined the Indian Union in 1975.',
    uncertainty:
      'Yuksom marks the founding tradition. Capitals and relations with neighbouring powers changed during the monarchy.',
    source: [
      'Human Ecology of Sikkim · Political history',
      'https://library.ignfa.gov.in/wp-content/uploads/2026/03/HUMAN-ECOLOGY-OF-SIKKIM.pdf#page=71',
    ],
  },
  {
    name: 'Maratha Confederacy',
    start: 1720,
    end: 1818,
    place: 'Pune',
    pos: [73.86, 18.52],
    anchors: [
      { name: 'Gwalior', pos: [78.18, 26.22] },
      { name: 'Indore', pos: [75.86, 22.72] },
      { name: 'Baroda', pos: [73.18, 22.31] },
    ],
    summary:
      'The Peshwas governed from Pune while other Maratha houses built regional bases. Their leaders sometimes cooperated against rivals and sometimes competed for territory and revenue.',
    uncertainty:
      'The selected Peshwa era follows earlier state-building under Shivaji. The Maratha houses retained different degrees of autonomy after 1818.',
    source: [
      'World History Encyclopedia · Anglo-Maratha Wars',
      'https://www.worldhistory.org/Anglo-Maratha_Wars/',
    ],
  },
  {
    name: 'East India Company expansion',
    start: 1757,
    end: 1858,
    place: 'Calcutta, present-day Kolkata',
    pos: [88.35, 22.57],
    anchors: [{ name: 'Plassey', pos: [88.23, 23.78] }],
    summary:
      'After Plassey the Company gained leverage over Bengal. Military alliances, revenue collection and annexations turned a trading corporation into a territorial power.',
    uncertainty:
      'This window follows the expansion of Company government. The Company had trading posts in South Asia long before 1757.',
    source: ['National Army Museum · Battle of Plassey', 'https://www.nam.ac.uk/explore/battle-plassey'],
  },
  {
    name: 'Kingdom of Mysore',
    start: 1767,
    end: 1799,
    place: 'Srirangapatna',
    pos: [76.68, 12.42],
    summary:
      'Hyder Ali and his son Tipu Sultan resisted Company expansion. In 1799 Company and allied forces captured Srirangapatna, where Tipu died during the assault.',
    uncertainty:
      'This interval covers the Anglo-Mysore wars only. The kingdom had a much longer history under other rulers.',
    source: [
      'National Army Museum · Tipu Sultan’s war turban',
      'https://www.nam.ac.uk/explore/tipu-sultans-war-turban',
    ],
  },
  {
    name: 'Sikh Empire',
    start: 1801,
    end: 1849,
    place: 'Lahore, Punjab',
    pos: [74.31, 31.59],
    summary:
      'Maharaja Ranjit Singh expanded the kingdom across the Punjab. The Lahore court modernised its army and managed a difficult relationship with the East India Company.',
    uncertainty:
      'The window begins with royal authority under Ranjit Singh. His earlier rise and the history of the Sikh misls precede it.',
    source: ['National Army Museum · First Sikh War', 'https://www.nam.ac.uk/explore/first-sikh-war'],
  },
  {
    name: 'Nongkhlaw in the Khasi Hills',
    start: 1829,
    end: 1833,
    place: 'Mairang · memorial town',
    pos: [91.64, 25.57],
    summary:
      'U Tirot Sing, Syiem of Nongkhlaw, opposed British expansion. The British captured him in 1833 and imprisoned him in Dhaka. Mairang commemorates him with a memorial.',
    uncertainty:
      'This window follows the resistance of one Khasi polity. The modern memorial town locates the story without assigning it a battlefield.',
    source: [
      'West Khasi Hills District · U Tirot Singh Memorial',
      'https://westkhasihills.gov.in/culture-heritage/',
    ],
  },
  {
    name: 'Khonoma and colonial expansion',
    start: 1835,
    end: 1880,
    place: 'Khonoma, Naga Hills',
    pos: [94.02, 25.65],
    summary:
      'The hill village of Khonoma resisted British expansion for decades. The village and its surrounding landscape offer a local perspective on colonial rule beyond the administrative centres.',
    uncertainty:
      'The North Eastern Council dates the beginning of this resistance to the 1830s. The opening year represents that decade.',
    source: [
      'North Eastern Council · Nagaland, Khonoma',
      'https://www.necouncil.gov.in/nec-project-sectors/tourism-and-industries-0',
    ],
  },
  {
    name: 'British Raj',
    start: 1858,
    end: 1947,
    place: 'Delhi · imperial durbars',
    pos: [77.2, 28.73],
    anchors: [{ name: 'Calcutta', pos: [88.35, 22.57] }],
    summary:
      'After the uprising of 1857 the British Crown took over Company territories. Princely states retained rulers under British paramountcy. The 1911 Delhi Durbar marked the decision to move the capital from Calcutta.',
    uncertainty:
      'These cities represent successive seats of the colonial government. The forms of British control differed across the subcontinent.',
    source: [
      'World History Encyclopedia · British Raj, c. 1930',
      'https://www.worldhistory.org/collection/186/9-maps-on-indian-history/9/',
    ],
  },
  {
    name: 'Manikya court of Tripura',
    start: 1899,
    end: 1949,
    place: 'Ujjayanta Palace, Agartala',
    pos: [91.28, 23.84],
    summary:
      'Radha Kishore Manikya commissioned a palace beside a lake in Agartala. Built between 1899 and 1901, Ujjayanta remained the home of the ruling family through the final decades of princely government.',
    uncertainty: 'This chapter follows one royal residence. Manikya rule in Tripura began much earlier.',
    source: [
      'North Eastern Council · Tripura, Ujjayanta Palace',
      'https://www.necouncil.gov.in/nec-project-sectors/tourism-and-industries-0',
    ],
  },
  {
    name: 'Constituent Assembly',
    start: 1946,
    end: 1949,
    place: 'Constitution Hall, New Delhi',
    pos: [77.21, 28.62],
    summary:
      'The Constituent Assembly began debating India’s constitutional future in December 1946. Committees, a drafting team and the Assembly revised the text before its adoption on 26 November 1949.',
    uncertainty: 'The window ends at adoption. The Assembly continued to meet in January 1950.',
    source: [
      'Constitution of India · Stages of constitution making',
      'https://www.constitutionofindia.net/stages-of-constitution-making/',
    ],
  },
  {
    name: 'Mizo chiefdoms and councils',
    start: 1947,
    end: 1954,
    place: 'Aizawl · administrative centre',
    pos: [92.72, 23.73],
    anchors: [{ name: 'Lunglei', pos: [92.73, 22.89] }],
    summary:
      'District and regional councils took on new responsibilities in the Lushai Hills. In 1954 legislation transferred administrative powers from hereditary chiefs to these councils.',
    uncertainty:
      'This window focuses on institutional change after independence. The two towns stand for a larger region of distinct village communities.',
    source: [
      'Government of Mizoram · History of revenue administration',
      'https://landrevenue.mizoram.gov.in/uploads/attachments/22115eb1b7c281dd9f64dc200d329eb3/pages-35-revenue-administration-land-reforms-in-mizoram.pdf#page=23',
    ],
  },
  {
    name: 'Independence and Partition',
    start: 1947,
    end: 1947,
    place: 'Lahore · Punjab',
    pos: [74.31, 31.55],
    anchors: [
      { name: 'Amritsar', pos: [74.87, 31.63] },
      { name: 'Calcutta', pos: [88.36, 22.57] },
    ],
    summary:
      'British rule ended and India and Pakistan became independent in August. Partition divided Punjab and Bengal. Violence, displacement and family separation affected millions across the new borders.',
    uncertainty:
      'These cities illustrate only part of a much wider experience. Displacement and its consequences continued well beyond 1947.',
    source: [
      'The National Archives · Partition of British India',
      'https://cdn.nationalarchives.gov.uk/documents/education/partition-of-british-india.pdf',
    ],
  },
  {
    name: 'Republic of India',
    start: 1950,
    end: 2026,
    place: 'New Delhi',
    pos: [77.21, 28.61],
    summary:
      'India became a republic on 26 January 1950 as the main provisions of the Constitution took effect. Article 1 describes India, that is Bharat, as a Union of States.',
    uncertainty:
      '2026 is the coverage limit of this edition. Present-day state and union territory boundaries have changed since 1950.',
    source: [
      'Legislative Department · Constitution of India, articles 1 and 394',
      'https://www.legislative.gov.in/static/uploads/2025/07/ca7ce5c746fa7480804bbdeb6cb704f0.pdf',
    ],
  },
  {
    name: 'Mizoram and statehood',
    start: 1959,
    end: 1987,
    place: 'Aizawl',
    pos: [92.72, 23.73],
    summary:
      'Relief organising during the Mautam famine helped give rise to the Mizo National Front. After years of insurgency, the 1986 peace accord preceded statehood on 20 February 1987.',
    uncertainty:
      'This account follows political milestones. Experiences of the famine, conflict and peace process differed across communities.',
    source: [
      'Chief Electoral Officer, Mizoram · Historical background',
      'https://ceo.mizoram.gov.in/storage/Statistical-Report/Mizoram%20Votes%202023%20%20FINAL.pdf#page=37',
    ],
  },
  {
    name: 'Thembang fortified village',
    start: 2014,
    end: 2014,
    place: 'Thembang, West Kameng',
    pos: [92.38, 27.33],
    summary:
      'India proposed this living Monpa settlement for UNESCO’s Tentative List in 2014. Timber and stone gates, carved blocks and walls bearing prayers form part of the village fortifications.',
    uncertainty:
      'The year records the heritage submission. The fort’s original construction date remains uncertain. Tentative listing differs from World Heritage inscription.',
    source: [
      'UNESCO · Thembang, Tentative List submission',
      'https://whc.unesco.org/en/tentativelists/5913/',
    ],
  },
]

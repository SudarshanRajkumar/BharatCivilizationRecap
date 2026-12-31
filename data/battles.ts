// Dates use historical numbering (negative BCE, no year zero).
// Coordinates are display anchors in WGS84 [longitude, latitude]. An anchor may
// stand for a region or a modern namesake town. Read confidence before reuse.
// A route connects documented campaign locations only. Connecting segments
// are schematic and encode neither intermediate positions nor elapsed time.
type Reference = [label: string, url: string]
type Point = [longitude: number, latitude: number]
export type Battle = {
  kind?: 'battle' | 'campaign' | 'context' | 'tradition'
  name: string
  year: number
  end?: number
  date: string
  location: string
  pos: Point
  confidence: string
  parties: string
  leaders: string
  background: string
  tactics: string
  outcome: string
  impact: string
  caveat: string
  strengths?: string
  route?: Point[]
  routeNote?: string
  sources: Reference[]
}

const tarain: Reference[] = [
  ['World History Encyclopedia · Muhammad Ghori', 'https://www.worldhistory.org/Muhammad_Ghori/'],
  ['Government of Haryana · The Tarain encounters', 'https://www.haryana.gov.in/history/'],
]
const panipat: Reference = ['Panipat District · Local history', 'https://panipat.gov.in/history/']
const assam: Reference = [
  'Kamrup District · Alaboi and Saraighat',
  'https://kamrup.assam.gov.in/about-us/battle-alaboi-and-saraighat',
]
const plassey: Reference = ['National Army Museum · Plassey', 'https://www.nam.ac.uk/explore/battle-plassey']
const burma: Reference = [
  'National Army Museum · Imphal and Kohima',
  'https://www.nam.ac.uk/explore/battle-imphal',
]

const indianHistory =
  'https://cdnbbsr.s3waas.gov.in/s37cc234202e98d2722580858573fd0817/uploads/2025/07/202507151970395123.pdf'
const integration =
  'https://www.jnu.ac.in/sites/default/files/ektadiwas/English_Exhibition%20on%20Sardar%20Patel_The%20Architect%20of%20Unification.pdf'
const earlyIndia: Reference = [
  'Ranabir Chakravarti · Exploring Early India',
  'https://www.vec.ac.in/documents/History/Learning_Resources/Early_India.pdf',
]

// This separate record has NO calendar date. The zero sentinel is for the
// undated collection only. Never include it in the chronological array.
export const tenKings: Battle = {
  kind: 'tradition',
  name: 'Battle of the Ten Kings',
  year: 0,
  date: 'Traditional Vedic account · undated',
  location: 'Parushni, traditionally identified with the Ravi in Punjab',
  pos: [74.3, 31.6],
  confidence:
    'Very low. A river reference only. Neither the battlefield nor the chronology is securely established.',
  parties: 'The Rigvedic account describes the Bharatas and a coalition of rival chiefs.',
  leaders: 'Sudas is the leader celebrated in the hymns.',
  background:
    'The Rigveda preserves a poetic account known as the Dasharajna. It offers a glimpse of rivalries among groups named in early Vedic traditions.',
  tactics:
    'A river figures prominently in the narrative. The text cannot establish reliable formations, routes or army sizes.',
  outcome:
    'The hymns celebrate a victory for Sudas. Independent confirmation of the episode in this form is lacking.',
  impact:
    'The tradition helps explain the prominence of the Bharatas in Vedic literature. Territorial consequences cannot be mapped.',
  caveat:
    'Traditional account with uncertain chronology and location. The map point stands for the Ravi region only.',
  sources: [earlyIndia],
}

export const battles: Battle[] = [
  {
    name: 'Battle of the Hydaspes',
    year: -326,
    date: '326 BCE',
    location: 'Jhelum River, Punjab, Pakistan',
    pos: [73.72, 32.92],
    confidence: 'River identified. The crossing and battlefield remain disputed.',
    parties: 'Macedonian expedition and allies against the kingdom of Porus',
    leaders: 'Alexander III of Macedon and Porus',
    background:
      'As Alexander moved east through Punjab, Porus contested the crossing of the Hydaspes, the modern Jhelum.',
    tactics:
      'Alexander left troops in camp and crossed upstream. His cavalry and infantry faced an army that included war elephants.',
    outcome: 'Porus was defeated and captured. Alexander retained him as a subordinate ruler.',
    impact:
      'The settlement preserved local kingship under Macedonian authority. Alexander’s army later refused to continue east beyond the Beas.',
    caveat:
      'Surviving narratives draw heavily on Greek and Roman traditions. Details of the meeting between the rulers vary.',
    sources: [
      ['Livius · Hydaspes and proposed locations', 'https://www.livius.org/articles/battle/hydaspes'],
      [
        'World History Encyclopedia · Hydaspes',
        'https://www.worldhistory.org/article/660/battle-of-hydaspes/',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Kalinga War',
    year: -261,
    date: 'c. 261 BCE',
    location: 'Kalinga, eastern India · Dhauli reference',
    pos: [85.84, 20.19],
    confidence: 'Regional only. Dhauli is an inscription site associated with the conquest.',
    parties: 'Mauryan Empire and Kalinga',
    leaders: 'Ashoka. His edict does not identify the opposing commander.',
    background:
      'In Major Rock Edict XIII, Ashoka places the conquest of Kalinga eight years after his consecration.',
    tactics:
      'The inscription records conquest and deportation. It gives no reliable order of battle, weapon list or march route.',
    outcome: 'The Mauryan ruler asserted control over Kalinga on the eastern seaboard.',
    impact:
      'The edict describes deaths, forced removal and the suffering of families. Ashoka invokes that suffering to commend conquest through dhamma.',
    caveat:
      'The absolute year is approximate. The figures in the royal proclamation cannot be independently checked. Edict XIII survives at other sites.',
    sources: [
      [
        'Ashoka · Major Rock Edict XIII, translation at Columbia',
        'https://www.columbia.edu/itc/religion/f2001/docs/edicts_asoka.pdf#page=3',
      ],
      ['IGNCA archive · Ashoka, Kalinga and Dhauli', 'https://ignca.gov.in/Asi_data/17078.pdf#page=13'],
    ],
  },
  {
    kind: 'campaign',
    name: 'Samudragupta’s southern campaign',
    year: 335,
    end: 370,
    date: '4th century CE · within Samudragupta’s reign',
    location: 'Kanchi, present-day Kanchipuram, Tamil Nadu',
    pos: [79.7, 12.84],
    confidence: 'One named kingdom in an inscription. The location of fighting is uncertain.',
    parties: 'Gupta Empire and multiple southern kingdoms',
    leaders: 'Samudragupta and rulers including Vishnugopa of Kanchi',
    background:
      'The court poet Harishena celebrated the Gupta ruler’s campaigns on a pillar at Prayagraj. His account names twelve rulers of the south.',
    tactics:
      'The inscription presents capture, release and reinstatement as a way to secure acknowledgment of imperial power.',
    outcome: 'The court claimed victories over the southern rulers while allowing their kingdoms to survive.',
    impact:
      'This distinction between recognition and annexation matters for maps of Gupta power. The southern kingdoms retained local rulers.',
    caveat:
      'The timeline uses a conventional reign window. The exact campaign year and several identifications remain uncertain. Royal praise shaped the account.',
    sources: [
      earlyIndia,
      ['INFLIBNET · The Gupta Empire', 'https://ebooks.inflibnet.ac.in/icp01/chapter/the-gupta-empire/'],
    ],
  },
  {
    name: 'Pallava capture of Vatapi',
    year: 642,
    date: 'c. 642 CE',
    location: 'Badami, Karnataka',
    pos: [75.68, 15.92],
    confidence: 'Capital identified. The sites of individual clashes are uncertain.',
    parties: 'Pallavas of Kanchi and Early Chalukyas of Badami',
    leaders: 'Narasimhavarman I, his general Paranjoti and Pulakeshin II',
    background:
      'In the Pallava account, a Chalukya campaign in Tamil country preceded a counterattack into the Deccan.',
    tactics:
      'Pallava forces marched against the Chalukya capital. Inscriptions celebrate the seizure of its victory pillar.',
    outcome: 'Vatapi fell to the Pallavas. Pulakeshin II disappears from the record around this time.',
    impact: 'Chalukya rule was disrupted before its recovery under Vikramaditya I.',
    caveat:
      'The year is approximate. Pulakeshin’s death during the attack is an inference drawn from incomplete records.',
    sources: [
      ['IGNCA archive · Discussion of the Kuram plates', 'https://ignca.gov.in/Asi_data/6686.pdf#page=93'],
    ],
  },
  {
    kind: 'campaign',
    name: 'Tripartite struggle for Kannauj',
    year: 800,
    date: 'c. 800 CE · selected episode',
    location: 'Kannauj, Uttar Pradesh',
    pos: [79.92, 27.05],
    confidence: 'Known political centre. The campaigns ranged across northern India.',
    parties: 'Palas, Gurjara-Pratiharas and Rashtrakutas',
    leaders: 'Dharmapala of Bengal and rival royal houses',
    background:
      'Kannauj was a prize in a long struggle among dynasties based in Bengal, western India and the Deccan.',
    tactics:
      'Dharmapala extended his reach along the Ganga plain by promoting a candidate to the throne at Kannauj.',
    outcome: 'The Pala king installed his nominee. That intervention did not end the rivalry.',
    impact:
      'Pala rulers continued to compete for influence beyond Bengal while supporting major centres of Buddhist learning.',
    caveat:
      'The map uses the turn of the ninth century to locate one phase of the struggle. There is no single battle date or decisive frontier.',
    sources: [
      [
        'Pankaj Tandon · Numismatic study of Dharmapala',
        'https://people.bu.edu/ptandon/Dharmapala.pdf#page=1',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Chola expedition against Srivijaya',
    year: 1025,
    date: '1025 CE',
    location: 'Coromandel Coast to the Strait of Malacca',
    pos: [79.84, 10.77],
    confidence: 'The marker represents the Tamil coast. The port of departure is uncertain.',
    parties: 'Chola dynasty and Srivijaya',
    leaders: 'Rajendra Chola I and Sangrama Vijayottungavarman',
    background:
      'Ships from the Tamil coast crossed the Bay of Bengal as competition intensified for access to ports handling trade with China.',
    tactics:
      'A naval force carried troops across the bay and attacked multiple centres, including Kadaram, commonly identified with Kedah.',
    outcome: 'Chola records claim the capture of the Srivijayan ruler and extensive booty.',
    impact:
      'The raids disrupted Srivijaya’s position in maritime trade. The region’s ports continued to change hands and compete for traffic.',
    caveat:
      'Trade is one proposed motive. The sequence of attacks and the degree of subsequent Chola control are debated.',
    route: [
      [79.84, 10.77],
      [100.3, 5.7],
    ],
    routeNote:
      'Schematic overseas connection from the Coromandel Coast to Kedah. Neither endpoint specifies a harbour or landing.',
    sources: [
      ['IGNCA · Trade and Trade Routes in Ancient India', 'https://ignca.gov.in/Asi_data/63122.pdf#page=239'],
      ['INFLIBNET · The Cholas', 'https://ebooks.inflibnet.ac.in/icp01/chapter/the-cholas/'],
      [
        'Kenneth R. Hall · Maritime Trade and State Development',
        'https://manifold.uhpress.hawaii.edu/read/maritime-trade-and-state-development-in-early-southeast-asia/section/0ba2529d-9676-405a-8c6f-84c6d501f05d',
      ],
    ],
  },
  {
    name: 'First Battle of Tarain',
    year: 1191,
    date: '1191 CE',
    location: 'Taraori vicinity, Haryana',
    pos: [76.93, 29.8],
    confidence: 'Traditional locality. The exact field is uncertain.',
    parties: 'Chahamana-led coalition and Ghurid forces',
    leaders: 'Prithviraj III Chauhan and Muhammad Ghori',
    background:
      'Muhammad Ghori’s attack on the fort at Tabarhinda, modern Bathinda, prompted Prithviraj to mobilise.',
    tactics:
      'The Chahamana army confronted the Ghurids near Tarain. Accounts describe Muhammad being wounded in close combat.',
    outcome: 'The Ghurid force withdrew after defeat.',
    impact: 'Muhammad survived and regrouped. He returned the following year to contest the same corridor.',
    caveat: 'Versions of the duel and rescue differ. The sources do not establish a precise troop count.',
    sources: tarain,
  },
  {
    name: 'Second Battle of Tarain',
    year: 1192,
    date: '1192 CE',
    location: 'Taraori vicinity, Haryana',
    pos: [76.93, 29.8],
    confidence: 'Traditional locality. Shared anchor with the 1191 engagement.',
    parties: 'Ghurid forces and the Chahamana coalition',
    leaders: 'Muhammad Ghori and Prithviraj III Chauhan',
    background:
      'After defeat in 1191, Muhammad Ghori organised another campaign against Prithviraj’s coalition.',
    tactics:
      'Accounts emphasise the mobility of Ghurid cavalry and its rapid attack against contingents led by different chiefs.',
    outcome: 'The Ghurids defeated the coalition and captured Prithviraj.',
    impact:
      'The victory facilitated Ghurid expansion around Delhi and Ajmer. Qutb al-Din Aibak later governed from Delhi.',
    caveat:
      'Later traditions differ about Prithviraj’s fate. Large army totals in narrative sources need independent corroboration.',
    sources: tarain,
  },
  {
    kind: 'campaign',
    name: 'Khalji expedition to Devagiri',
    year: 1306,
    end: 1307,
    date: 'c. 1306–1307',
    location: 'Devagiri, now Daulatabad, Maharashtra',
    pos: [75.21, 19.94],
    confidence: 'Fort and capital identified. No route reconstructed.',
    parties: 'Delhi Sultanate and the Yadava kingdom',
    leaders: 'Alauddin Khalji, Malik Kafur and Ramachandra',
    background:
      'After Alauddin’s raid in 1296, the Yadava ruler agreed to pay tribute. The interruption of payments prompted a new expedition from Delhi.',
    tactics:
      'The sultan sent Malik Kafur to impose his authority on the fortified capital. The victorious force took the ruler to Delhi.',
    outcome: 'Ramachandra returned to power after agreeing to regular tribute.',
    impact:
      'Delhi extended its influence into the Deccan. A subsequent expedition under another sultan brought direct annexation.',
    caveat:
      'Chronicles compress several campaigns against Devagiri. The date here concerns Malik Kafur’s first intervention.',
    sources: [
      [
        'National Monuments Authority · Daulatabad history',
        'https://www.nma.gov.in/showfile.php?lang=2&level=2&lid=2102&ls_id=1689&nma_type=0#page=10',
      ],
      [
        'IGNOU · Expansion of the Delhi Sultanate',
        'https://egyankosh.ac.in/bitstream/123456789/73302/1/Unit-5.pdf#page=6',
      ],
    ],
  },
  {
    name: 'First Battle of Panipat',
    year: 1526,
    date: '21 April 1526',
    location: 'Panipat, Haryana',
    pos: [76.96, 29.39],
    confidence: 'Panipat area. Shared town anchor for the three battles.',
    parties: 'Babur’s Timurid army and the Lodi dynasty of the Delhi Sultanate',
    leaders: 'Babur and Ibrahim Lodi',
    background:
      'Babur’s campaign for control of Delhi brought him into confrontation with Sultan Ibrahim Lodi north of the city.',
    tactics:
      'Babur combined field guns with a protected line of carts. Mounted troops moved against the opposing flanks.',
    outcome: 'Ibrahim Lodi died in the defeat of his army.',
    impact: 'Lodi rule in Delhi ended and Babur established a base for the Mughal dynasty in northern India.',
    caveat:
      'Large numbers given for Lodi’s host can include camp followers. Estimates of combat strength vary widely.',
    sources: [panipat, ['Panipat District · First battle', 'https://panipat.gov.in/first-battle/']],
  },
  {
    name: 'Second Battle of Panipat',
    year: 1556,
    date: '5 November 1556',
    location: 'Panipat, Haryana',
    pos: [76.96, 29.39],
    confidence: 'Panipat area. Shared town anchor for the three battles.',
    parties: 'Hemu’s forces and the Mughals under Akbar',
    leaders: 'Hem Chandra Vikramaditya (Hemu), Bairam Khan and Khan Zaman',
    background: 'Hemu had taken Agra and Delhi during the succession crisis following Humayun’s death.',
    tactics:
      'Hemu directed his forces from an elephant. An arrow wounded him, and his disappearance from view disrupted command.',
    outcome: 'The Mughal army prevailed. Hemu was captured and killed.',
    impact:
      'Akbar’s government recovered the initiative around Delhi and consolidated its position in northern India.',
    caveat:
      'The familiar account centres on Hemu’s injury. It cannot establish that a single incident decided the entire battle.',
    sources: [panipat, ['Panipat District · Second battle', 'https://panipat.gov.in/second-battle/']],
  },
  {
    name: 'Battle of Talikota',
    year: 1565,
    date: '1565 CE',
    location: 'Krishna River region, Karnataka',
    pos: [76.25, 16.35],
    confidence: 'Broad regional marker. The battle took its name from a nearby town.',
    parties: 'Vijayanagara and a coalition of Deccan sultanates',
    leaders: 'Aliya Rama Raya and allied sultans including Ali Adil Shah I',
    background:
      'Vijayanagara’s regent had intervened in rivalries among the Deccan courts. Several of those courts joined forces against him.',
    tactics:
      'The coalition gathered around Talikota and sought to cross the Krishna. The confrontation took place south of the river.',
    outcome: 'Rama Raya was killed and his army broke up. The victors reached the imperial capital.',
    impact:
      'Looting and fire displaced residents of Vijayanagara, now Hampi. Political authority continued from other centres.',
    caveat:
      'The field’s precise location is disputed. Archaeological evidence shows that damage to the capital varied from site to site.',
    sources: [
      [
        'R. Sewell · A Forgotten Empire, chapter and note 323',
        'https://www.eng.utah.edu/~banerjee/Ebooks/Vijayanagar.pdf#page=90',
      ],
      [
        'University of Michigan · Beyond Empire',
        'https://deepblue.lib.umich.edu/bitstream/2027.42/111540/1/ebridges_1.pdf#page=80',
      ],
      [
        'University of Michigan · Archaeology of the capital',
        'https://ii.umich.edu/csas/news-events/events/archived-events/2014/01/temple-destruction-and-historical-construction--rethinking-the--.html',
      ],
    ],
  },
  {
    name: 'Siege of Chittor',
    year: 1567,
    end: 1568,
    date: 'Winter 1567 – February 1568',
    location: 'Chittorgarh, Rajasthan',
    pos: [74.64, 24.89],
    confidence: 'Known hill fortress. The marker represents the fort, not the siege lines.',
    parties: 'Mughal army against the defenders of Chittor in the kingdom of Mewar',
    leaders: 'Akbar for the Mughals. Jaimal is remembered among the leaders of the defence.',
    background:
      'Chittor was a great hill fortress and widely thought impregnable. Akbar moved against it in the winter of 1567.',
    tactics:
      'Sappers dug mines toward the walls. One exploded in the path of the Mughal assault and killed many of its own soldiers. The besiegers then built covered approaches so they could move closer to the ramparts.',
    outcome: 'The fortress fell in February 1568.',
    impact:
      'The V&A catalogue records that nearly 30,000 people were massacred after the fall and that as many as 300 women are thought to have died by fire. The siege shows mining, covered approaches and gunpowder at work against a hill fort.',
    caveat:
      'The best-known images come from the Akbarnama, made for the victor’s court more than twenty years later. Figures for the dead rest on accounts from that court.',
    sources: [
      [
        'V&A · Akbarnama, the mine explosion at Chittor',
        'https://collections.vam.ac.uk/item/O9617/painting-miskina/',
      ],
      ['V&A · Akbarnama, covered approaches', 'https://collections.vam.ac.uk/item/O9619/painting-miskina/'],
      ['V&A · Akbar and Jaimal', 'https://collections.vam.ac.uk/item/O9616/akbar-and-jaimal-painting/'],
    ],
  },
  {
    name: 'Battle of Haldighati',
    year: 1576,
    date: '1576 CE',
    location: 'Haldighati pass, Rajasthan',
    pos: [73.7, 24.89],
    confidence: 'Pass identified. Fighting extended into the adjoining area.',
    parties: 'Mewar and the Mughal imperial army',
    leaders: 'Maharana Pratap and Raja Man Singh of Amber, serving Akbar',
    background:
      'The confrontation formed part of Mughal efforts to bring Mewar under imperial authority in the Aravalli hills.',
    tactics:
      'The armies met near a mountain pass. Mounted combat figures prominently in accounts of Pratap’s escape.',
    outcome: 'Pratap withdrew from the field and escaped capture.',
    impact:
      'The clash became an enduring symbol of Mewar’s resistance, commemorated in local storytelling and memorials.',
    caveat:
      'Traditions about Chetak, Pratap’s horse, are part of regional memory. Their details cannot be treated as a verified route.',
    sources: [
      ['Rajasthan Tourism · Haldighati', 'https://www.tourism.rajasthan.gov.in/haldighati.html'],
      [
        'Ministry of Tourism · History and memory',
        'https://www.incredibleindia.gov.in/en/rajasthan/udaipur/haldighati',
      ],
    ],
  },
  {
    name: 'Battle of Pratapgad',
    year: 1659,
    date: '10 November 1659',
    location: 'Pratapgad, Satara district, Maharashtra',
    pos: [73.58, 17.94],
    confidence: 'Known hill fort. The encounter took place nearby rather than inside it.',
    parties: 'Maratha forces against an army of the Bijapur Sultanate',
    leaders: 'Shivaji and Afzal Khan',
    background: 'Shivaji had Pratapgad built in 1656. Three years later Bijapur sent Afzal Khan against him.',
    tactics:
      'The two leaders met near the fort. Shivaji had chosen to face the larger army in hill country rather than on open ground.',
    outcome: 'Afzal Khan was killed and the Bijapur army was defeated.',
    impact: 'The victory strengthened an emerging Maratha state organized around hill forts.',
    caveat:
      'Accounts disagree about what happened at the meeting. Casualty totals in circulation vary widely and are left out. The date follows the calendar used in the cited sources.',
    sources: [
      ['Satara District · Pratapgad', 'https://www.satara.gov.in/en/tourist-place/pratapgad/'],
      ['UNESCO nomination · Maratha Military Landscapes', 'https://whc.unesco.org/document/222061'],
      [
        'IGNOU · Rise of the Marathas',
        'https://www.egyankosh.ac.in/bitstream/123456789/116367/3/Unit-15.pdf',
      ],
    ],
  },
  {
    name: 'Battle of Alaboi',
    year: 1669,
    date: 'August 1669',
    location: 'Dadara–Pacharia area, Assam',
    pos: [91.62, 26.23],
    confidence: 'Approximate district locality near the Alaboi hills.',
    parties: 'Ahom kingdom and Mughal imperial forces',
    leaders: 'Lachit Borphukan and Ram Singh of Amber',
    background:
      'After Ahom forces recovered Guwahati in 1667, Aurangzeb sent Ram Singh on a new expedition to Assam.',
    tactics:
      'Skirmishes around the approaches to Guwahati developed into a major land engagement near Dadara.',
    outcome: 'Ahom troops suffered heavy losses. The Mughal campaign continued.',
    impact:
      'The contest for the Brahmaputra corridor carried on for two more years before the fighting at Saraighat.',
    caveat:
      'The precise day is a calendar conversion. The commemorative casualty figure has not been verified here.',
    sources: [
      assam,
      [
        'Assam Tourism · Lachit and the campaigns',
        'https://publications.assamtourism.gov.in/publications/files/Anupam_Assam.pdf#page=115',
      ],
    ],
  },
  {
    name: 'Battle of Saraighat',
    year: 1671,
    date: 'March 1671',
    location: 'Brahmaputra near Guwahati, Assam',
    pos: [91.67, 26.18],
    confidence: 'River reach identified. The channel and banks have changed.',
    parties: 'Ahom kingdom and the Mughal expedition in Assam',
    leaders: 'Lachit Borphukan and Ram Singh of Amber',
    background:
      'Following the land battle at Alaboi, the contest over access to Guwahati shifted to the river.',
    tactics:
      'Smaller Ahom craft engaged larger Mughal vessels. The district history describes a bridge of boats and attacks from two directions.',
    outcome: 'The Ahom force defeated the Mughal fleet and held the river approach to Guwahati.',
    impact:
      'The victory checked this imperial expedition and became central to the public commemoration of Lachit Borphukan in Assam.',
    caveat:
      'The river action is well attested. The positions of individual boats and later heroic anecdotes are less secure.',
    sources: [
      assam,
      [
        'Assam Tourism · Saraighat',
        'https://publications.assamtourism.gov.in/publications/files/Anupam_Assam.pdf#page=115',
      ],
    ],
  },
  {
    name: 'Carnatic Wars · Siege of Arcot',
    year: 1751,
    date: '1751',
    location: 'Arcot, Tamil Nadu',
    pos: [79.33, 12.91],
    confidence: 'Known town and fort. The marker represents the siege area.',
    parties: 'Rival claimants to the Carnatic supported by British and French East India Company forces',
    leaders: 'Robert Clive, Muhammad Ali and Chanda Sahib',
    background:
      'A struggle over succession in the Carnatic intersected with Anglo-French competition. Chanda Sahib’s forces threatened Muhammad Ali at Trichinopoly.',
    tactics:
      'Clive seized Arcot to draw troops away from Trichinopoly. Indian sepoys and European soldiers then defended the fort.',
    outcome: 'Clive’s force held out against the counterattack.',
    impact:
      'The diversion helped Muhammad Ali’s cause. British and French companies increasingly depended on alliances with Indian rulers in the south.',
    caveat:
      'The siege was one part of an extended succession war. Later British accounts give Clive an outsized role.',
    sources: [
      ['National Army Museum · Robert Clive', 'https://www.nam.ac.uk/explore/robert-clive'],
      [
        'IGNOU · Anglo-French rivalry in India',
        'https://www.egyankosh.ac.in/bitstream/123456789/76474/1/BHIC-110%28English%29.pdf#page=43',
      ],
    ],
  },
  {
    name: 'Battle of Plassey',
    year: 1757,
    date: '23 June 1757',
    location: 'Palashi, West Bengal',
    pos: [88.26, 23.78],
    confidence: 'Known locality along the Bhagirathi. The village anchors the map.',
    parties:
      'East India Company and British troops against the Nawab of Bengal with French artillery support',
    leaders: 'Robert Clive, Siraj ud-Daulah and Mir Jafar',
    background:
      'After retaking Calcutta, the Company sought a new ruler in Bengal. Clive and the Jagat Seth banking family negotiated with Mir Jafar.',
    tactics:
      'The armies exchanged artillery fire near the river. Mir Jafar held back his contingent, weakening the Nawab’s response.',
    strengths:
      'The National Army Museum estimates about 3,000 under Clive, including 2,100 Indian sepoys, against about 50,000 nominally under the Nawab.',
    outcome: 'Siraj fled and was later killed. Mir Jafar became Nawab.',
    impact:
      'The Company acquired political leverage in Bengal. Revenue collection rights followed in 1765, after further fighting.',
    caveat:
      'Nominal strength overstates the forces actually engaged. The prior agreement with Mir Jafar matters when interpreting the imbalance.',
    route: [
      [88.36, 22.57],
      [88.37, 22.86],
      [88.26, 23.78],
    ],
    routeNote:
      'Company campaign milestones in 1757, from Calcutta to Chandernagore and then Palashi. The links omit intermediate movements.',
    sources: [plassey],
  },
  {
    name: 'Battle of Wandiwash',
    year: 1760,
    date: '22 January 1760',
    location: 'Vandavasi, Tamil Nadu',
    pos: [79.6, 12.5],
    confidence: 'Known town. The marker is not a surveyed battlefield position.',
    parties: 'East India Company forces against the French East India Company',
    leaders: 'Eyre Coote and the Comte de Lally',
    background:
      'The Third Carnatic War was the Indian theatre of the Seven Years’ War. Lally had recalled Bussy from Hyderabad, which weakened the French position in the Deccan.',
    tactics: 'Coote’s army met Lally’s force near the town in open battle.',
    outcome: 'Coote defeated the French.',
    impact:
      'Smaller French posts in the Carnatic fell in turn. Pondicherry surrendered on 16 January 1761 after a siege of several months.',
    caveat:
      'Most accessible accounts follow the two European companies. Indian soldiers and allied rulers shaped the war on both sides and appear in them less often.',
    sources: [
      ['National Army Museum · Seven Years War', 'https://www.nam.ac.uk/explore/seven-years-war'],
      [
        'IGNOU · Colonial expansion and Indian resistance',
        'https://www.egyankosh.ac.in/bitstream/123456789/76478/1/Unit-3.pdf',
      ],
      [
        'National Army Museum · Pondicherry medal',
        'https://collection.nam.ac.uk/detail.php?acc=1980-02-82-1',
      ],
    ],
  },
  {
    name: 'Third Battle of Panipat',
    year: 1761,
    date: '14 January 1761',
    location: 'Panipat, Haryana',
    pos: [76.96, 29.39],
    confidence: 'Panipat area. Shared town anchor for the three battles.',
    parties: 'Maratha Confederacy against a Durrani coalition with Rohilla and Awadh allies',
    leaders: 'Sadashivrao Bhau, Ahmad Shah Durrani (Abdali) and Shuja ud-Daula',
    background: 'A Maratha expedition into northern India met a coalition assembled by Ahmad Shah Durrani.',
    tactics:
      'For weeks the armies competed for supplies. The coalition cut food deliveries to the Maratha camp before the final engagement.',
    outcome: 'The Durrani coalition defeated the Maratha army. Both sides suffered major losses.',
    impact:
      'Hunger hit soldiers and the many noncombatants in camp. The defeat disrupted Maratha expansion in the north.',
    caveat:
      'Accounts give sharply different totals for combatants, camp followers and deaths. The map uses no single estimate.',
    sources: [panipat, ['Panipat District · Third battle', 'https://panipat.gov.in/third-battle/']],
  },
  {
    name: 'Battle of Buxar',
    year: 1764,
    date: 'October 1764',
    location: 'Buxar, Bihar',
    pos: [83.98, 25.56],
    confidence: 'Ganga corridor around Buxar. The town represents the wider field.',
    parties: 'East India Company against a coalition of Bengal, Awadh and Mughal interests',
    leaders: 'Hector Munro, Mir Qasim, Shuja ud-Daula and Shah Alam II',
    background:
      'Disputes over power in Bengal drew the ruler of Awadh and the Mughal emperor into a wider contest with the Company.',
    tactics:
      'Munro’s Company army met the coalition in a field engagement near the river. The partners dispersed after the defeat.',
    outcome: 'The Company won and Shuja ud-Daula withdrew towards Allahabad.',
    impact:
      'The subsequent settlement gave the Company access to Bengal’s tax revenue, changing how it financed trade and rule.',
    caveat:
      'Published dates vary by a day. The month is used here. The leaders listed include the coalition’s political principals.',
    sources: [
      [
        'Census of India · Buxar district handbook',
        'https://censusindia.gov.in/nada/index.php/catalog/262/download/698/DH_2011_1030_PART_A_DCHB_BUXAR.pdf#page=7',
      ],
      ['Bengal, Past & Present · IGNCA archive', 'https://ignca.gov.in/Asi_data/31274.pdf#page=15'],
      plassey,
    ],
  },
  {
    name: 'First Anglo-Maratha War · Wadgaon',
    year: 1779,
    date: 'January 1779',
    location: 'Vadgaon Maval, near Pune, Maharashtra',
    pos: [73.64, 18.74],
    confidence: 'Modern town used as the locator for the retreat.',
    parties: 'Maratha Confederacy against the East India Company',
    leaders: 'Maratha commanders of the Peshwa’s court and officers of the Company’s Bombay army',
    background:
      'The Company intervened in a dispute over the Peshwa’s succession and marched toward Pune in 1778.',
    tactics:
      'The Marathas cut supply lines and almost surrounded the Company’s army, which abandoned its heavy guns and retreated.',
    outcome: 'The Company’s force was defeated at Wadgaon.',
    impact:
      'The war continued until the Treaty of Salbai in May 1782. Each side returned most conquests, and the Company kept Salsette.',
    caveat:
      'Historians describe the wider war as a stalemate or a postponement of the next one. The marker covers only its best-known reverse.',
    sources: [
      ['World History Encyclopedia · Anglo-Maratha Wars', 'https://www.worldhistory.org/Anglo-Maratha_Wars/'],
      [
        'IGNOU · Anglo-Maratha and Mysore wars',
        'https://egyankosh.ac.in/bitstream/123456789/20314/1/Unit-10.pdf',
      ],
    ],
  },
  {
    name: 'Second Anglo-Mysore War · Pollilur',
    year: 1780,
    date: 'September 1780',
    location: 'Pullalur, near Kanchipuram, Tamil Nadu',
    pos: [79.7, 12.97],
    confidence: 'Village area. Approximate marker.',
    parties: 'Kingdom of Mysore against the East India Company',
    leaders: 'Haidar Ali and Tipu Sultan. Colonel William Baillie commanded the Company’s column.',
    background:
      'Haidar Ali entered the Carnatic in 1780. Two Company forces, under Baillie and Hector Munro, were trying to join.',
    tactics: 'Mysore’s army caught Baillie’s column before Munro reached it.',
    outcome: 'Baillie’s force was destroyed.',
    impact:
      'The defeat placed the Company in a critical position until reinforcements arrived under Eyre Coote. The Treaty of Mangalore ended the war in March 1784 and broadly restored earlier borders.',
    caveat:
      'A second battle took place here on 27 August 1781 and is often confused with this one. Popular accounts credit Mysore’s rockets with the result. The museum records cited here do not establish that.',
    sources: [
      ['National Army Museum · Haidar Ali', 'https://collection.nam.ac.uk/detail.php?acc=1967-05-20-10'],
      ['World History Encyclopedia · Anglo-Mysore Wars', 'https://www.worldhistory.org/Anglo-Mysore_Wars/'],
    ],
  },
  {
    name: 'Siege of Seringapatam',
    year: 1799,
    date: 'April – 4 May 1799',
    location: 'Srirangapatna, Karnataka',
    pos: [76.68, 12.42],
    confidence: 'Fortified capital identified on an island in the Kaveri.',
    parties: 'Kingdom of Mysore against the East India Company and its Hyderabad ally',
    leaders: 'Tipu Sultan and General George Harris',
    background:
      'The Company viewed Mysore’s links with France as a threat. Early in the Fourth Anglo-Mysore War, allied forces closed on the capital.',
    tactics: 'The allied army besieged the fortified town for about a month before assaulting the defences.',
    outcome: 'Tipu Sultan died in the fighting. The fall of the capital ended the war.',
    impact:
      'Mysore’s territory was partitioned. The victors removed objects from the palace, some of which entered British collections.',
    caveat:
      'British prints of the assault were published after the event and reflect the victors’ perspective.',
    sources: [
      [
        'National Army Museum · Tipu Sultan’s war turban',
        'https://www.nam.ac.uk/explore/tipu-sultans-war-turban',
      ],
      [
        'National Army Museum · Print of the assault',
        'https://collection.nam.ac.uk/detail.php?acc=1971-02-33-385-1',
      ],
      ['IGNCA archive · Siege of Seringapatam', 'https://ignca.gov.in/Asi_data/47736.pdf#page=200'],
    ],
  },
  {
    kind: 'campaign',
    name: 'Ranjit Singh takes Lahore',
    year: 1799,
    date: '1799 · proclaimed maharaja in 1801',
    location: 'Lahore · present-day Pakistan',
    pos: [74.33, 31.58],
    confidence: 'Known city. The marker represents a political transition, not a battlefield.',
    parties:
      'Ranjit Singh and allied Sikh chiefs against the governor left by Zaman Shah and rival confederacies',
    leaders: 'Ranjit Singh of the Sukerchakia confederacy, with Sahib Singh of Gujrat',
    background:
      'Sikh confederacies called misls held much of the Punjab. Ranjit Singh had inherited the leadership of one of them.',
    tactics: 'After Zaman Shah withdrew, Ranjit Singh and his allies attacked and occupied the city.',
    outcome: 'Lahore became his capital in place of Gujranwala.',
    impact:
      'He was proclaimed maharaja in 1801 and took Amritsar the following year. A centralized Sikh state replaced the balance between confederacies.',
    caveat:
      'Sources differ on whether he already held a grant of the city from Zaman Shah before taking it by force.',
    sources: [
      ['IGNOU · The Punjab', 'https://egyankosh.ac.in/bitstream/123456789/20296/1/Unit-5.pdf'],
      [
        'Wallace Collection · Maharaja Ranjit Singh',
        'https://www.wallacecollection.org/explore/explore-in-depth/the-sikh-empire/the-lahore-durbar-the-court-of-lahore/maharaja-ranjit-singh-lion-of-the-punjab/',
      ],
    ],
  },
  {
    name: 'Battle of Assaye',
    year: 1803,
    date: '23 September 1803',
    location: 'Asai vicinity, Maharashtra',
    pos: [75.9, 20.25],
    confidence: 'Village area in the Deccan. Approximate marker.',
    parties: 'East India Company and British troops against Maratha forces of the Scindia and Bhonsle houses',
    leaders: 'Arthur Wellesley and the Maratha coalition',
    background:
      'The Second Anglo-Maratha War unfolded on several fronts. Wellesley led Company forces in the Deccan.',
    tactics:
      'Infantry and cavalry fought together. The 74th Regiment’s surviving soldiers had to withdraw under a sergeant-major after losing their officers.',
    strengths:
      'The National Army Museum puts Wellesley’s force at roughly 4,500, a majority of them Indian. Its estimate for the other side exceeds 30,000.',
    outcome: 'Wellesley’s army won a costly victory.',
    impact:
      'The campaign continued at Argaum and Gawilghur. A separate Company army advanced in northern India.',
    caveat:
      'The estimates come from a British collection catalogue. It does not show how many of the opposing troops fought.',
    sources: [
      [
        'National Army Museum · Assaye collection record',
        'https://collection.nam.ac.uk/detail.php?acc=1971-02-33-550-3',
      ],
      ['National Army Museum · 74th Regiment', 'https://www.nam.ac.uk/explore/74th-highland-regiment-foot'],
      ['National Army Museum · Wellesley’s campaigns', 'https://www.nam.ac.uk/explore/duke-wellington'],
      ['IGNCA archive · The Deccan and Delhi fronts', 'https://ignca.gov.in/Asi_data/13016.pdf#page=141'],
    ],
  },
  {
    name: 'Third Anglo-Maratha War · Khadki',
    year: 1817,
    date: '5 November 1817',
    location: 'Khadki, Pune, Maharashtra',
    pos: [73.85, 18.56],
    confidence: 'Modern suburb on the site of the cantonment. Approximate marker.',
    parties: 'Army of Peshwa Baji Rao II against the East India Company',
    leaders: 'Baji Rao II and Colonel Burr',
    background: 'The Peshwa’s relations with the Company’s resident at Pune had broken down.',
    tactics: 'A smaller Company force advanced against a much larger Maratha army outside the city.',
    strengths:
      'A district gazetteer gives about 2,800 on the Company’s side and 26,000 on the other. A second account divides the Peshwa’s army into 18,000 cavalry and 8,000 infantry.',
    outcome: 'The Peshwa’s army withdrew, and he left Pune.',
    impact:
      'The Company went on to dissolve the Maratha Confederacy and annex the Peshwa’s territories. Baji Rao surrendered in 1818 and lived on a pension.',
    caveat:
      'The museum’s print of the battle misdates it to 1816. Sources also differ on the exact day of the Peshwa’s surrender.',
    sources: [
      [
        'National Army Museum · Print of Kirkee',
        'https://collection.nam.ac.uk/detail.php?acc=1971-02-33-219-1',
      ],
      ['World History Encyclopedia · Anglo-Maratha Wars', 'https://www.worldhistory.org/Anglo-Maratha_Wars/'],
      [
        'Maharashtra Gazetteers · The Maratha period',
        'https://www.gazetteers.maharashtra.gov.in/cultural.maharashtra.gov.in/english/gazetteer/Poona/PART%20II/Chap%20(2)/Maratha%20Period.htm',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'First Anglo-Afghan War · Kabul retreat',
    year: 1842,
    date: 'January 1842',
    location: 'Kabul to Gandamak, Afghanistan',
    pos: [69.17, 34.53],
    confidence: 'City and pass region known. The arrow omits intervening mountain passes.',
    parties: 'British and Indian troops with camp followers, opposed by Afghan fighters',
    leaders: 'William Elphinstone and Muhammad Akbar Khan',
    background:
      'An uprising in Kabul forced the occupying garrison to negotiate its withdrawal towards Jalalabad.',
    tactics:
      'The column struggled through snow without the expected supplies. Afghan fighters attacked with long-barrelled firearms along the way.',
    strengths:
      'The National Army Museum estimates 4,500 British and Indian troops travelling with about 12,000 camp followers.',
    outcome: 'The retreating force disintegrated. Only a small number escaped the fighting near Gandamak.',
    impact:
      'The retreat exposed families and support workers to winter conditions and violence. Some captured Indian soldiers were sold into slavery.',
    caveat:
      'The story of a sole survivor focuses on one European who reached Jalalabad and obscures survivors held in captivity.',
    route: [
      [69.17, 34.53],
      [70.03, 34.29],
    ],
    routeNote: 'Schematic retreat from Kabul towards Gandamak. Jalalabad was the intended destination.',
    sources: [['National Army Museum · First Afghan War', 'https://www.nam.ac.uk/explore/first-afghan-war']],
  },
  {
    name: 'Battle of Sobraon',
    year: 1846,
    date: '10 February 1846',
    location: 'Sutlej River near Sobraon, Punjab',
    pos: [74.85, 31.18],
    confidence: 'Approximate river reach. The channel has shifted.',
    parties: 'Sikh Empire’s Khalsa army against British and East India Company forces',
    leaders: 'Tej Singh and Hugh Gough',
    background:
      'During the First Anglo-Sikh War the Khalsa army established a fortified bridgehead on the Sutlej.',
    tactics:
      'Engineers opened a breach in the entrenchments under artillery fire. Cavalry and mobile guns followed through.',
    outcome: 'The defences fell. The loss of river crossings trapped many Sikh soldiers during the retreat.',
    impact:
      'The Treaty of Lahore ended the war and transferred territory including the Jalandhar Doab. The Sikh Empire survived this first war.',
    caveat:
      'Accounts differ on how the boat bridges failed and whether a commander deliberately ordered their removal.',
    sources: [['National Army Museum · First Sikh War', 'https://www.nam.ac.uk/explore/first-sikh-war']],
  },
  {
    name: 'Second Anglo-Sikh War · Chillianwala and Gujrat',
    year: 1849,
    date: '13 January and 21 February 1849',
    location: 'Chillianwala · present-day Pakistan',
    pos: [73.61, 32.66],
    confidence: 'Known village. Gujrat, the second battlefield, lies to the east.',
    parties: 'Sikh army against the East India Company and British regiments',
    leaders: 'Sher Singh and Hugh Gough',
    background:
      'The Company had taken control of the Lahore government after the first war. A rising that began at Multan in 1848 widened into a second.',
    tactics:
      'At Chillianwala, Gough attacked entrenched troops through thick scrub. At Gujrat, a long artillery duel came before the advance.',
    strengths: 'The National Army Museum gives more than 2,300 casualties for Gough’s force at Chillianwala.',
    outcome: 'Chillianwala was bloody and indecisive. Gujrat broke the Sikh army.',
    impact: 'The Company annexed the Punjab in March 1849.',
    caveat:
      'The cited accounts report British losses in detail and give no comparable figures for the Sikh side.',
    sources: [
      ['National Army Museum · Second Sikh War', 'https://www.nam.ac.uk/explore/second-sikh-war'],
      ['National Army Museum · Chillianwala', 'https://collection.nam.ac.uk/detail.php?acc=1967-02-46-1'],
      [
        'World History Encyclopedia · Second Anglo-Sikh War',
        'https://www.worldhistory.org/Second_Anglo-Sikh_War/',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Rebellion of 1857 · Siege of Delhi',
    year: 1857,
    date: 'May – September 1857',
    location: 'Shahjahanabad, Delhi',
    pos: [77.23, 28.65],
    confidence: 'Historic city identified. The map includes the uprising and siege together.',
    parties:
      'Rebel sepoys and civilian supporters against a British-led force including Punjabi and Gurkha troops',
    leaders:
      'Bahadur Shah Zafar as figurehead, Bakht Khan among rebel commanders and John Nicholson among British commanders',
    background:
      'Sepoys from Meerut sought support from the Mughal emperor in Delhi. The city became a political centre of the uprising.',
    tactics:
      'British-led troops held the ridge outside the city. After reinforcements brought heavy artillery, an assault on 14 September led to street fighting.',
    outcome: 'British-led forces retook Delhi in September. Fighting continued elsewhere.',
    impact:
      'Rebels killed European and Indian Christian residents. British reprisals and the sack of Delhi killed civilians. The wider revolt ended Company rule.',
    caveat:
      'The terms mutiny, rebellion and war of independence reflect different perspectives on events that varied by region.',
    route: [
      [77.71, 28.98],
      [77.23, 28.65],
    ],
    routeNote:
      'The opening movement of rebel sepoys from Meerut to Delhi in May, before the siege. No street-level path inferred.',
    sources: [
      [
        'National Army Museum · Indian Rebellion',
        'https://www.nam.ac.uk/explore/decisive-events-indian-mutiny',
      ],
      [
        'Ministry of Culture · Dictionary of Martyrs, Bakht Khan',
        'https://www.culture.gov.in/files/publications_documents/Martyrs_Vol_2_Part_I_06_03_2019_3.pdf#page=72',
      ],
    ],
  },
  {
    name: 'Second Anglo-Afghan War · Maiwand',
    year: 1880,
    date: '27 July 1880',
    location: 'Maiwand · Kandahar Province, Afghanistan',
    pos: [65.05, 31.75],
    confidence: 'District in southern Afghanistan. Approximate marker.',
    parties: 'Afghan army against a British and Indian brigade',
    leaders: 'Ayub Khan and General Burrows',
    background: 'Ayub Khan advanced from Herat toward Kandahar. A brigade was sent to stop him.',
    tactics:
      'A much larger Afghan army broke the brigade. Part of the 66th Regiment made a last stand in a walled garden.',
    strengths:
      'A regimental museum estimates 12,000 regular Afghan troops, 30 guns and some 20,000 irregulars.',
    outcome: 'Ayub Khan won. The survivors fell back to Kandahar, which he then besieged.',
    impact: 'A relief force defeated him outside Kandahar on 1 September 1880.',
    caveat:
      'Most of the brigade’s cavalry and infantry regiments were Indian. The best-known memorials focus on one British regiment.',
    sources: [
      ['National Army Museum · Second Afghan War', 'https://www.nam.ac.uk/explore/second-afghan-war'],
      [
        'National Army Museum · The last stand at Maiwand',
        'https://collection.nam.ac.uk/detail.php?acc=1961-12-560-1',
      ],
      [
        'The Wardrobe · 66th (Berkshire) Regiment',
        'https://www.thewardrobe.org.uk/research/history-regiments/66th-berkshire-regiment-1756-1881',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Anglo-Manipur War · Khongjom',
    year: 1891,
    date: 'April 1891 · commemorated 23 April',
    location: 'Khongjom, Thoubal district, Manipur',
    pos: [94.03, 24.56],
    confidence: 'Battle locality near Khebaching. The memorial anchors remembrance.',
    parties: 'Kingdom of Manipur and British Indian forces',
    leaders: 'Paona Brajabashi and Chongtha Mia led the Manipuri contingent opposing the Tamu column.',
    background:
      'A British attempt to arrest Tikendrajit at Kangla led to fighting and the deaths of five officials. British forces advanced on Manipur from three directions.',
    tactics:
      'Manipuri defenders confronted the column advancing from Tamu near Khongjom. The state account emphasises the disparity in firepower.',
    strengths:
      'Manipur Today describes about 400 reinforcements sent under Paona and Chongtha. This estimate covers only one front.',
    outcome: 'The British won at Khongjom, where Paona died. They subsequently occupied Kangla in Imphal.',
    impact:
      'The war curtailed Manipur’s autonomy. Tikendrajit and Thangal were executed in August. Khongjom Day commemorates the resistance.',
    caveat:
      'The date reflects the official commemoration. The arrow traces only the eastern campaign and omits the Cachar and Kohima columns.',
    route: [
      [94.3, 24.22],
      [94.03, 24.56],
      [93.94, 24.81],
    ],
    routeNote:
      'Eastern column from Tamu to Khongjom, followed by the occupation of Kangla. Schematic campaign milestones.',
    sources: [
      [
        'Manipur Today · Khongjom Day issue, April 2025',
        'https://dipr.mn.gov.in/NewsFiles/CE_24Apr25_1143_April%202025-compressed.pdf#page=16',
      ],
      [
        'Census of India · Imphal East district history',
        'https://censusindia.gov.in/nada/index.php/catalog/848/download/36260/DH_2011_1407_PART_A_DCHB_IMPHAL_EAST.pdf#page=20',
      ],
      ['Manipur Tourism · Khongjom War Memorial', 'https://manipurtourism.gov.in/historical-site/'],
    ],
  },
  {
    kind: 'campaign',
    name: 'World War I · Jodhpur Lancers mobilise',
    year: 1914,
    date: 'August – October 1914',
    location: 'Jodhpur, Rajasthan, to Bombay, now Mumbai',
    pos: [73.02, 26.29],
    confidence: 'Named departure points from a regimental account.',
    parties: 'Jodhpur State cavalry joining British imperial forces in France',
    leaders: 'Sir Partap Singh, regent of Jodhpur',
    background:
      'After Britain entered the First World War, the government of India accepted Jodhpur’s offer to send cavalry overseas.',
    tactics:
      'Two regiments were combined for deployment. The Lancers travelled by rail towards Sabarmati before boarding a ship at Bombay.',
    outcome:
      'The regiment reached Marseille in October and joined the Secunderabad Cavalry Brigade in France.',
    impact:
      'The deployment connected western Indian princely forces to a European war. Accounts describe the difficulties soldiers and horses faced in unfamiliar conditions.',
    caveat:
      'This is one unit’s mobilisation. Indian soldiers and labourers served in many other formations and theatres.',
    route: [
      [73.02, 26.29],
      [72.58, 23.08],
      [72.84, 18.95],
    ],
    routeNote:
      'Jodhpur, Sabarmati and Bombay are documented stages. The line omits the sea voyage to Marseille.',
    sources: [
      ['IGNCA · Jodhpur’s wartime mobilisation', 'https://ignca.gov.in/Asi_data/9889.pdf#page=71'],
      [
        'Regimental account · The Jodhpur Sardar Rissala in the Great War',
        'https://gsl.lbsnaa.gov.in/opac-tmpl/bootstrap/Books/108125.pdf#page=117',
      ],
    ],
  },
  {
    name: 'World War I · Bombardment of Madras',
    year: 1914,
    date: '22 September 1914',
    location: 'Madras harbour, present-day Chennai',
    pos: [80.29, 13.09],
    confidence: 'Harbour district. The ship’s exact position is not plotted.',
    parties: 'German cruiser SMS Emden and the British Indian port of Madras',
    leaders: 'Captain Karl von Müller commanded the cruiser.',
    background:
      'The First World War reached the Coromandel Coast when a German commerce raider appeared off Madras during Navaratri.',
    tactics: 'The cruiser illuminated oil storage tanks and fired on the harbour before withdrawing.',
    outcome: 'Several tanks were hit, destroying large quantities of fuel.',
    impact:
      'Shells damaged commercial goods at the Customs House. Fragments also struck civilian buildings including the High Court and General Hospital.',
    caveat:
      'The Chennai Customs account documents damage ashore. It does not settle every detail of the naval encounter.',
    sources: [
      [
        'Chennai Customs · Sunkam, the harbour raid',
        'https://chennaicustoms.gov.in/wp-content/uploads/2021/12/Sunkam-The-Heritage-of-Chennai-Customs.pdf#page=117',
      ],
    ],
  },
  {
    kind: 'context',
    name: 'World War I · Indian Corps at Neuve Chapelle',
    year: 1915,
    date: '10–13 March 1915',
    location: 'India Gate, New Delhi · memorial reference',
    pos: [77.23, 28.613],
    confidence:
      'The battle was fought in northern France, outside this map. The marker is a memorial in India.',
    parties: 'Indian Corps and British troops against the German army',
    leaders: 'The Indian Corps served under British command.',
    background:
      'The National Army Museum puts the number of Indians who served at around 1.3 million. Indian divisions reached France in 1914.',
    tactics:
      'The Indian Corps attacked as a single formation for the first time and supplied about half of the assaulting force.',
    strengths:
      'The Commonwealth War Graves Commission gives about 4,200 casualties for the Indian Corps in the battle.',
    outcome: 'The village was taken. The wider offensive stalled.',
    impact:
      'Most Indian infantry left France later in 1915. By 1918 the largest Indian force was in Mesopotamia, with major contingents in Palestine.',
    caveat:
      'Museums give different shares for the attacking force and different wartime totals. Labourers and other followers are often counted separately.',
    sources: [
      [
        'National Army Museum · The Commonwealth and the First World War',
        'https://www.nam.ac.uk/explore/commonwealth-and-first-world-war',
      ],
      [
        'CWGC · Neuve-Chapelle Memorial',
        'https://www.cwgc.org/visit-us/find-cemeteries-memorials/cemetery-details/144000/neuve-chapelle-memorial/',
      ],
      [
        'Imperial War Museums · India and the First World War',
        'https://www.iwm.org.uk/history/first-world-war/participation/india',
      ],
    ],
  },
  {
    name: 'Third Anglo-Afghan War · Khyber',
    year: 1919,
    date: '3 May – 8 August 1919',
    location: 'Landi Kotal, Khyber Pass · present-day Pakistan',
    pos: [71.15, 34.1],
    confidence: 'Known garrison town. The marker represents the Khyber sector.',
    parties: 'Afghanistan against British India',
    leaders: 'Amanullah Khan for Afghanistan',
    background:
      'Amanullah sought control of Afghanistan’s own foreign affairs. Afghan troops crossed the frontier and occupied Bagh near the western end of the pass.',
    tactics: 'A British and Indian division from Peshawar drove them back and occupied Dakka on 13 May.',
    outcome:
      'Fighting between the armies lasted about a month. The Treaty of Rawalpindi followed on 8 August 1919.',
    impact:
      'The treaty recognized Afghanistan’s right to conduct its own foreign affairs. Unrest in Waziristan continued.',
    caveat:
      'Each side could claim success. Britain held the field while Afghanistan gained its main political aim.',
    sources: [
      [
        'National Army Museum · Third Afghan War',
        'https://www.nam.ac.uk/explore/third-afghan-war-and-revolt-waziristan',
      ],
      [
        'National Army Museum · The peace negotiations',
        'https://collection.nam.ac.uk/detail.php?acc=2008-07-3-66',
      ],
    ],
  },
  {
    kind: 'context',
    name: 'World War II · Indian divisions overseas',
    year: 1941,
    date: '1939–1945 · Keren, February – March 1941',
    location: 'New Delhi · memorial reference',
    pos: [77.15, 28.61],
    confidence: 'The campaigns were fought outside this map. The marker is a locator in India.',
    parties: 'Indian Army formations with Commonwealth and Allied forces against the Axis powers',
    leaders: 'Many commands across Africa, the Middle East, Italy and Southeast Asia',
    background: 'The Indian Army grew into one of the largest volunteer forces of the war.',
    tactics:
      'At Keren in Eritrea, the 4th and 5th Indian Divisions fought for two months in steep mountain country.',
    strengths:
      'The Commonwealth War Graves Commission gives a peak strength of 2.5 million. Other institutions count differently.',
    outcome: 'Italian resistance at Keren ended in late March 1941.',
    impact:
      'Indian divisions went on to North Africa, Italy, including Monte Cassino, and Burma. The atlas records Imphal, Kohima and the Indian National Army separately.',
    caveat:
      'One marker cannot represent service on several continents. Motives for enlisting varied, and other Indians opposed the war or fought against Britain.',
    sources: [
      [
        'CWGC · Indian forces in the World Wars',
        'https://www.cwgc.org/our-work/news/cwgc-marks-india-s-republic-day/',
      ],
      [
        'Imperial War Museums · Account of Keren',
        'https://www.iwm.org.uk/collections/item/object/1030009883',
      ],
      [
        'CWGC · Commemorating Indian Army personnel',
        'https://www.cwgc.org/our-work/blog/courage-sacrifice-honour-cemeteries-memorials-commemorating-indian-army-personnel/',
      ],
    ],
  },
  {
    name: 'Battle of Imphal',
    year: 1944,
    date: 'March – July 1944',
    location: 'Imphal valley and surrounding hills, Manipur',
    pos: [93.94, 24.81],
    confidence: 'Campaign area. The marker represents the valley centre.',
    parties:
      'Allied forces including British Indian divisions against the Japanese Fifteenth Army and Indian National Army',
    leaders: 'Geoffrey Scoones, William Slim and Renya Mutaguchi',
    background:
      'Japanese commanders sought the Allied base and stores at Imphal before an anticipated Allied return to Burma, now Myanmar.',
    tactics:
      'The road north was cut. Allied aircraft supplied the encircled garrison and brought in additional troops while fighting spread around the valley.',
    outcome:
      'Forces coming from Kohima linked up with IV Corps on 22 June. The Japanese offensive collapsed amid supply shortages and monsoon conditions.',
    impact:
      'The Allies could prepare a return to Burma. In Manipur, survivors’ accounts of the Japan Laan preserve the experiences of families living through the fighting.',
    caveat:
      'Dates cover the wider campaign. The period of encirclement was shorter. People from the subcontinent served on opposing sides.',
    route: [
      [93.73, 25.91],
      [94.11, 25.67],
      [93.94, 24.81],
    ],
    routeNote:
      'Allied relief corridor from Dimapur via Kohima towards Imphal. Connecting lines omit the mountain road’s bends.',
    sources: [
      burma,
      [
        'INTACH · Yaiphaba Meetei Kangjam’s oral histories',
        'https://intangibleheritage.intach.org/forgotten-voices-of-the-japan-laan/',
      ],
      [
        'UK National Archives · Women’s wartime experiences in India',
        'https://www.nationalarchives.gov.uk/explore-the-collection/stories/home-front-india/',
      ],
    ],
  },
  {
    name: 'Battle of Kohima',
    year: 1944,
    date: 'April – June 1944',
    location: 'Kohima ridge and adjoining villages, Nagaland',
    pos: [94.11, 25.67],
    confidence: 'Known ridge and town. The action extended into surrounding hills.',
    parties: 'British and Indian troops with local support against the Japanese 31st Division',
    leaders: 'Hugh Richards, Montagu Stopford and Kotoku Sato',
    background:
      'Japanese forces sought to block relief from Dimapur to Imphal. Kohima stood along the supply road.',
    tactics:
      'The defenders held a small perimeter on Garrison Hill. In one sector the opposing positions lay on either side of a tennis court.',
    strengths:
      'The National Army Museum estimates a garrison of 2,500, including noncombatants, against approximately 15,000 Japanese troops.',
    outcome:
      'Relief forces reached the ridge on 18 April. Fighting continued as the road to Imphal was reopened.',
    impact:
      'Fighting destroyed hill settlements. Naga residents carried supplies and casualties, guided troops and served in uniform. Many civilians faced violence.',
    caveat:
      'The April siege was one phase of a longer battle. Experiences and allegiances differed across communities and households.',
    route: [
      [93.73, 25.91],
      [94.11, 25.67],
    ],
    routeNote:
      'Allied relief from Dimapur to Kohima in April. The map links the railhead and the town schematically.',
    sources: [
      burma,
      [
        'University of Hawai‘i Press · Combat in Indigenous Homelands',
        'https://manifold.uhpress.hawaii.edu/read/war-at-the-margins/section/778df0d8-ef41-41b0-8121-a68b34c46848',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Indian National Army at Moirang',
    year: 1944,
    date: '14 April 1944',
    location: 'Moirang, Manipur',
    pos: [93.77, 24.5],
    confidence: 'Town identified. The marker denotes a campaign milestone.',
    parties: 'Indian National Army (Azad Hind Fauj) in the Japanese-led campaign against British rule',
    leaders: 'Colonel Shaukat Malik, serving under Subhas Chandra Bose',
    background:
      'The Indian National Army joined Japan’s offensive into Manipur in pursuit of Indian independence from British rule.',
    tactics:
      'An INA contingent reached Moirang near Loktak Lake. The recorded event here is a flag raising during the campaign.',
    outcome: 'The INA raised its flag at Moirang on 14 April. The wider offensive failed later that year.',
    impact:
      'The INA complex and museum preserve documents and objects connected with this episode in Manipur’s wartime history.',
    caveat:
      'The recorded flag raising does not establish a durable transfer of sovereignty or the boundaries of territory under INA control.',
    sources: [
      ['Manipur Tourism · Moirang and the INA Museum', 'https://manipurtourism.gov.in/historical-site/'],
      [
        'Press Information Bureau · Flag raising in April 1944',
        'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1900407&lang=2&reg=48',
      ],
      [
        'Press Information Bureau · Shaukat Malik and Moirang',
        'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1550143&lang=2&reg=48',
      ],
      burma,
    ],
  },
  {
    kind: 'context',
    name: 'Independence and Partition',
    year: 1947,
    date: 'August 1947 · historical context',
    location: 'Punjab and Bengal · Amritsar reference',
    pos: [74.87, 31.63],
    confidence: 'One city represents a much wider region. No migration routes are inferred.',
    parties:
      'The departing British administration, India and Pakistan, and communities divided by the new frontiers',
    leaders: 'A political transition involving multiple governments and local actors.',
    background:
      'Independence from British rule came with Partition. New borders divided Punjab and Bengal, cutting across family ties and economic networks.',
    tactics:
      'The transfer of power and division of territory were political processes. Armed violence also spread across communities.',
    outcome: 'India and Pakistan became independent. Millions of people crossed borders in both directions.',
    impact:
      'Killings, forced migration and loss of homes fractured communities. Many who expected to return found their displacement permanent.',
    caveat:
      'This is a historical context record. Aggregate estimates vary and regional experiences differed, particularly between Punjab and Bengal.',
    sources: [
      [
        'Stanford Libraries · The 1947 Partition of South Asia',
        'https://guides.library.stanford.edu/1947Partition',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Indo-Pakistani War of 1947–48',
    year: 1947,
    end: 1948,
    date: 'October 1947 – January 1949 ceasefire',
    location: 'Srinagar, Kashmir Valley',
    pos: [74.8, 34.08],
    confidence: 'Representative city for one theatre. No sovereignty claim or ceasefire line is drawn.',
    parties: 'Forces of Jammu and Kashmir, India, armed groups from Pakistan’s frontier and Pakistani forces',
    leaders: 'Maharaja Hari Singh and Lieutenant Colonel Dewan Ranjit Rai feature in the opening phase.',
    background:
      'As armed groups moved towards Srinagar, the Maharaja sought military help from India. India accepted his accession. Pakistan contested it.',
    tactics:
      'On 27 October, India flew troops to Srinagar. The fighting spread to several parts of the former princely state.',
    outcome: 'A ceasefire took effect in January 1949. UN military observers arrived that month.',
    impact:
      'The fighting left territory administered separately by India and Pakistan. The political dispute continued after the ceasefire.',
    caveat:
      'The parties contest the circumstances and implications of accession. This marker illustrates the opening phase of a much wider war.',
    sources: [
      [
        'UN Peacekeeping · Background to the dispute',
        'https://peacekeeping.un.org/sites/default/files/past/unipombackgr.html',
      ],
      ['United Nations · UNMOGIP', 'https://peacekeeping.un.org/en/factsheet/unmogip'],
      ['Government of India · Accession exhibit', integration],
      ['Indian military history · D. R. Rai', indianHistory + '#page=290'],
    ],
  },
  {
    kind: 'context',
    name: 'Junagadh accession dispute',
    year: 1947,
    end: 1948,
    date: '1947 – February 1948 · political transition',
    location: 'Junagadh, Gujarat',
    pos: [70.46, 21.52],
    confidence: 'Former capital. The extent of the princely state is not drawn.',
    parties: 'The princely government of Junagadh, India and Pakistan',
    leaders: 'Nawab Mahabat Khan III and Indian minister Vallabhbhai Patel',
    background:
      'The Nawab chose accession to Pakistan. India challenged the choice and a political crisis followed in Kathiawar.',
    tactics:
      'The state administration sought Indian intervention. India took over administration in November 1947 and conducted a plebiscite in February 1948.',
    outcome: 'The reported vote overwhelmingly favoured India.',
    impact:
      'Indian administration continued. The episode illustrates how princely decisions, geography and claims of popular consent came into conflict.',
    caveat:
      'This entry covers a political and administrative process. The official Indian exhibition presents India’s perspective on the dispute.',
    sources: [['Government of India · Junagadh exhibition, hosted by JNU', integration + '#page=27']],
  },
  {
    kind: 'campaign',
    name: 'Hyderabad · Operation Polo',
    year: 1948,
    date: '13–17 September 1948',
    location: 'Former princely state of Hyderabad, Deccan',
    pos: [78.47, 17.38],
    confidence: 'Capital marker for a campaign across a much larger state.',
    parties: 'Indian Union, the Nizam’s state forces and Razakar militia',
    leaders: 'Nizam Mir Osman Ali Khan and Major General J. N. Chaudhuri',
    background:
      'The Nizam sought to retain autonomy after British rule ended. A standstill agreement left the question of integration unresolved amid political violence.',
    tactics:
      'Negotiations gave way to an Indian Army operation, described by the Indian government as a police action.',
    outcome:
      'The Nizam surrendered on 17 September. A military governor assumed administration and Hyderabad joined the Indian Union.',
    impact:
      'Muslim civilians suffered reprisals and killings during the aftermath. The Telangana struggle also continued beyond the surrender.',
    caveat:
      'Official integration accounts and testimony about communal violence illuminate different aspects of the transition. Casualty estimates are contested.',
    sources: [
      ['Government of India · Hyderabad exhibition, hosted by JNU', integration],
      [
        'Supreme Court of India · Historical background',
        'https://webapi.sci.gov.in/supremecourt/2012/15716/15716_2012_41_1501_33183_Judgement_07-Feb-2022.pdf#page=5',
      ],
      [
        'Tufts University · The Meaning of Muslim Identity in Princely Hyderabad',
        'https://dl.tufts.edu/downloads/ns064j77p#page=26',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Goa · Operation Vijay',
    year: 1961,
    date: '18–19 December 1961',
    location: 'Panaji, Goa',
    pos: [73.83, 15.5],
    confidence: 'Capital marker. The operation also concerned Daman and Diu.',
    parties: 'India and the Portuguese colonial administration',
    leaders: 'Manuel António Vassalo e Silva, Portuguese governor-general, signed the surrender.',
    background:
      'Goa remained under Portuguese colonial rule after 1947. Local resistance and diplomatic pressure preceded India’s armed intervention.',
    tactics: 'Indian ground, naval and air forces took part in a short joint operation.',
    outcome:
      'The Portuguese governor-general surrendered on 19 December, ending Portuguese rule in Goa, Daman and Diu.',
    impact:
      'India took over administration. Diplomatic recognition followed years later when India and Portugal signed a treaty in December 1974.',
    caveat:
      'Goa was a Portuguese colony. The process differed from accession by princely states. India later reused the operation name in Kargil.',
    sources: [
      [
        'Government of Goa · Six decades of liberation',
        'https://www.goa.gov.in/wp-content/uploads/2020/12/CELEBRATING-SIX-GLORIOUS-DECADES-OF-GOA%E2%80%99S-LIBERATION-1.pdf#page=1',
      ],
      [
        'Indian Navy · The Naval Journey of India',
        'https://indiannavy.gov.in/sites/default/themes/indiannavy/images/pdf/The%20Naval%20Journey%20of%20India_Book%202_7%20in%20x%209.5%20in.pdf#page=10',
      ],
      [
        'Ministry of External Affairs · India and Portugal',
        'https://www.mea.gov.in/Portal/ForeignRelation/PortugalBilateralBrief23November2022.pdf#page=1',
      ],
    ],
  },
  {
    name: 'Sino-Indian War · Battle of Walong',
    year: 1962,
    date: 'October – 16 November 1962',
    location: 'Walong, Lohit valley, Arunachal Pradesh',
    pos: [97.02, 28.13],
    confidence: 'Valley locality. No border alignment is inferred.',
    parties: 'Indian Army and Assam Rifles against China’s People’s Liberation Army',
    leaders: 'Brigadier Rawlley of India’s 11 Brigade took command locally in late October.',
    background:
      'Walong, then in the North-East Frontier Agency, became one focus of the 1962 border war. Fighting also took place far to the west.',
    tactics:
      'Infantry fought in mountainous terrain. India flew reinforcements into the area before both sides launched new attacks in November.',
    outcome: 'Chinese forces overcame Indian resistance in the valley in November.',
    impact:
      'Indian forces returned after the Chinese withdrawal. A memorial near the airstrip commemorates those killed.',
    caveat:
      'These are Indian institutional accounts. They do not settle competing territorial claims or provide independently verified loss figures.',
    sources: [
      [
        'Census of India · Anjaw district handbook',
        'https://censusindia.gov.in/nada/index.php/catalog/162/download/298/DH_2011_1216_PART_A_DCHB_ANJAW.pdf#page=9',
      ],
      ['Indian military history · The attack on Walong', indianHistory + '#page=22'],
    ],
  },
  {
    name: 'Sino-Indian War · Rezang La',
    year: 1962,
    date: '18 November 1962',
    location: 'Near Chushul, Ladakh',
    pos: [78.86, 33.42],
    confidence: 'High pass southeast of Chushul. Approximate marker.',
    parties: 'C Company, 13th Battalion, Kumaon Regiment, against Chinese forces',
    leaders: 'Major Shaitan Singh commanded the company.',
    background: 'The company held a pass covering the approach to Chushul and its airfield.',
    tactics: 'The company defended high ground on the approach to Chushul.',
    strengths:
      'The Indian Army’s memorial page records 114 killed from a company of 123. Another Army notice gives 120.',
    outcome: 'The position was overrun. A ceasefire followed a few days later.',
    impact:
      'Shaitan Singh was awarded the Param Vir Chakra after his death. A renovated memorial was dedicated at Chushul in 2021.',
    caveat:
      'Indian official totals differ slightly. Claims about Chinese losses at this pass have not been independently confirmed and are omitted.',
    sources: [
      [
        'National War Memorial · Major Shaitan Singh',
        'https://nationalwarmemorial.gov.in/param-yoddhas/details/12',
      ],
      ['Gallantry Awards · Param Vir Chakra record', 'https://gallantryawards.gov.in/awardee/1057'],
      ['PIB · Rezang La Memorial', 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1772992'],
    ],
  },
  {
    name: 'Indo-Pakistani War · Asal Uttar',
    year: 1965,
    date: '8–10 September 1965',
    location: 'Asal Uttar near Khem Karan, Punjab',
    pos: [74.6, 31.18],
    confidence: 'Approximate village area. Represents a sector of the war.',
    parties: 'Indian and Pakistani armies',
    leaders:
      'India’s 4 Division and Pakistan’s 1st Armoured Division were principal formations. Abdul Hamid served with 4 Grenadiers.',
    background:
      'During the September war, Pakistani forces entered Khem Karan. Indian troops regrouped around Asal Uttar.',
    tactics:
      'The armoured battle brought tanks, artillery and infantry into close contact across agricultural land. Waterlogged ground hindered movement.',
    outcome: 'Indian forces stopped the Pakistani armoured advance in this sector.',
    impact:
      'The fighting left losses on both sides. A local success did not settle control of every nearby town or decide the war as a whole.',
    caveat:
      'Indian commemorative accounts differ in how they total damaged, destroyed and captured vehicles. The map omits equipment totals.',
    sources: [
      ['Indian military history · Khem Karan sector', indianHistory],
      [
        'National War Memorial of India · Asal Uttar',
        'https://nationalwarmemorial.gov.in/war-depictions/details/4',
      ],
    ],
  },
  {
    name: 'Nathu La and Cho La clashes',
    year: 1967,
    date: '11–14 September and 1 October 1967',
    location: 'Nathu La, Sikkim',
    pos: [88.83, 27.39],
    confidence: 'Known mountain pass. Cho La lies a short distance to the northwest.',
    parties: 'Indian and Chinese forces',
    leaders: 'Local commanders on both sides',
    background:
      'Sikkim was an Indian protectorate at the time. Tension over work along the ridge at Nathu La grew from August.',
    tactics:
      'Firing continued at Nathu La from 11 to 14 September. A separate clash followed at Cho La on 1 October.',
    strengths: 'A reply to the Lok Sabha gave Indian losses at the two passes as 88 killed and 163 wounded.',
    outcome: 'Firing stopped at both passes, and the clashes did not widen.',
    impact:
      'United States records show that officials watched closely for escalation and for signs of how Indian forces had changed since 1962.',
    caveat:
      'China blamed India for the fighting and published different losses. Estimates of Chinese casualties are disputed and are omitted here.',
    sources: [
      [
        'Brookings · The 1967 Sikkim skirmishes in US records',
        'https://www.brookings.edu/articles/how-the-u-s-viewed-the-1967-sikkim-skirmishes-between-india-and-china/',
      ],
      [
        'Lok Sabha · Reply of 14 November 1967',
        'https://eparlib.nic.in/bitstream/123456789/933726/1/04_III_14-11-1967_p20_p21_s4.pdf',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Indo-Pakistani War · Surrender at Dhaka',
    year: 1971,
    date: '16 December 1971',
    location: 'Former Ramna Racecourse, Dhaka, Bangladesh',
    pos: [90.4, 23.73],
    confidence: 'Surrender site identified. Represents the eastern theatre.',
    parties: 'Bangladesh’s Mukti Bahini and Indian forces against Pakistan’s Eastern Command',
    leaders: 'Jagjit Singh Aurora, A. K. Khandaker and A. A. K. Niazi',
    background:
      'Bangladesh’s liberation war began in March. In December the conflict widened into open war between India and Pakistan.',
    tactics:
      'After months of guerrilla resistance, joint forces advanced towards Dhaka. The eastern command of Pakistan’s army agreed to surrender.',
    outcome:
      'Niazi and Aurora signed the instrument of surrender at the racecourse. Khandaker represented the Bangladesh forces.',
    impact:
      'The surrender secured Bangladesh’s independence. UNHCR estimates about ten million refugees had fled to India during the war.',
    caveat:
      'This event marks the end of the eastern campaign. The displacement estimate covers the entire war, not Dhaka alone.',
    sources: [
      [
        'Asiatic Society of Bangladesh · War of Liberation',
        'https://en.banglapedia.org/index.php?title=War_of_Liberation,_The',
      ],
      [
        'UNHCR · The State of the World’s Refugees 2000',
        'https://www.unhcr.org/in/sites/en-in/files/legacy-pdf/3ebf9bb87.pdf#page=6',
      ],
    ],
  },
  {
    kind: 'context',
    name: 'Simla Agreement and the Line of Control',
    year: 1972,
    date: '2 July 1972 · in force from 4 August 1972',
    location: 'Shimla, Himachal Pradesh',
    pos: [77.17, 31.1],
    confidence: 'The city where the agreement was signed. The line itself lies in Jammu and Kashmir.',
    parties: 'Governments of India and Pakistan',
    leaders: 'Indira Gandhi and Zulfikar Ali Bhutto',
    background: 'The two governments met after the war of 1971.',
    tactics:
      'A negotiated agreement on bilateral relations, withdrawal of forces and the line in Jammu and Kashmir.',
    outcome:
      'Both sides agreed to respect the line of control resulting from the ceasefire of 17 December 1971, without prejudice to the recognized position of either side.',
    impact:
      'Military officials then delineated the line on maps. India’s government told the Rajya Sabha in November 1972 that 19 maps covered its full length.',
    caveat:
      'The agreement did not settle the wider dispute. This atlas does not draw the Line of Control or judge competing claims.',
    sources: [
      [
        'UN Peacemaker · Text of the agreement',
        'https://peacemaker.un.org/sites/default/files/document/files/2024/05/in20pk720702simla20agreement.pdf',
      ],
      ['Stimson Center · Simla Agreement', 'https://www.stimson.org/1972/simla-agreement/'],
      [
        'Rajya Sabha · Debate of 14 November 1972',
        'https://rsdebate.nic.in/bitstream/123456789/462606/1/PD_82_14111972_2_p140_p164_7.pdf',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Siachen · Operation Meghdoot',
    year: 1984,
    date: '13 April 1984 · opening phase',
    location: 'Siachen Glacier region, Karakoram',
    pos: [77, 35.5],
    confidence: 'Broad glacier region. No unit positions, access routes or border lines shown.',
    parties: 'India and Pakistan',
    leaders: 'The Indian Army and Air Force carried out the initial operation.',
    background:
      'Competing Indian and Pakistani claims in the glaciated Karakoram led to a contest over physical presence in the region.',
    tactics:
      'India used air transport to establish troops at high altitude, where extreme weather made ground travel and supply difficult.',
    outcome: 'India established a military presence on the heights around Siachen.',
    impact:
      'The deployment became a prolonged high-altitude commitment. Cold, altitude and isolation imposed risks even outside combat.',
    caveat:
      'The date marks India’s initial operation. Indian official histories express one party’s position on a disputed area.',
    sources: [
      [
        'Press Information Bureau · Meghdoot retrospective',
        'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2017834&lang=2&reg=48',
      ],
      [
        'President of India · Siachen retrospective',
        'https://www.presidentofindia.gov.in/press_releases/president-india-visits-siachen-base-camp-and-interacts-troops',
      ],
    ],
  },
  {
    name: 'Punjab conflict · Operation Blue Star',
    year: 1984,
    date: 'June 1984',
    location: 'Harmandir Sahib complex, Amritsar, Punjab',
    pos: [74.88, 31.62],
    confidence: 'Religious complex identified. No positions inside it are reconstructed.',
    parties: 'Indian Army and armed Sikh militants in the complex',
    leaders:
      'Prime Minister Indira Gandhi authorised the operation. Jarnail Singh Bhindranwale led a militant group at the site.',
    background:
      'Political negotiations over demands for autonomy unfolded alongside growing violence in Punjab. Armed groups had established themselves in the Golden Temple complex.',
    tactics:
      'The army entered the complex to remove armed occupants. Pilgrims were present during the fighting.',
    outcome: 'The army took control and Bhindranwale died. Soldiers, militants and civilians were killed.',
    impact:
      'The assault on a sacred site deepened grievances. After Gandhi’s assassination in October, mobs murdered Sikhs in Delhi and other cities.',
    caveat:
      'Civilian deaths, the timing and the use of force remain contested. Armed organisations represented only a fraction of the wider Sikh community.',
    sources: [
      [
        'Human Rights Watch · Background to the Punjab conflict',
        'https://www.hrw.org/reports/India0594.pdf#page=18',
      ],
      [
        'National Defense University · Review of Operation Blue Star',
        'https://ndupress.ndu.edu/Portals/68/Documents/Books/CTBSP-Exports/Policing-and-COIN.pdf?ver=2017-06-16-110554-390#page=18',
      ],
    ],
  },
  {
    kind: 'context',
    name: 'Assam Accord',
    year: 1985,
    date: '15 August 1985 · negotiated settlement',
    location: 'Assam · Guwahati reference',
    pos: [91.75, 26.18],
    confidence: 'The city represents the affected region, not the signing venue.',
    parties:
      'Government of India, Government of Assam, All Assam Students’ Union (AASU) and All Assam Gana Sangram Parishad',
    leaders: 'Student and civic organizations led the movement that preceded the accord.',
    background:
      'A mass movement from 1979 demanded action on migration into the state and on the electoral rolls.',
    tactics:
      'A memorandum set 1 January 1966 as the base date for detection and deletion from the rolls. It treated arrivals on or after 25 March 1971 separately.',
    outcome: 'The parties signed on 15 August 1985.',
    impact:
      'Clause 6 promised safeguards for the culture, language and heritage of the Assamese people. Its implementation is still debated.',
    caveat:
      'The accord affected communities in different ways, and people suffered serious violence during the preceding years. This entry does not summarize those events.',
    sources: [
      [
        'Government of Assam · The Assam Accord',
        'https://assamaccord.assam.gov.in/portlets/the-assam-accord',
      ],
      [
        'UN Peacemaker · Text of the accord',
        'https://peacemaker.un.org/sites/default/files/document/files/2024/05/in850815assam20accord.pdf',
      ],
    ],
  },
  {
    kind: 'context',
    name: 'Mizoram Peace Accord',
    year: 1986,
    date: '30 June 1986 · negotiated settlement',
    location: 'Mizoram · Aizawl reference',
    pos: [92.72, 23.73],
    confidence: 'The capital represents the affected region, not the signing venue.',
    parties: 'Government of India, Government of Mizoram and Mizo National Front (MNF)',
    leaders: 'Laldenga led the Mizo National Front.',
    background:
      'An independence movement and armed insurgency had shaped life in the Mizo Hills from the 1960s. Mizoram became a union territory in 1972.',
    tactics:
      'A negotiated settlement provided for statehood subject to its terms. The MNF entered electoral politics.',
    outcome: 'Mizoram attained statehood on 20 February 1987.',
    impact:
      'The accord opened a route to political participation for former insurgents. The MNF won the 1987 state election.',
    caveat:
      'The accord concerned a particular conflict in Mizoram. Other movements in the Northeast developed under different conditions.',
    sources: [
      [
        'Mizoram · Remna Ni commemoration report',
        'https://gad.mizoram.gov.in/uploads/attachments/2023/08/ce7cd4c568d793cef3e4410ec21ae79e/pages-269-report-of-remna-ni-2023.pdf#page=14',
      ],
      [
        'Mizoram · Human Development Report',
        'https://planning.mizoram.gov.in/uploads/attachments/244f729760c17efbd8d6fe279e6fa08c/mizoram-human-development-report-2013.pdf#page=48',
      ],
      [
        'Mizoram Chief Electoral Officer · Political history',
        'https://ceo.mizoram.gov.in/storage/Statistical-Report/Mizoram%20Votes%202023%20%20FINAL.pdf#page=37',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Indian Peace Keeping Force in Sri Lanka',
    year: 1987,
    end: 1990,
    date: '1987–1990',
    location: 'Jaffna Peninsula, northern Sri Lanka',
    pos: [80.01, 9.67],
    confidence: 'Regional anchor for Operation Pawan and the wider intervention.',
    parties: 'Indian Peace Keeping Force (IPKF) and Liberation Tigers of Tamil Eelam (LTTE)',
    leaders: 'Rajiv Gandhi and J. R. Jayewardene signed the Indo-Sri Lanka Accord.',
    background:
      'The 1987 accord sought a ceasefire and disarmament during Sri Lanka’s civil war. Indian troops deployed under the agreement.',
    tactics:
      'The attempted disarmament gave way to open conflict with the LTTE. Operation Pawan brought fighting to Jaffna.',
    outcome:
      'The IPKF took control of Jaffna. The LTTE continued fighting and Indian forces withdrew in 1990.',
    impact:
      'The civil war continued. Rights groups recorded reports of disappearances during the period of IPKF responsibility in the north.',
    caveat:
      'The original peacekeeping mandate and the later fighting are distinct phases. Responsibility for individual disappearances requires case-specific evidence.',
    sources: [
      [
        'United Nations Peacemaker · Indo-Lanka Accord',
        'https://peacemaker.un.org/sites/default/files/document/files/2024/05/in20lk870729indo-lanka20accord.pdf',
      ],
      [
        'Modern War Institute · The Taming of the Tigers',
        'https://mwi.westpoint.edu/wp-content/uploads/2020/04/The-Taming-of-the-Tigers_April-2020.pdf#page=11',
      ],
      [
        'Human Rights Watch · Recurring Nightmare',
        'https://www.hrw.org/report/2008/03/05/recurring-nightmare/state-responsibility-disappearances-and-abductions-sri-lanka',
      ],
    ],
  },
  {
    kind: 'context',
    name: 'Naga ceasefire and peace talks',
    year: 1997,
    date: 'From 1 August 1997',
    location: 'Nagaland · Dimapur reference',
    pos: [93.73, 25.91],
    confidence: 'The city represents the region. Talks have taken place in several cities and countries.',
    parties: 'Government of India and the National Socialist Council of Nagaland (Isak-Muivah), NSCN(IM)',
    leaders: 'Successive government interlocutors and the leadership of NSCN(IM)',
    background:
      'Naga political demands and armed conflict date from the years around independence. Earlier agreements had left parts of the movement outside.',
    tactics:
      'A ceasefire opened a political dialogue. It was renewed regularly and became open-ended after 2007.',
    outcome:
      'The ceasefire took effect on 1 August 1997. The government and NSCN(IM) signed a framework agreement on 3 August 2015.',
    impact: 'The dialogue continued through successive governments.',
    caveat:
      'The government had not published the framework agreement when these sources were written, and a final settlement was still under discussion. Several Naga groups hold separate arrangements.',
    sources: [
      [
        'PIB · Government statement on the ceasefire',
        'https://www.pib.gov.in/newsite/PrintRelease.aspx?relid=126947&reg=48&lang=2',
      ],
      [
        'Ministry of Home Affairs · Peace process in the Northeast',
        'https://www.mha.gov.in/sites/default/files/2024-01/NE_MajorInitiativesPeaceProcess_22012024.pdf',
      ],
      [
        'SATP Faultlines · Peace processes in the Northeast',
        'https://www.satp.org/Docs/Faultline/26_Peace%20Process%20in%20India%E2%80%99s%20Northeast-%20An%20Overview.pdf',
      ],
    ],
  },
  {
    kind: 'campaign',
    name: 'Kargil War · Operation Vijay',
    year: 1999,
    date: 'May – July 1999',
    location: 'Kargil region, Ladakh',
    pos: [76.13, 34.56],
    confidence: 'Town used as a regional anchor. No positions or boundary lines mapped.',
    parties: 'India and Pakistan',
    leaders: 'Army chiefs V. P. Malik and Pervez Musharraf',
    background:
      'The conflict followed the discovery of Pakistani forces on the Indian-administered side of the Line of Control in the Kargil sector.',
    tactics:
      'India launched Operation Vijay to regain occupied mountain heights. High altitude complicated movement and resupply.',
    outcome: 'Indian forces regained the heights as fighting and withdrawals concluded in July.',
    impact:
      'The conflict followed both countries’ nuclear tests in 1998. It intensified concern over escalation without resolving the dispute over Kashmir.',
    caveat:
      'The Line of Control describes military control. The account does not adjudicate sovereignty. Official narratives of the operation differ.',
    sources: [
      [
        'National War Memorial of India · Operation Vijay',
        'https://nationalwarmemorial.gov.in/war-depictions/details/8',
      ],
      [
        'Brookings India · 20 Years after Kargil',
        'https://www.brookings.edu/wp-content/uploads/2019/07/20-Years-after-Kargil-without-cut.pdf#page=1',
      ],
      [
        'RAND · Regional Responses to U.S.-China Competition',
        'https://www.rand.org/content/dam/rand/pubs/research_reports/RR4400/RR4412z2/RAND_RR4412z2.pdf#page=60',
      ],
    ],
  },
  {
    name: 'Galwan Valley confrontation',
    year: 2020,
    date: '15 June 2020',
    location: 'Galwan region, eastern Ladakh',
    pos: [78.2, 34.8],
    confidence: 'Regional marker only. The Line of Actual Control is not drawn.',
    parties: 'Indian Army and China’s People’s Liberation Army',
    leaders: 'Foreign ministers S. Jaishankar and Wang Yi spoke on 17 June following the clash.',
    background:
      'A military standoff along the disputed Line of Actual Control intensified in the spring of 2020 despite talks between commanders.',
    tactics:
      'A close confrontation escalated into lethal violence. Both governments said previously agreed arrangements had been violated.',
    outcome: 'Soldiers on both sides died. Each government attributed responsibility to the other.',
    impact:
      'The clash triggered high-level diplomatic exchanges. Military tension continued into the winter.',
    caveat:
      'India and China give conflicting accounts of where and how the clash began. Neither claim is resolved by the regional marker.',
    sources: [
      [
        'India · Ministry of External Affairs annual report',
        'https://www.mea.gov.in/Uploads/PublicationDocs/33569_MEA_annual_Report.pdf#page=32',
      ],
      [
        'China · Foreign Ministry statement, 17 June 2020',
        'https://www.fmprc.gov.cn/eng/wjb/zzjg_663340/yzs_663350/xwlb_663352/202406/t20240606_11398491.html',
      ],
      [
        'US Department of Defense · Regional assessment, GWU archive',
        'https://nsarchive.gwu.edu/sites/default/files/documents/semon9-ryglx/2023-10-00-DOD-Military-and-Security-Developments-China-2022.pdf#page=148',
      ],
    ],
  },
  {
    kind: 'context',
    name: 'Line of Control ceasefire understanding',
    year: 2021,
    date: '25 February 2021',
    location: 'Line of Control · Poonch reference',
    pos: [74.09, 33.77],
    confidence: 'The town is a locator near the line. The understanding covers all sectors.',
    parties: 'Directors General of Military Operations of India and Pakistan',
    leaders: 'The two military operations directorates spoke by hotline.',
    background:
      'A ceasefire had been in place since 2003, with frequent violations reported by both sides in later years.',
    tactics:
      'The two sides agreed to use existing hotline contacts and border flag meetings to handle unforeseen situations.',
    outcome:
      'A joint statement committed both to strict observance of ceasefire agreements along the Line of Control and all other sectors from midnight on 24–25 February 2021.',
    impact: 'India’s Ministry of Defence described the line as stable a year later.',
    caveat:
      'Each government described the reasons for the understanding differently. Conditions can change, and this entry is not a current security report.',
    sources: [
      ['PIB · Joint statement', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1700682'],
      ['UN Peacemaker · Joint statement', 'https://peacemaker.un.org/en/node/10092'],
      [
        'Ministry of Foreign Affairs, Pakistan · Briefing of 26 February 2021',
        'https://mofa.gov.pk/transcript-of-the-press-briefing-by-spokesperson-on-friday-26-february-2021',
      ],
    ],
  },
]

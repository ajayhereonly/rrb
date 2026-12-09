import { ChapterMeta } from '../types/exam';

/**
 * Rajasthan State Exams Curriculum (12 Structured Chapters across 4 Subjects)
 * Covers: REET Level 2 (Common + Math/Science), RPSC 2nd Grade Senior Teacher (Paper 1 & 2),
 * and RSMSSB CET (Graduation Level).
 */
export const RAJASTHAN_CHAPTERS: ChapterMeta[] = [
  // ==================== RAJASTHAN GK (4 CHAPTERS) ====================
  {
    id: 'raj-history-heritage',
    examTrack: 'rajasthan',
    subject: 'raj-gk',
    order: 1,
    name: 'Rajasthan Ancient Civilizations, Dynasties & Integration',
    hiName: 'राजस्थान की प्राचीन सभ्यताएँ, राजवंश एवं एकीकरण',
    shortName: 'Raj. History & Integration',
    category: 'Rajasthan History, Culture & Geography',
    priorityTier: 'Very High',
    avgPerShift: '12–16 Qs / paper',
    summary:
      'Kalibangan, Ahar & Ganeshwar civilizations, Mewar (Maharana Pratap, Kumbha), Marwar & Amer dynasties, 1857 revolt in Rajasthan, Bijolia Peasant Movement, Prajamandal, and 7-stage Rajasthan Integration (1948–1956).',
    hiSummary:
      'कालीबंगा, आहड़ व गणेश्वर सभ्यता, मेवाड़-मारवाड़-आमेर राजवंश, 1857 की क्रांति, बिजौलिया किसान आंदोलन, प्रजामंडल और राजस्थान का 7-चरणीय एकीकरण।',
    coreFormulas: [
      { label: '7-Stage Integration', expression: '18 Mar 1948 (Matsya Sangh) → 1 Nov 1956 (Modern Rajasthan)' },
      { label: 'Battle of Haldighati', expression: '18 June 1576 — Maharana Pratap vs Mughal Army (Man Singh)' },
      { label: 'Bijolia Movement', expression: '1897–1941 (44 yrs) — Sadhu Sitaram Das, Vijay Singh Pathik' },
      { label: 'Kalibangan (Hanumangarh)', expression: 'Ghaggar River — Ploughed fields, fire altars, A. Ghosh (1952)' },
    ],
  },
  {
    id: 'raj-geography-rivers',
    examTrack: 'rajasthan',
    subject: 'raj-gk',
    order: 2,
    name: 'Rajasthan Physiography, Climate, Rivers & Minerals',
    hiName: 'राजस्थान का भूगोल, जलवायु, नदियाँ एवं खनिज',
    shortName: 'Raj. Geography & Rivers',
    category: 'Rajasthan History, Culture & Geography',
    priorityTier: 'Very High',
    avgPerShift: '10–14 Qs / paper',
    summary:
      'Aravalli range (Guru Shikhar 1722 m), Thar Desert, Chambal/Banas/Luni/Mahi drainage systems, Indira Gandhi Canal, Koppen climate zones (BWhw, BShw, Cwg, Aw), national parks, and Rajasthan mineral monopoly.',
    hiSummary:
      'अरावली पर्वतमाला (गुरुशिखर 1722 मी), थार मरुस्थल, चंबल-बनास-लूनी-माही नदियाँ, इंदिरा गांधी नहर, कोपेन जलवायु वर्गीकरण एवं प्रमुख खनिज।',
    coreFormulas: [
      { label: 'Highest Peak (Aravalli)', expression: 'Guru Shikhar (Sirohi) — 1,722 metres' },
      { label: 'Tropic of Cancer River', expression: 'Mahi River crosses Tropic of Cancer twice (Banswara/Dungarpur)' },
      { label: 'Koppen Zones', expression: 'BWhw (West Thar), BShw (Semi-arid), Cwg (East), Aw (South)' },
      { label: 'State Monopoly Minerals', expression: 'Wollastonite, Jasper, Lead-Zinc (Zawar), Gypsum & Marble' },
    ],
  },
  {
    id: 'raj-polity-schemes',
    examTrack: 'rajasthan',
    subject: 'raj-gk',
    order: 3,
    name: 'Rajasthan Polity, Panchayati Raj & Flagship Schemes',
    hiName: 'राजस्थान की राजव्यवस्था, पंचायती राज एवं फ्लैगशिप योजनाएँ',
    shortName: 'Raj. Polity & Schemes',
    category: 'Rajasthan Polity, Schemes & Economy',
    priorityTier: 'High',
    avgPerShift: '8–12 Qs / paper',
    summary:
      'Governor, Chief Minister, Rajasthan Vidhan Sabha (200 seats), High Court (Jodhpur principal seat, Jaipur bench), RPSC, State Human Rights Commission, 73rd Amendment Panchayati Raj (Nagaur 2 Oct 1959), and Rajasthan welfare schemes.',
    hiSummary:
      'राज्यपाल, मुख्यमंत्री, विधानसभा (200 सीटें), उच्च न्यायालय (जोधपुर), RPSC, पंचायती राज (नागौर 1959) एवं राजस्थान की प्रमुख कल्याणकारी योजनाएँ।',
    coreFormulas: [
      { label: 'First Panchayati Raj', expression: 'Bagdari Village, Nagaur — Inaugurated 2 Oct 1959 by Pt. Nehru' },
      { label: 'Rajasthan Assembly', expression: '200 MLAs | 25 Lok Sabha | 10 Rajya Sabha seats' },
      { label: 'RPSC Articles', expression: 'Art. 315–323 (HQ: Ajmer, established Aug 1949)' },
      { label: 'Rajasthan High Court', expression: 'Principal Seat: Jodhpur (1949) | Bench: Jaipur (1977)' },
    ],
  },
  {
    id: 'raj-art-culture',
    examTrack: 'rajasthan',
    subject: 'raj-gk',
    order: 4,
    name: 'Rajasthan Art, Forts, Folk Deities, Dances & Literature',
    hiName: 'राजस्थान की कला, दुर्ग, लोक देवता, नृत्य एवं साहित्य',
    shortName: 'Raj. Art & Culture',
    category: 'Rajasthan History, Culture & Geography',
    priorityTier: 'Very High',
    avgPerShift: '10–14 Qs / paper',
    summary:
      'UNESCO Hill Forts (Chittorgarh, Kumbhalgarh, Ranthambore, Gagron, Amber, Jaisalmer), Panch Peer folk deities, Ghoomar/Kalbeliya/Terah Taali dances, Kishangarh (Bani Thani) painting school, dialects (Dingal/Pingal), and fairs.',
    hiSummary:
      'यूनेस्को पहाड़ी दुर्ग (6 किले), पंचपीर लोक देवता, घूमर-कालबेलिया-तेरहताली नृत्य, किशनगढ़ चित्रशैली (बणी-ठणी), बोलियाँ एवं प्रमुख मेले।',
    coreFormulas: [
      { label: '6 UNESCO Hill Forts (2013)', expression: 'Chittor, Kumbhalgarh, Ranthambore, Gagron, Amber, Jaisalmer' },
      { label: 'Panch Peer of Rajasthan', expression: 'Pabuji, Harbuji, Ramdevji, Mehaji Mangaliya, Gogaji' },
      { label: 'Bani Thani Painting', expression: 'Kishangarh School — Artist Nihal Chand (Patron: Sawant Singh)' },
      { label: 'UNESCO Intangible Dance', expression: 'Kalbeliya Folk Dance (2010) — Gulabo Sapera' },
    ],
  },

  // ==================== CDP, PSYCHOLOGY & RTE (2 CHAPTERS) ====================
  {
    id: 'raj-cdp-psychology',
    examTrack: 'rajasthan',
    subject: 'raj-cdp',
    order: 5,
    name: 'Child Development, Learning Theories & Educational Psychology',
    hiName: 'बाल विकास, अधिगम सिद्धांत एवं शिक्षा मनोविज्ञान',
    shortName: 'CDP & Psychology',
    category: 'Child Development, Psychology & RTE',
    priorityTier: 'Very High',
    avgPerShift: '20–25 Qs / paper',
    summary:
      'Piaget cognitive stages, Vygotsky ZPD & scaffolding, Kohlberg moral development, Thorndike laws of learning, Pavlov/Skinner conditioning, Gardner multiple intelligences, personality theories, and inclusive education.',
    hiSummary:
      'पियाजे के संज्ञानात्मक चरण, वाइगोत्स्की (ZPD), कोहलबर्ग, थॉर्नडाइक, पावलोव-स्किनर के अधिगम सिद्धांत, बुद्धि के सिद्धांत एवं समावेशी शिक्षा।',
    coreFormulas: [
      { label: 'IQ Formula (Terman / Stern)', expression: 'IQ = (Mental Age / Chronological Age) × 100' },
      { label: 'Piaget 4 Stages', expression: 'Sensorimotor → Pre-operational → Concrete → Formal Operational' },
      { label: 'Vygotsky Core Concept', expression: 'ZPD (Zone of Proximal Development) + Scaffolding + MKO' },
      { label: 'Thorndike Primary Laws', expression: 'Law of Readiness, Law of Exercise, Law of Effect' },
    ],
  },
  {
    id: 'raj-rte-pedagogy',
    examTrack: 'rajasthan',
    subject: 'raj-cdp',
    order: 6,
    name: 'RTE Act 2009, NEP 2020, NCF & Teaching Methods',
    hiName: 'आरटीई अधिनियम 2009, एनईपी 2020 एवं शिक्षण विधियाँ',
    shortName: 'RTE 2009 & Pedagogy',
    category: 'Child Development, Psychology & RTE',
    priorityTier: 'Very High',
    avgPerShift: '12–18 Qs / paper',
    summary:
      'Right to Education Act 2009 (Sections, PTR 30:1 & 35:1, 25% EWS quota, SMC, Rajasthan RTE Rules 2011), NEP 2020 (5+3+3+4 structure), NCF 2005, CCE, Bloom Taxonomy, and Math/Science inductive-deductive pedagogy.',
    hiSummary:
      'शिक्षा का अधिकार अधिनियम 2009 (धाराएँ, PTR, SMC), राजस्थान RTE नियम 2011, NEP 2020 (5+3+3+4), NCF 2005, ब्लूम वर्गीकरण एवं शिक्षण विधियाँ।',
    coreFormulas: [
      { label: 'RTE Act 2009 Effective', expression: '1 April 2010 (Article 21A, 86th Amendment 2002)' },
      { label: 'RTE Pupil-Teacher Ratio', expression: 'Primary (1–5): 30:1 | Upper Primary (6–8): 35:1' },
      { label: 'RTE Minimum Working Days', expression: 'Primary: 200 days / 800 hrs | Upper Primary: 220 days / 1000 hrs' },
      { label: 'NEP 2020 School Structure', expression: '5 (Foundational) + 3 (Prep) + 3 (Middle) + 4 (Secondary)' },
    ],
  },

  // ==================== REET L2 & 2ND GRADE MATH & SCIENCE (4 CHAPTERS) ====================
  {
    id: 'raj-math-arithmetic',
    examTrack: 'rajasthan',
    subject: 'raj-math-sci',
    order: 7,
    name: 'REET L2 & 2nd Grade Arithmetic, Indices & Commercial Math',
    hiName: 'रीट लेवल-2 व 2nd ग्रेड अंकगणित, घातांक एवं वाणिज्यिक गणित',
    shortName: 'REET/2nd Gr Arithmetic',
    category: 'REET & 2nd Grade Mathematics',
    priorityTier: 'Very High',
    avgPerShift: '12–15 Qs / paper',
    summary:
      'Rational & irrational numbers, laws of indices & surds, square/cube roots, percentage, profit-loss, SI/CI, ratio-proportion, and direct/inverse variation tailored for REET Level 2 & RPSC 2nd Grade.',
    hiSummary:
      'परिमेय-अपरिमेय संख्याएँ, घातांक व करणी, वर्ग-घनमूल, प्रतिशत, लाभ-हानि, सरल-चक्रवृद्धि ब्याज एवं अनुपात-समानुपात।',
    coreFormulas: [
      { label: 'Laws of Indices', expression: 'a^m × a^n = a^(m+n) | (a^m)^n = a^(mn) | a^0 = 1' },
      { label: 'Compound Interest (Half-Yearly)', expression: 'A = P(1 + R/200)^(2T)' },
      { label: 'Discount & Profit Link', expression: 'MP / CP = (100 + Profit%) / (100 - Discount%)' },
      { label: 'Irrationality Check', expression: 'Terminating or repeating decimals = Rational; non-repeating = Irrational' },
    ],
  },
  {
    id: 'raj-math-adv-geo',
    examTrack: 'rajasthan',
    subject: 'raj-math-sci',
    order: 8,
    name: 'Algebra, Plane Geometry, Mensuration & Statistics (L2 / 2nd Gr)',
    hiName: 'बीजगणित, रेखागणित, क्षेत्रमिति एवं सांख्यिकी (लेवल-2 / 2nd ग्रेड)',
    shortName: 'Algebra, Geo & Stats',
    category: 'REET & 2nd Grade Mathematics',
    priorityTier: 'Very High',
    avgPerShift: '15–18 Qs / paper',
    summary:
      'Polynomials, quadratic equations, linear systems, triangle congruence/similarity, circles & tangents, 2D/3D mensuration (cylinder, cone, sphere, frustum), probability, and grouped mean/median/mode.',
    hiSummary:
      'बहुपद, द्विघात समीकरण, त्रिभुज सर्वांगसमता-समरूपता, वृत्त व स्पर्श रेखा, क्षेत्रमिति (बेलन, शंकु, गोला), प्रायिकता व सांख्यिकी।',
    coreFormulas: [
      { label: 'Quadratic Roots', expression: 'x = (-b ± √(b² - 4ac)) / 2a | Sum = -b/a, Prod = c/a' },
      { label: 'Circle Tangent Theorem', expression: 'Lengths of two tangents from an external point are equal' },
      { label: 'Cone Curved Surface Area', expression: 'CSA = πrl, where l = √(r² + h²) | Vol = (1/3)πr²h' },
      { label: 'Euler Polyhedron Formula', expression: 'V + F - E = 2' },
    ],
  },
  {
    id: 'raj-sci-phy-chem',
    examTrack: 'rajasthan',
    subject: 'raj-math-sci',
    order: 9,
    name: 'REET L2 & 2nd Grade Physics & Chemistry (NCERT 6–12)',
    hiName: 'भौतिक एवं रसायन विज्ञान (रीट लेवल-2 व 2nd ग्रेड)',
    shortName: 'Physics & Chemistry',
    category: 'REET & 2nd Grade Science',
    priorityTier: 'Very High',
    avgPerShift: '15–20 Qs / paper',
    summary:
      'Force & motion, heat & thermodynamics, light reflection/refraction & human eye, electricity & magnetism, atomic structure, periodic table, acids-bases-salts, metals/non-metals, and carbon compounds.',
    hiSummary:
      'बल व गति, ऊष्मा, प्रकाश का परावर्तन-अपवर्तन, विद्युत-चुंबकत्व, परमाणु संरचना, आवर्त सारणी, अम्ल-क्षार-लवण एवं कार्बनिक यौगिक।',
    coreFormulas: [
      { label: 'Lens & Mirror Formulas', expression: 'Mirror: 1/v + 1/u = 1/f | Lens: 1/v - 1/u = 1/f' },
      { label: 'Power of Lens', expression: 'P (Dioptre) = 1 / f (metres) = 100 / f (cm)' },
      { label: 'Ohm & Joule Laws', expression: 'V = IR | H = I²Rt | P = VI = V²/R' },
      { label: 'pH Scale', expression: 'pH < 7 Acidic | pH = 7 Neutral | pH > 7 Basic' },
    ],
  },
  {
    id: 'raj-sci-biology',
    examTrack: 'rajasthan',
    subject: 'raj-math-sci',
    order: 10,
    name: 'REET L2 & 2nd Grade Biology, Ecology & Human Physiology',
    hiName: 'जीव विज्ञान, पारिस्थितिकी एवं मानव शरीर क्रिया विज्ञान',
    shortName: 'Biology & Ecology',
    category: 'REET & 2nd Grade Science',
    priorityTier: 'Very High',
    avgPerShift: '12–16 Qs / paper',
    summary:
      'Cell biology & mitosis/meiosis, microorganisms & diseases, plant physiology & photosynthesis, human digestive/circulatory/endocrine/nervous systems, Mendelian genetics, vitamins, and ecosystem pyramids.',
    hiSummary:
      'कोशिका विज्ञान, सूक्ष्मजीव व रोग, प्रकाश संश्लेषण, मानव तंत्र (पाचन, परिसंचरण, अंतःस्रावी), मेंडल आनुवंशिकी एवं पारिस्थितिकी।',
    coreFormulas: [
      { label: 'Photosynthesis Equation', expression: '6CO₂ + 6H₂O + Sunlight → C₆H₁₂O₆ + 6O₂ (Chloroplast)' },
      { label: 'Mendel Dihybrid Ratio', expression: 'Phenotypic Ratio = 9 : 3 : 3 : 1 (Independent Assortment)' },
      { label: 'Blood Donor / Recipient', expression: 'O- Universal Donor | AB+ Universal Recipient' },
      { label: '10% Energy Law', expression: 'Lindeman Law — Only 10% energy transfers to next trophic level' },
    ],
  },

  // ==================== CET GRADUATION REASONING, ICT & LANGUAGES (2 CHAPTERS) ====================
  {
    id: 'raj-cet-reasoning-ict',
    examTrack: 'rajasthan',
    subject: 'raj-cet-lang',
    order: 11,
    name: 'CET Graduation Reasoning, Quantitative Aptitude & Computer ICT',
    hiName: 'सीईटी स्नातक स्तर तर्कशक्ति, गणित एवं कंप्यूटर (ICT)',
    shortName: 'CET Reasoning & ICT',
    category: 'CET Reasoning, ICT & Bilingual Skills',
    priorityTier: 'High',
    avgPerShift: '20–25 Qs / paper',
    summary:
      'RSMSSB CET Graduation logical reasoning, data interpretation, MS Office shortcuts, RAM/ROM/CPU architecture, networking protocols (HTTP/TCP-IP/DNS), cyber security, and Rajasthan e-Mitra/Jan Aadhaar ICT.',
    hiSummary:
      'RSMSSB CET स्नातक तर्कशक्ति, MS Office शॉर्टकट, मेमोरी व नेटवर्किंग, साइबर सुरक्षा एवं राजस्थान ई-मित्र/जन-आधार ICT।',
    coreFormulas: [
      { label: 'Memory Hierarchy', expression: '1 Byte = 8 Bits | 1 KB = 1024 B | 1 MB = 1024 KB' },
      { label: 'Key MS Office Shortcuts', expression: 'Ctrl+H (Replace) | F7 (Spell Check) | Shift+F3 (Change Case)' },
      { label: 'Network Layers (OSI)', expression: '7 Layers: Physical → Data Link → Network → Transport → Session → Presentation → Application' },
      { label: 'e-Governance (Rajasthan)', expression: 'SSO Portal, Jan Aadhaar (10-digit family ID), e-Mitra' },
    ],
  },
  {
    id: 'raj-cet-hindi-english',
    examTrack: 'rajasthan',
    subject: 'raj-cet-lang',
    order: 12,
    name: 'General Hindi Vyakaran & General English Grammar (CET / REET)',
    hiName: 'सामान्य हिंदी व्याकरण एवं सामान्य अंग्रेजी ग्रामर (CET / REET)',
    shortName: 'Hindi & English Grammar',
    category: 'CET Reasoning, ICT & Bilingual Skills',
    priorityTier: 'High',
    avgPerShift: '20–24 Qs / paper',
    summary:
      'Sandhi, Samas, Upsarg-Pratyay, Tatsam-Tadbhav, Paryayvachi, Vilom, Muhavare, Official/Administrative Terminology (Paribhashik Shabdavali), plus English Tenses, Active-Passive Voice, Direct-Indirect Narration, and Idioms.',
    hiSummary:
      'संधि, समास, उपसर्ग-प्रत्यय, तत्सम-तद्भव, पारिभाषिक शब्दावली, मुहावरे तथा अंग्रेजी Tenses, Voice, Narration एवं Idioms।',
    coreFormulas: [
      { label: 'Sandhi Types (3)', expression: 'स्वर संधि (दीर्घ, गुण, वृद्धि, यण, अयादि), व्यंजन संधि, विसर्ग संधि' },
      { label: 'Samas Types (6)', expression: 'अव्ययीभाव, तत्पुरुष, कर्मधारय, द्विगु, द्वंद्व, बहुव्रीहि' },
      { label: 'Passive Voice Core Rule', expression: 'Object + appropriate "be" form + V3 (Past Participle) + by + Subject' },
      { label: 'Admin Glossary (CET)', expression: 'Gazette = राजपत्र | Ad-hoc = तदर्थ | Quorum = गणपूर्ति' },
    ],
  },
];

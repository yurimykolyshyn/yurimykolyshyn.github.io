// Everything here comes from Yuri Mykolyshyn's CV (EN, 2026), with a Ukrainian translation.

const shared = {
  email: 'yuri.mykolyshyn@gmail.com',
  linkedin: 'linkedin.com/in/djmiki',
  linkedinUrl: 'https://www.linkedin.com/in/djmiki',
  // absolute, so the links also work outside GitHub Pages (e.g. the claude.ai copy)
  cv: {
    en: 'https://yurimykolyshyn.github.io/cv/Yuri_Mykolyshyn_CV_EN.pdf',
    uk: 'https://yurimykolyshyn.github.io/cv/Yuri_Mykolyshyn_CV_UA.pdf',
  },
}

// Per-mission facts that don't change with language.
const missionBase = [
  { level: 1, company: 'Novacenter', short: 'Novacenter', sign: 'NOVACENTER', cyr: 'ЛЬВІВ', lat: 'LVIV', color: '#ffb000' },
  { level: 2, company: 'Intel Corporation', short: 'Intel', sign: 'INTEL', cyr: 'ІНТЕЛ', lat: 'SILICON', color: '#05d9e8' },
  { level: 3, company: 'Hideez Group Inc.', short: 'Hideez', sign: 'HIDEEZ', cyr: 'КІБЕР', lat: 'CYBER', color: '#ff2a6d' },
  { level: 4, company: 'CloudMade', short: 'CloudMade', sign: 'CLOUDMADE', cyr: 'АВТО', lat: 'AUTO', color: '#9d6bff' },
  { level: 5, company: 'MHP SE', short: 'MHP', sign: 'MHP', cyr: 'АГРО', lat: 'AGRI-FOOD', color: '#39ff9f', current: true },
]
const perkIcons = ['scan', 'rocket', 'pipe', 'link', 'scale', 'net', 'cube', 'eye', 'team', 'mic', 'map', 'hand']
const statNums = [30, 300, 3, 12, 20, 4]
const achBase = [
  ['2005', 'Intel Program Integrator'], ['2006', 'Retail Edge'], ['2006', 'Intel Demo Roadshow'],
  ['2010', 'Intel Challenge'], ['2011', 'Intellectualization'], ['2012', 'Ultraweight / Phygital', true],
  ['2013', 'Intel UltraFashion'], ['2014', 'Intel 2-in-1 Switch', true], ['2017', 'MACH37', true],
]

const en = {
  profile: {
    name: 'Yuri Mykolyshyn', first: 'YURI', last: 'MYKOLYSHYN', title: 'Technology Scout',
    roles: ['Technology Scout', 'Innovation & New Product Development', 'IT Solution Evaluation'],
    city: 'Kyiv, Ukraine',
    summary: [
      "Strategic technology scout and innovation leader with 20+ years across semiconductors, automotive, cybersecurity and agri-food. At MHP SE — one of Europe's largest international agri-food groups — I built and operationalized a structured innovation-scouting function, evaluating hundreds of start-ups and vendors across Europe, Israel, the UK and North America, and driving solutions from proof-of-concept to enterprise adoption at scale.",
      'I bridge business strategy and emerging technology: ambiguous innovation briefs become structured evaluation frameworks, cross-functional pilots and production-ready outcomes — with buy-in from engineering teams up to C-suite boards.',
    ],
  },
  stats: [
    ['+', 'Pilots scaled to production at MHP'],
    ['+', 'Start-ups & vendors evaluated'],
    ['M+', 'Professionals reached via Intel campaigns'],
    [' yrs', 'Progressive leadership at Intel'],
    ['+', 'External technologies onboarded'],
    ['', 'Industries: semicon, auto, cyber, agri-food'],
  ],
  perks: [
    'Technology Scouting & Horizon Scanning', 'Go-to-Market Strategy & Launch Execution', 'Innovation Pipeline Management',
    'B2B Partnership & Channel Development', 'Vendor Evaluation & Comparative Benchmarking', 'Start-up Ecosystem Engagement',
    'MVP Development & Pilot-to-Scale Delivery', 'Customer-Centric Product Thinking', 'Cross-functional Project Leadership',
    'Strategic Storytelling & Executive Presentation', 'Roadmapping & Backlog Prioritization', 'Stakeholder Management & Alignment',
  ],
  domains: [
    'AgriTech & PrecisionAg', 'FoodTech & Food Safety', 'HR-Tech & Wellbeing', 'AI / GenAI Applications',
    'Data Platforms & Analytics', 'IoT & Industrial Automation', 'Cybersecurity Hardware', 'Connected Car / Automotive',
    'MES / ERP Systems', 'Open Innovation & Venture Client', 'EduTech & Talent Development', 'B2B SaaS Evaluation',
  ],
  missions: [
    {
      role: 'Sales & Marketing Manager', period: 'Feb 2001 – Jun 2004', place: 'Lviv region · IT hardware distribution',
      brief: 'Ran operations and channel-partner relationships for an IT hardware distributor.',
      objectives: [
        'Grew distribution revenue by ~45% over 3 years through new market and partner development',
        'Recruited 20+ new channel partners across western Ukraine',
        'Built the hands-on IT hardware and sales expertise behind the Intel career that followed',
      ],
      loot: ['~45% revenue growth', '20+ partners'],
    },
    {
      role: 'Regional Sales Rep → Advocacy & Demand Gen → Country Marketing Manager (UA · BY · MD)',
      period: 'Jul 2004 – Oct 2016 · 12 yrs', place: 'Lviv → Kyiv · three markets',
      brief: 'Twelve years of progressive leadership: from building the regional channel to directing the full country marketing program across Ukraine, Belarus and Moldova.',
      objectives: [
        'Grew Intel’s channel footprint in the Lviv region by 60%+ within 18 months',
        'Advocacy and demand-generation programs reaching 500,000+ consumers a year; point-of-sale presence across 200+ retail outlets',
        'Managed 50+ marketing programs across three markets over 8 years, meeting or beating regional KPIs',
        'Keynotes at marketing forums, ad festivals, IT and GameDev events — 3M+ professionals reached (2008–2016)',
        'Worked with venture hubs, IT communities and start-up ecosystems to reach the next generation of builders',
      ],
      loot: ['3M+ reached', '50+ programs', '60%+ channel growth'],
    },
    {
      role: 'Chief Sales & Marketing Officer', period: 'Mar 2017 – Aug 2018', place: 'Ukraine / USA · cybersecurity hardware start-up',
      brief: 'Defined product-market fit and go-to-market, taking the company from pre-launch to international market presence.',
      objectives: [
        'Built distribution partnerships across HoReCa, LegalTech and MilTech in the EU and US — first international B2B revenue',
        'Launched 10+ international pilots with EU and US enterprise clients, building the Series A pipeline',
        'Marketing, PR and demand generation that drove 3× website traffic growth within 12 months',
        'Engaged investors and contributed directly to the funding round behind international expansion',
        'Selected for the MACH37 Cybersecurity Accelerator (Virginia, USA)',
      ],
      loot: ['10+ pilots', '3× traffic', 'MACH37'],
    },
    {
      role: 'Customer Product Manager', period: 'Sep 2018 – Mar 2020', place: 'Kyiv region · connected-car software & AI navigation',
      brief: 'Owned customer-facing product definition for connected-car systems delivered to OEM and Tier-1 clients in Western Europe.',
      objectives: [
        'Primary product contact for 4 OEM and Tier-1 automotive accounts across Western Europe',
        'Owned roadmap and backlog for 4 OEM programs, cutting customer change-request cycles by ~30%',
        'Took solutions from ideation workshops and UX validation to executive demos and board-level sign-off',
      ],
      loot: ['4 OEM programs', '~30% fewer CR cycles'],
    },
    {
      role: 'Technology Scout — Innovation', period: 'Aug 2020 – present', place: 'Kyiv · ~25,000 employees across 5 countries',
      brief: 'Built and led the technology-scouting function from the ground up across HR-Tech, IT, Quality, Wellbeing, AgriTech and FoodTech.',
      objectives: [
        'Evaluated 300+ start-ups and vendors across Europe, Israel, the UK and North America',
        'Identified and onboarded 20+ external technologies into the innovation portfolio',
        'Ran an end-to-end backlog of 10+ active initiatives a year — 30+ pilots scaled to production',
        'Took 5+ new solutions from concept to MVP, with 15–35% efficiency gains in targeted processes',
        'Led cross-functional teams of 5–15 people across 3 geographies',
        'Built a curated pipeline of 60+ qualified innovation candidates a year with start-ups, accelerators and venture hubs',
      ],
      loot: ['300+ evaluated', '30+ pilots to prod', '15–35% efficiency'],
    },
  ],
  achievements: [
    'Loyalty program for system integrators — more repeat purchases and partner engagement.',
    'Established Intel’s retail-salesperson education program in Ukraine; adopted across 5+ CIS markets.',
    'Annual outdoor IT fair driving end-user engagement in 10 cities across Ukraine.',
    'Launched the largest gaming center in Eastern Europe; 50,000+ community members engaged.',
    'Ukraine’s first crowdsourcing intellectual project for students and scholars — 10+ universities.',
    'First Ukrainian phygital campaign for Ultrabook — 10+ awards at CIS advertising festivals.',
    'Integrated online and demand-generation program for the Ultrabook category.',
    'Category-establishment campaign through e-tail; 40%+ category sell-through uplift.',
    'Selected for the MACH37 Cybersecurity Accelerator, Virginia, USA.',
  ],
  mach37: 'MACH37 Alumnus',
  education: {
    degree: "Master's Degree, International Relations", school: 'Ivan Franko National University of Lviv', years: '1994 – 1999',
    languages: 'Ukrainian (native) · English (professional working)',
    honours: 'Alumnus, MACH37 Cybersecurity Accelerator (Virginia, USA)',
  },
  stations: {
    start: ['Start', 'Scroll to fly through the city'],
    stats: ['Stats', 'Review player stats'],
    perks: ['Skill tree', 'Inspect unlocked perks'],
    level: (m) => [`Lv ${m.level} · ${m.short}`, `Level ${m.level}: ${m.company}`],
    achievements: ['Achievements', 'Achievements unlocked: 9'],
    radar: ['Radar', 'Scanning 12 technology domains'],
    contact: ['Contact', 'Start a new mission'],
  },
  ui: {
    docTitle: 'Yuri Mykolyshyn — Technology Scout',
    bootKicker: 'Identity scan · Kyiv 2049',
    boot: [['Subject'], ['Class'], ['Origin'], ['Experience', '20+ yrs · 4 industries'], ['Status', 'Open to the next mission']],
    ready: 'All systems ready', noGL: 'WebGL unavailable — flat mode',
    load: { booting: 'booting', 'renderer online': 'renderer online', 'city grid generated': 'city grid generated', 'atmosphere calibrated': 'atmosphere calibrated', 'neon signs lit': 'neon signs lit', 'subject hologram encoded': 'subject hologram encoded', ready: 'ready' },
    pressStart: 'Press start', startMuted: 'Start muted', lang: 'Language',
    hudClass: 'Scout · Lvl 20+', objective: 'Objective', fly: 'fly', soundOn: 'Turn sound on', soundOff: 'Mute sound',
    progress: 'Journey progress', sections: 'Sections', minimap: 'Minimap of the city route',
    tReady: ['Player 1 ready', 'Scroll, swipe or press ↓ to fly'],
    tLevel: 'Level up', tCurrent: 'Level reached · current',
    tAch: ['Achievements unlocked', '9 trophies from 2005 to 2017'],
    tRadar: ['Scanner online', '12 technology domains in range'],
    tPerks: ['Skill tree', '12 perks unlocked'],
    tLang: ['Language switched', 'English'],
    heroKicker: 'Player 1 · Technology Scout',
    heroMeta: 'Kyiv, Ukraine · 20+ years across semiconductors, automotive, cybersecurity and agri-food',
    heroStart: 'Start the run ↓', heroSkip: 'Skip to contact',
    statsKicker: 'Character sheet', statsTitle: 'Player stats',
    perksKicker: 'Skill tree · 12 / 12 unlocked', perksTitle: 'Perks',
    level: 'Level', current: '● Current mission', done: 'Completed', objectives: 'Objectives completed', loot: 'Loot',
    achKicker: 'Trophy room · Intel flagship programs and more', achTitle: 'Achievements unlocked', rare: 'Rare',
    radarKicker: 'Technology domains in range', radarTitle: 'Scout radar',
    contactKicker: 'Continue?', contactTitle: 'Next mission?',
    lead: 'Looking for someone to scout, test and scale the technology your business needs next? Send a signal.',
    copyEmail: 'Copy email', copied: 'Copied',
    cv: 'Download CV · PDF', cvAlt: 'Українською · PDF',
    bio: { base: 'Base', education: 'Education', languages: 'Languages', honours: 'Honours' },
    footer: '© 2026 Yuri Mykolyshyn · Kyiv · Built with Three.js & React Bits',
  },
}

const uk = {
  profile: {
    name: 'Юрій Миколишин', first: 'ЮРІЙ', last: 'МИКОЛИШИН', title: 'Технологічний скаут',
    roles: ['Технологічний скаутинг', 'Інновації та розробка нових продуктів', 'Оцінка ІТ-рішень'],
    city: 'Київ, Україна',
    summary: [
      'Стратегічний технологічний скаут і лідер інновацій з понад 20-річним досвідом у напівпровідниках, автомобільній галузі, кібербезпеці та агрохарчовому секторі. У MHP SE — одній з найбільших міжнародних агрохарчових груп Європи — я з нуля побудував і запустив структуровану функцію інноваційного скаутингу: оцінював сотні стартапів і вендорів з Європи, Ізраїлю, Великої Британії та Північної Америки й доводив рішення від proof-of-concept до масштабного впровадження в компанії.',
      'Поєдную бізнес-стратегію з новими технологіями: перетворюю розмиті інноваційні запити на структуровані рамки оцінки, кросфункціональні пілоти й готові до продакшену результати — і здобуваю підтримку від інженерних команд до правлінь.',
    ],
  },
  stats: [
    ['+', 'Пілотів масштабовано до продакшену в MHP'],
    ['+', 'Стартапів і вендорів оцінено'],
    [' млн+', 'Професіоналів охоплено кампаніями Intel'],
    [' років', 'Послідовного зростання в Intel'],
    ['+', 'Зовнішніх технологій впроваджено'],
    ['', 'Галузі: напівпровідники, авто, кібер, агрохарч'],
  ],
  perks: [
    'Технологічний скаутинг і сканування горизонту', 'Go-to-market стратегія та запуск', 'Управління інноваційним пайплайном',
    'B2B-партнерства та розвиток каналів', 'Оцінка вендорів і порівняльний бенчмаркінг', 'Взаємодія зі стартап-екосистемою',
    'Розробка MVP і масштабування від пілота', 'Клієнтоцентричне продуктове мислення', 'Лідерство в кросфункціональних проєктах',
    'Стратегічний сторітелінг і презентації для керівництва', 'Дорожні карти та пріоритизація беклогу', 'Управління стейкхолдерами та узгодження',
  ],
  domains: [
    'AgriTech і точне землеробство', 'FoodTech і безпечність харчових продуктів', 'HR-Tech і добробут', 'AI / GenAI-застосунки',
    'Платформи даних і аналітика', 'IoT і промислова автоматизація', 'Апаратна кібербезпека', 'Connected Car / автомобільні технології',
    'MES / ERP-системи', 'Відкриті інновації та venture client', 'EduTech і розвиток талантів', 'Оцінка B2B SaaS',
  ],
  missions: [
    {
      role: 'Менеджер з продажів і маркетингу', period: 'лют 2001 – чер 2004', place: 'Львівщина · дистрибуція ІТ-обладнання',
      brief: 'Керував операційною діяльністю та відносинами з партнерами каналу в дистриб’ютора ІТ-обладнання.',
      objectives: [
        'Збільшив дохід від дистрибуції на ~45% за 3 роки завдяки новим ринкам і партнерам',
        'Залучив 20+ нових партнерів каналу по всій Західній Україні',
        'Набув практичної експертизи в ІТ-обладнанні та продажах, на якій збудована подальша кар’єра в Intel',
      ],
      loot: ['~45% зростання доходу', '20+ партнерів'],
    },
    {
      role: 'Регіональний торговий представник → Спеціаліст з адвокасі та генерації попиту → Country Marketing Manager (UA · BY · MD)',
      period: 'лип 2004 – жов 2016 · 12 років', place: 'Львів → Київ · три ринки',
      brief: 'Дванадцять років послідовного зростання: від розбудови регіонального каналу до керування повною програмою маркетингу в Україні, Білорусі та Молдові.',
      objectives: [
        'Розширив присутність каналу Intel у Львівському регіоні на 60%+ за 18 місяців',
        'Програми адвокасі та генерації попиту з охопленням 500 000+ споживачів щороку; присутність у 200+ точках роздрібу',
        'Керував 50+ маркетинговими програмами на трьох ринках упродовж 8 років, виконуючи або перевиконуючи регіональні KPI',
        'Виступи на маркетингових форумах, рекламних фестивалях, ІТ- та GameDev-подіях — охоплення 3 млн+ професіоналів (2008–2016)',
        'Співпрацював з венчурними хабами, ІТ-спільнотами та стартап-екосистемами, щоб достукатися до нового покоління розробників',
      ],
      loot: ['3 млн+ охоплення', '50+ програм', '60%+ зростання каналу'],
    },
    {
      role: 'Директор з продажів і маркетингу (CSMO)', period: 'бер 2017 – сер 2018', place: 'Україна / США · стартап апаратної кібербезпеки',
      brief: 'Визначив product-market fit і go-to-market стратегію та вивів компанію від стадії до запуску на міжнародний ринок.',
      objectives: [
        'Побудував дистриб’юторські партнерства в HoReCa, LegalTech і MilTech у ЄС та США — перший міжнародний B2B-дохід',
        'Запустив 10+ міжнародних пілотів з корпоративними клієнтами в ЄС і США, сформувавши пайплайн для раунду Series A',
        'Маркетинг, PR і генерація попиту, що потроїли трафік сайту за 12 місяців',
        'Працював з інвесторами й безпосередньо долучився до раунду фінансування для міжнародної експансії',
        'Відібраний до кібербезпекового акселератора MACH37 (Вірджинія, США)',
      ],
      loot: ['10+ пілотів', '3× трафік', 'MACH37'],
    },
    {
      role: 'Customer Product Manager', period: 'вер 2018 – бер 2020', place: 'Київщина · ПЗ для connected car і AI-навігація',
      brief: 'Відповідав за клієнтське визначення продукту для систем connected car, які постачалися OEM- і Tier-1-клієнтам у Західній Європі.',
      objectives: [
        'Основний продуктовий контакт для 4 OEM- і Tier-1-клієнтів автомобільної галузі в Західній Європі',
        'Вів дорожню карту й беклог 4 OEM-програм, скоротивши цикли запитів на зміни на ~30%',
        'Проводив рішення від ідеаційних воркшопів і UX-валідації до демо для керівництва та затвердження на рівні правління',
      ],
      loot: ['4 OEM-програми', 'на ~30% коротші цикли CR'],
    },
    {
      role: 'Технологічний скаут — Інновації', period: 'сер 2020 – дотепер', place: 'Київ · ~25 000 працівників у 5 країнах',
      brief: 'З нуля побудував і очолив функцію технологічного скаутингу в напрямах HR-Tech, IT, якості, добробуту, AgriTech і FoodTech.',
      objectives: [
        'Оцінив 300+ стартапів і вендорів з Європи, Ізраїлю, Великої Британії та Північної Америки',
        'Знайшов і впровадив 20+ зовнішніх технологій в інноваційний портфель',
        'Вів наскрізний беклог з 10+ активних ініціатив на рік — 30+ пілотів масштабовано до продакшену',
        'Довів 5+ нових рішень від концепції до MVP з підвищенням ефективності цільових процесів на 15–35%',
        'Керував кросфункціональними командами з 5–15 людей у 3 географіях',
        'Сформував пайплайн з 60+ кваліфікованих інноваційних кандидатів на рік разом зі стартапами, акселераторами та венчурними хабами',
      ],
      loot: ['300+ оцінено', '30+ пілотів у продакшн', '15–35% ефективності'],
    },
  ],
  achievements: [
    'Програма лояльності для системних інтеграторів — більше повторних закупівель і залученості партнерів.',
    'Запустив в Україні освітню програму Intel для продавців роздрібу; її підхопили 5+ ринків СНД.',
    'Щорічний виїзний ІТ-ярмарок для кінцевих користувачів у 10 містах України.',
    'Відкрив найбільший ігровий центр у Східній Європі; залучив 50 000+ учасників спільноти.',
    'Перший в Україні краудсорсинговий інтелектуальний проєкт для студентів і науковців — 10+ університетів.',
    'Перша українська phygital-кампанія для категорії Ultrabook — 10+ нагород на рекламних фестивалях СНД.',
    'Інтегрована онлайн-програма та генерація попиту для категорії Ultrabook.',
    'Кампанія з утвердження категорії через e-tail; зростання продажів категорії на 40%+.',
    'Відібраний до кібербезпекового акселератора MACH37, Вірджинія, США.',
  ],
  mach37: 'Випускник MACH37',
  education: {
    degree: 'Магістр, міжнародні відносини', school: 'Львівський національний університет імені Івана Франка', years: '1994 – 1999',
    languages: 'Українська (рідна) · Англійська (професійний робочий рівень)',
    honours: 'Випускник кібербезпекового акселератора MACH37 (Вірджинія, США)',
  },
  stations: {
    start: ['Старт', 'Гортай, щоб летіти містом'],
    stats: ['Статистика', 'Переглянь статистику гравця'],
    perks: ['Навички', 'Огляни відкриті навички'],
    level: (m) => [`Рів. ${m.level} · ${m.short}`, `Рівень ${m.level}: ${m.company}`],
    achievements: ['Досягнення', 'Відкрито досягнень: 9'],
    radar: ['Радар', 'Сканування 12 технологічних доменів'],
    contact: ['Контакти', 'Почни нову місію'],
  },
  ui: {
    docTitle: 'Юрій Миколишин — технологічний скаут',
    bootKicker: 'Сканування особи · Київ 2049',
    boot: [['Суб’єкт'], ['Клас'], ['Походження'], ['Досвід', '20+ років · 4 галузі'], ['Статус', 'Відкритий до наступної місії']],
    ready: 'Усі системи готові', noGL: 'WebGL недоступний — плаский режим',
    load: { booting: 'запуск', 'renderer online': 'рендер онлайн', 'city grid generated': 'місто згенеровано', 'atmosphere calibrated': 'атмосферу відкалібровано', 'neon signs lit': 'неон увімкнено', 'subject hologram encoded': 'голограму закодовано', ready: 'готово' },
    pressStart: 'Почати гру', startMuted: 'Без звуку', lang: 'Мова',
    hudClass: 'Скаут · Рів. 20+', objective: 'Завдання', fly: 'політ', soundOn: 'Увімкнути звук', soundOff: 'Вимкнути звук',
    progress: 'Прогрес подорожі', sections: 'Розділи', minimap: 'Мінікарта маршруту містом',
    tReady: ['Гравець 1 готовий', 'Гортай, свайпай або тисни ↓, щоб летіти'],
    tLevel: 'Новий рівень', tCurrent: 'Рівень досягнуто · поточний',
    tAch: ['Досягнення відкрито', '9 трофеїв з 2005 по 2017 рік'],
    tRadar: ['Сканер онлайн', '12 технологічних доменів у зоні'],
    tPerks: ['Дерево навичок', '12 навичок відкрито'],
    tLang: ['Мову змінено', 'Українська'],
    heroKicker: 'Гравець 1 · Технологічний скаут',
    heroMeta: 'Київ, Україна · 20+ років у напівпровідниках, автомобільній галузі, кібербезпеці та агрохарчовому секторі',
    heroStart: 'Почати забіг ↓', heroSkip: 'До контактів',
    statsKicker: 'Аркуш персонажа', statsTitle: 'Статистика гравця',
    perksKicker: 'Дерево навичок · 12 / 12 відкрито', perksTitle: 'Навички',
    level: 'Рівень', current: '● Поточна місія', done: 'Завершено', objectives: 'Виконані завдання', loot: 'Лут',
    achKicker: 'Зала трофеїв · флагманські програми Intel та інше', achTitle: 'Досягнення відкрито', rare: 'Рідкісне',
    radarKicker: 'Технологічні домени в зоні', radarTitle: 'Радар скаута',
    contactKicker: 'Продовжити?', contactTitle: 'Наступна місія?',
    lead: 'Шукаєте людину, яка знайде, протестує й масштабує технології, потрібні вашому бізнесу? Надішліть сигнал.',
    copyEmail: 'Копіювати email', copied: 'Скопійовано',
    cv: 'Завантажити резюме · PDF', cvAlt: 'In English · PDF',
    bio: { base: 'База', education: 'Освіта', languages: 'Мови', honours: 'Відзнаки' },
    footer: '© 2026 Юрій Миколишин · Київ · Зроблено на Three.js і React Bits',
  },
}

const build = (L) => {
  const missions = missionBase.map((m, i) => ({ ...m, ...L.missions[i] }))
  return {
    ...L,
    profile: { ...shared, ...L.profile },
    stats: L.stats.map(([suffix, label], i) => ({ to: statNums[i], suffix, label })),
    perks: L.perks.map((p, i) => [p, perkIcons[i]]),
    missions,
    achievements: achBase.map(([year, name, rare], i) => ({ year, name: name === 'MACH37' ? L.mach37 : name, text: L.achievements[i], rare })),
    stationText: Object.fromEntries([
      ...['start', 'stats', 'perks', 'achievements', 'radar', 'contact'].map(k => [k, L.stations[k]]),
      ...missions.map(m => [`level-${m.level}`, L.stations.level(m)]),
    ]),
  }
}

export const content = { en: build(en), uk: build(uk) }
export const LANGS = [['en', 'EN'], ['uk', 'УКР']]

// Scene stops, one per page section, in scroll order. The big word on each sign stays English;
// the line under it (label) follows the page language.
export const stations = [
  { id: 'start', sign: 'SCOUT', label: { en: 'KYIV 2049', uk: 'КИЇВ 2049' }, color: '#05d9e8', side: 'left' },
  { id: 'stats', sign: '20+ YRS', label: { en: 'EXPERIENCE', uk: 'ДОСВІД' }, color: '#ff2a6d', side: 'right' },
  { id: 'perks', sign: 'PERKS', label: { en: 'SKILLS', uk: 'НАВИЧКИ' }, color: '#ffb000', side: 'left' },
  ...missionBase.map((m, i) => ({
    id: `level-${m.level}`, sign: m.sign, color: m.color, side: i % 2 ? 'left' : 'right',
    label: {
      en: `${m.lat} · ${en.missions[i].period.replace(' · 12 yrs', '')}`,
      uk: `${m.cyr} · ${uk.missions[i].period.replace(' · 12 років', '')}`,
    },
  })),
  { id: 'achievements', sign: 'UNLOCKED', label: { en: 'TROPHIES', uk: 'ТРОФЕЇ' }, color: '#ffb000', side: 'right', wide: true },
  { id: 'radar', sign: 'RADAR', label: { en: 'SCANNING', uk: 'СКАНУВАННЯ' }, color: '#39ff9f', side: 'left', wide: true },
  { id: 'contact', sign: 'NEXT MISSION?', label: { en: 'CONTINUE?', uk: 'НАСТУПНА МІСІЯ' }, color: '#ff2a6d', side: 'right' },
]

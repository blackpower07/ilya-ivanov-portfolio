// Projects. Edit titles, descriptions and the order of shots here.
// clip(id): media/v/<id>*.mp4, made by /Volumes/Crucial X6/_tools/film-look (steady, 25 fps, last seconds dissolve into the first so it loops)
//   src 1920 · md 1280 · xl 2560 (10-bit, only where a clip runs the full width) · frame 720, for the film in the hero
//   fx: which part stays when a narrow card crops the picture, 0 = left, 1 = right · xf: length of that dissolve, seconds
// photo(file): media/s/<file>.jpg 1800 · m/ 1100 · t/ 540. at = hour on the spot, date, where = place on the caption
// ru / fr / es: the same texts in the other languages. ROOT is "../" on the translated pages.
const R = window.ROOT || "", PAGE_LANG = document.documentElement.lang;
const clip = (id, { xl, ...extra } = {}) => ({
  type: "video", id, src: `${R}media/v/${id}.mp4`, md: `${R}media/v/${id}-md.mp4`, xl: xl ? `${R}media/v/${id}-xl.mp4` : "", poster: `${R}media/v/${id}.jpg`,
  frame: `${R}media/v/${id}-sm.mp4`, framePoster: `${R}media/v/${id}-sm.jpg`, fx: 0.5, xf: 0.8, ...extra,
});
const PLACES = {
  cappadocia: { en: "Cappadocia", ru: "Каппадокия", fr: "Cappadoce", es: "Capadocia" },
  uchisar: { en: "Uçhisar", ru: "Учхисар" },
  batumi: { en: "Batumi", ru: "Батуми", fr: "Batoumi" },
  etretat: { en: "Étretat", ru: "Этрета" },
  porto: { en: "Porto", ru: "Порту", es: "Oporto" },
  roca: { en: "Cabo da Roca", ru: "Мыс Рока" },
  montenegro: { en: "Montenegro", ru: "Черногория", fr: "Monténégro" },
  blacklake: { en: "Black Lake", ru: "Чёрное озеро", fr: "Lac Noir", es: "Lago Negro" },
  kotor: { en: "Bay of Kotor", ru: "Которский залив", fr: "Bouches de Kotor", es: "Bahía de Kotor" },
  lehavre: { en: "Le Havre", ru: "Гавр", es: "El Havre" },
  amsterdam: { en: "Amsterdam", ru: "Амстердам", es: "Ámsterdam" },
  georgia: { en: "Georgia", ru: "Грузия", fr: "Géorgie" },
  budapest: { en: "Budapest", ru: "Будапешт" },
  serbia: { en: "Serbia", ru: "Сербия", fr: "Serbie" },
  oslo: { en: "Oslo", ru: "Осло" },
  venice: { en: "Venice", ru: "Венеция", fr: "Venise", es: "Venecia" },
  bologna: { en: "Bologna", ru: "Болонья", fr: "Bologne", es: "Bolonia" },
  ronda: { en: "Ronda", ru: "Ронда" },
  sitges: { en: "Sitges", ru: "Ситжес" },
  cadiz: { en: "Cádiz", ru: "Кадис", fr: "Cadix" },
  ursa: { en: "Praia da Ursa", ru: "Прая-да-Урса" },
  northsea: { en: "North Sea", ru: "Северное море", fr: "Mer du Nord", es: "Mar del Norte" },
  tbilisi: { en: "Tbilisi", ru: "Тбилиси", fr: "Tbilissi", es: "Tiflis" },
  stefan: { en: "Sveti Stefan", ru: "Свети-Стефан" },
  istanbul: { en: "Istanbul", ru: "Стамбул", es: "Estambul" },
  england: { en: "England", ru: "Англия", fr: "Angleterre", es: "Inglaterra" },
  signagi: { en: "Signagi", ru: "Сигнахи", fr: "Sighnaghi", es: "Signagi" },
};
const photo = (file, where, date, at, extra = {}) => ({
  type: "photo", id: file, src: `${R}media/s/${file}.jpg`, md: `${R}media/s/m/${file}.jpg`, thumb: `${R}media/s/t/${file}.jpg`,
  where: PLACES[where][PAGE_LANG] || PLACES[where].en, date, at, ...extra,
});

window.PROJECTS = [
  {
    id: "montenegro", group: "film",
    title: "Montenegro, Sea to Peaks",
    kind: "Travel film",
    place: "Montenegro",
    desc: "A sunset over the Bay of Kotor, the bare ridges of Durmitor, the Black Lake, Sveti Stefan, and the same bay once its lights are on.",
    ru: { title: "Черногория: от моря до вершин", kind: "Тревел-фильм", place: "Черногория", desc: "Закат над Которским заливом, голые хребты Дурмитора, Чёрное озеро, Свети-Стефан и тот же залив, когда зажглись огни." },
    fr: { title: "Le Monténégro, de la mer aux sommets", kind: "Film de voyage", place: "Monténégro", desc: "Un coucher de soleil sur les bouches de Kotor, les crêtes nues du Durmitor, le lac Noir, Sveti Stefan, puis la même baie une fois les lumières allumées." },
    es: { title: "Montenegro, del mar a las cumbres", kind: "Vídeo de viaje", place: "Montenegro", desc: "Un atardecer sobre la bahía de Kotor, las crestas desnudas del Durmitor, el lago Negro, Sveti Stefan y la misma bahía con las luces encendidas." },
    media: [clip("mn-gold", { fx: .62 }), clip("mn-durm", { fx: .3 }), clip("mn-lake", { fx: .72 }), clip("mn-stefan", { fx: .55, xf: .6 }), clip("mn-night", { fx: .6 })],
  },
  {
    id: "paris", group: "film",
    title: "Paris When the Lamps Come On",
    kind: "City film",
    place: "Paris",
    desc: "The short time between day and night: the Eiffel Tower over the Seine, Pont Alexandre III and the Grand Palais lighting up.",
    ru: { title: "Париж, когда включают фонари", kind: "Городской фильм", place: "Париж", desc: "Короткое время между днём и ночью: Эйфелева башня над Сеной, мост Александра III и Гран-Пале, где загорается свет." },
    fr: { title: "Paris quand les lampes s'allument", kind: "Film de ville", place: "Paris", desc: "Le court moment entre le jour et la nuit : la tour Eiffel au-dessus de la Seine, le pont Alexandre III et le Grand Palais qui s'illumine." },
    es: { title: "París cuando se encienden las farolas", kind: "Vídeo de ciudad", place: "París", desc: "Ese rato corto entre el día y la noche: la torre Eiffel sobre el Sena, el puente Alejandro III y el Grand Palais iluminándose." },
    media: [clip("pa-seine", { fx: .69, xf: .5 }), clip("pa-alex", { fx: .32 }), clip("pa-gold", { fx: .5, xf: .5 })],
  },
  {
    id: "portugal", group: "film",
    title: "The Atlantic Edge",
    kind: "Travel film",
    place: "Portugal",
    desc: "The lighthouse of Porto in the last sun, the rocks below Cabo da Roca, where Europe ends, and a beach that is still pink.",
    ru: { title: "Край Атлантики", kind: "Тревел-фильм", place: "Португалия", desc: "Маяк Порту в последнем солнце, скалы под мысом Рока, где кончается Европа, и пляж, пока он ещё розовый." },
    fr: { title: "Au bord de l'Atlantique", kind: "Film de voyage", place: "Portugal", desc: "Le phare de Porto dans le dernier soleil, les rochers sous le Cabo da Roca, là où finit l'Europe, et une plage encore rose." },
    es: { title: "El borde del Atlántico", kind: "Vídeo de viaje", place: "Portugal", desc: "El faro de Oporto con el último sol, las rocas bajo el Cabo da Roca, donde acaba Europa, y una playa todavía rosa." },
    media: [clip("pt-light", { fx: .8, xl: 1 }), clip("pt-roca", { xl: 1 }), clip("pt-ursa", { fx: .35, xl: 1 }), clip("pt-waves", { fx: .65, xl: 1 })],
  },
  {
    id: "caucasus", group: "film",
    title: "The Road Through the Caucasus",
    kind: "Travel film",
    place: "Georgia · Armenia",
    desc: "Clouds sliding down a green gorge, Jvari on its hill, the monastery above Lake Sevan, and Yerevan in the evening haze.",
    ru: { title: "Дорога через Кавказ", kind: "Тревел-фильм", place: "Грузия · Армения", desc: "Облака сползают в зелёное ущелье, Джвари стоит на холме, монастырь смотрит на Севан, а Ереван тонет в вечерней дымке." },
    fr: { title: "La route du Caucase", kind: "Film de voyage", place: "Géorgie · Arménie", desc: "Les nuages glissent dans une gorge verte, Djvari se tient sur sa colline, le monastère veille sur le lac Sevan et Erevan se perd dans la brume du soir." },
    es: { title: "El camino del Cáucaso", kind: "Vídeo de viaje", place: "Georgia · Armenia", desc: "Las nubes bajan por una garganta verde, Yvari se alza en su colina, el monasterio mira al lago Seván y Ereván se pierde en la bruma de la tarde." },
    media: [clip("ca-gorge", { fx: .6 }), clip("ca-jvari", { fx: .5 }), clip("ca-sevan", { fx: .6, xf: .5 }), clip("ca-sun", { fx: .4 })],
  },
  {
    id: "amsterdam", group: "film",
    title: "Amsterdam After Sunset",
    kind: "City film",
    place: "Amsterdam",
    desc: "Gables under the street lamps, boats tied up for the night, and lights on black water.",
    ru: { title: "Амстердам после заката", kind: "Городской фильм", place: "Амстердам", desc: "Фасады под фонарями, лодки на ночной привязи и огни на чёрной воде." },
    fr: { title: "Amsterdam après le coucher du soleil", kind: "Film de ville", place: "Amsterdam", desc: "Des pignons sous les réverbères, des bateaux amarrés pour la nuit et des lumières sur l'eau noire." },
    es: { title: "Ámsterdam después del atardecer", kind: "Vídeo de ciudad", place: "Ámsterdam", desc: "Fachadas bajo las farolas, barcas amarradas para la noche y luces sobre el agua negra." },
    media: [clip("am-houses"), clip("am-blue", { fx: .4 }), clip("am-night", { fx: .3 })],
  },
  {
    id: "cappadocia", group: "film",
    title: "Cappadocia at Dawn",
    kind: "Drone film",
    place: "Türkiye",
    desc: "Five in the morning above the fairy chimneys: the balloons lift off together, and the sky fills up.",
    ru: { title: "Каппадокия на рассвете", kind: "Съёмка с дрона", place: "Турция", desc: "Пять утра над каменными грибами: шары взлетают вместе, и в небе становится тесно." },
    fr: { title: "La Cappadoce à l'aube", kind: "Film au drone", place: "Turquie", desc: "Cinq heures du matin au-dessus des cheminées de fées : les montgolfières décollent ensemble et le ciel se remplit." },
    es: { title: "Capadocia al amanecer", kind: "Vídeo con dron", place: "Turquía", desc: "Cinco de la mañana sobre las chimeneas de hadas: los globos despegan juntos y el cielo se llena." },
    media: [clip("kp-sky", { xl: 1 }), clip("kp-rise", { fx: .3, xl: 1 }), clip("kp-valley", { fx: .4, xl: 1 })],
  },
  // One day made of four years: hung by the hour. The hours are local time, checked against the camera's time zone.
  {
    id: "day", group: "day",
    title: "One Day Made of Four Years",
    kind: "Photo series",
    place: "2023–2026",
    desc: "Each photo hangs at the hour it was taken. The places and the years are different, the light agrees.",
    ru: { title: "Один день из четырёх лет", kind: "Фотосерия", place: "2023–2026", desc: "Каждый снимок висит на своём часу. Места и годы разные, а свет сходится." },
    fr: { title: "Un jour fait de quatre années", kind: "Série de photos", place: "2023–2026", desc: "Chaque photo est accrochée à l'heure où elle a été prise. Les lieux et les années changent, la lumière s'accorde." },
    es: { title: "Un día hecho de cuatro años", kind: "Serie de fotos", place: "2023–2026", desc: "Cada foto cuelga a la hora en que se hizo. Cambian los lugares y los años, la luz coincide." },
    media: [
      photo("tr-balloons", "cappadocia", "01.08.2023", "05:54"),
      photo("tr-uchisar", "uchisar", "31.07.2023", "10:29"),
      photo("ge-sea", "batumi", "10.02.2024", "13:04"),
      photo("fr-etretat", "etretat", "27.06.2026", "14:11"),
      photo("me-boats", "blacklake", "22.09.2025", "17:01", { v: 1 }),
      photo("me-gap", "montenegro", "17.09.2025", "18:32"),
      photo("me-dusk", "kotor", "16.09.2025", "19:21"),
      photo("fr-wheel", "lehavre", "27.06.2026", "21:58"),
      photo("nl-canal", "amsterdam", "04.06.2025", "22:37"),
    ],
  },
  // Contact sheet: horizontal frames lie on lengths of 35 mm film, upright ones on roll film (sheet.js cuts them by six and by five; a phone shows the first twelve horizontal ones)
  {
    id: "sheet", group: "sheet",
    title: "Contact Sheet",
    kind: "Photography",
    place: "Fujifilm",
    desc: "Twenty-eight more frames: Venice in fog and in sun, a dog on the North Sea, an old street in Tbilisi, a coat and a lot of wood in Oslo.",
    ru: { title: "Контактный лист", kind: "Фото", place: "Fujifilm", desc: "Ещё двадцать восемь кадров: Венеция в тумане и на солнце, собака на Северном море, старая улица в Тбилиси, пальто и много дерева в Осло." },
    fr: { title: "Planche-contact", kind: "Photographie", place: "Fujifilm", desc: "Vingt-huit images de plus : Venise dans la brume et au soleil, un chien sur la mer du Nord, une vieille rue de Tbilissi, un manteau et beaucoup de bois à Oslo." },
    es: { title: "Hoja de contactos", kind: "Fotografía", place: "Fujifilm", desc: "Veintiocho fotos más: Venecia con niebla y con sol, un perro en el mar del Norte, una calle vieja de Tiflis, un abrigo y mucha madera en Oslo." },
    media: [
      photo("ge-drive", "georgia", "10.02.2024"), photo("it-grand", "venice", "03.01.2024"), photo("nl-dog", "northsea", "01.06.2025"),
      photo("es-ronda", "ronda", "15.03.2024"), photo("nl-night", "amsterdam", "01.06.2025"), photo("me-stefan", "stefan", "18.09.2025"),
      photo("no-walk", "oslo", "26.05.2023", "", { v: 1 }), photo("it-fog", "venice", "02.01.2024", "", { v: 1 }), photo("ge-street", "tbilisi", "28.01.2024", "", { v: 1 }),
      photo("es-wave", "cadiz", "20.03.2024", "", { v: 1 }), photo("nl-bridge", "amsterdam", "01.06.2025", "", { v: 1 }),
      photo("no-bench", "oslo", "26.05.2023", "", { v: 1 }), photo("ge-balconies", "tbilisi", "02.02.2024", "", { v: 1 }), photo("nl-stairs", "amsterdam", "02.06.2025", "", { v: 1 }),
      photo("fr-lehavre", "lehavre", "27.06.2026", "", { v: 1 }), photo("it-portico", "bologna", "08.01.2024", "", { v: 1 }),
      photo("es-sitges", "sitges", "09.12.2023"), photo("it-gold", "venice", "03.01.2024"), photo("pt-foam", "ursa", "16.03.2024"),
      photo("rs-daisies", "serbia", "04.04.2024"), photo("hu-parliament", "budapest", "31.03.2024"), photo("me-night", "kotor", "16.09.2025"),
      photo("pt-vest", "ursa", "16.03.2024"), photo("tr-skyline", "istanbul", "08.08.2023"), photo("en-sheep", "england", "20.05.2023"),
      photo("tr-tunnel", "cappadocia", "31.07.2023"), photo("ge-roofs", "signagi", "21.01.2024"), photo("me-forest", "blacklake", "22.09.2025"),
    ],
  },
];

// Order of frames on the hero film: [project id, frame number inside the project]
window.STRIP = [
  ["montenegro", 0], ["portugal", 1], ["day", 7], ["paris", 0], ["cappadocia", 0], ["sheet", 0], ["caucasus", 0],
  ["amsterdam", 0], ["portugal", 0], ["day", 2], ["montenegro", 2], ["sheet", 1], ["cappadocia", 1], ["paris", 2],
  ["day", 6], ["caucasus", 1], ["amsterdam", 2], ["portugal", 2], ["sheet", 2], ["montenegro", 4], ["caucasus", 2],
  ["paris", 1], ["day", 8], ["portugal", 3], ["montenegro", 1], ["amsterdam", 1], ["cappadocia", 2],
];

// The edit on the page: seven suns, one point. sun = where the sun stands in the clip (share of the frame), t = seconds in the edit
window.CUT = [
  { ...clip("sun-lon", { xl: 1 }), sun: [0.5344, 0.4354], t: 3, raw: `${R}media/v/sun-lon-raw.mp4`, rawPoster: `${R}media/v/sun-lon-raw.jpg`, rs: [0.5298, 0.4447], a: [0.25, 7.84], w: "mxyywwvvvwvrvssrsrqrppoooopopnmmmmmnmmllmklkkkkkijjjjjjijiihihhighghghgggfgggfffff" },
  { ...clip("sun-ant", { xl: 1 }), sun: [0.5028, 0.3222], t: 2.4, raw: `${R}media/v/sun-ant-raw.mp4`, rawPoster: `${R}media/v/sun-ant-raw.jpg`, rs: [0.5178, 0.2228], a: [8.59, 6], w: "gghfheicjdbfagfffcebg9hcgfigihiijiiigjficiagcjfgejgihghggfjci9iegdfchdedgffffg" },
  { ...clip("sun-vil", { xl: 1 }), sun: [0.5224, 0.3762], t: 2.1, raw: `${R}media/v/sun-vil-raw.mp4`, rawPoster: `${R}media/v/sun-vil-raw.jpg`, rs: [0.5272, 0.3868], a: [15.09, 6], w: "88888bebipoakfhj9jdc988efa8aeehoockfe988ec9888eehltmhnfbl99aepqvrlg9cbf" },
  { ...clip("sun-wav", { xl: 1, xf: 0.4 }), sun: [0.5801, 0.3702], t: 1.9, raw: `${R}media/v/sun-wav-raw.mp4`, rawPoster: `${R}media/v/sun-wav-raw.jpg`, rs: [0.502, 0.2903], a: [21.59, 6], w: "omszitqfklqonjlounrtoprmmqoqjmsuvvmkolmtolrtupvvopuzhirgrqlklqtusr" },
  { ...clip("sun-yer", { xl: 1, xf: 0.6 }), sun: [0.5485, 0.332], t: 1.7, raw: `${R}media/v/sun-yer-raw.mp4`, rawPoster: `${R}media/v/sun-yer-raw.jpg`, rs: [0.367, 0.2491], a: [28.09, 6], w: "hfhfhffgeeeedddccdcdcddddefffffghffgefeefggfgggggfggggghfghfh" },
  { ...clip("sun-mne", { xl: 1, xf: 0.6 }), sun: [0.58, 0.3695], t: 1.5, raw: `${R}media/v/sun-mne-raw.mp4`, rawPoster: `${R}media/v/sun-mne-raw.jpg`, rs: [0.489, 0.5151], a: [34.59, 7], w: "defdfeffeedffefdedeeeeeeefefeeffdeeeededegfedeffedeeeeee" },
  { ...clip("sun-geo", { xl: 1, xf: 0.6 }), sun: [0.5797, 0.3709], t: 1.4, raw: `${R}media/v/sun-geo-raw.mp4`, rawPoster: `${R}media/v/sun-geo-raw.jpg`, rs: [0.5929, 0.4966], a: [42.09, 8], w: "iihjjlljjljmjkkmopoqppotpprrsqoroqoqrtsuuqqqvrsqpponqn" },
];

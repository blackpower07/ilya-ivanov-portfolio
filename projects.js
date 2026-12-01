// Projects. Edit titles and descriptions here.
// media: { type: "video" | "photo", src, poster }
//   video: src is a silent loop (1920 wide, media/v/<id>.mp4), poster its jpg.
//          frame/framePoster: the small 960px copy used on the film in the hero.
//   md: 1280 copy for the films grid; src (1920) plays in the viewer.
//   photo: src is a jpg ~1600px on the long side, thumb a 480px copy for the contact sheet. focus: 0 = keep bottom, 0.5 = centre, 1 = keep top.
// group: "film" goes to Films, "stills" to the contact sheet.
// ROOT is "../" on the Russian page (ru/index.html), empty on the English one
const R = window.ROOT || "";
const clip = (id, extra = {}) => ({
  type: "video", src: `${R}media/v/${id}.mp4`, md: `${R}media/v/${id}-md.mp4`, poster: `${R}media/v/${id}.jpg`,
  frame: `${R}media/v/${id}-sm.mp4`, framePoster: `${R}media/v/${id}-sm.jpg`, ...extra,
});
const still = (file, extra = {}) => ({ type: "photo", src: `${R}media/s/${file}.jpg`, thumb: `${R}media/s/t/${file}.jpg`, ...extra });

window.PROJECTS = [
  {
    id: "seven",
    group: "film",
    title: "Seven Mistakes",
    kind: "YouTube film",
    place: "France",
    desc: "A talking-head film for my own channel. Shot outdoors, cleaned of retakes and cut to a steady pace with chapter titles, B-roll and music.",
    ru: { title: "Семь ошибок", kind: "YouTube-ролик", place: "Франция", desc: "Говорящая голова для моего канала. Снято на улице, очищено от дублей и смонтировано в ровном темпе: титры глав, би-роллы и музыка." },
    media: [clip("seven")],
  },
  {
    id: "mne25",
    group: "film",
    title: "Me at 25",
    kind: "Short",
    place: "YouTube",
    desc: "A vertical short cut from a long vlog: a hook line in the first second, captions and a 9:16 frame. Russian-language channel.",
    ru: { title: "Мне 25", kind: "Шортс", place: "YouTube", desc: "Вертикальный шортс из длинного влога: крючок в первую секунду, субтитры и кадр 9:16. Русскоязычный канал." },
    media: [clip("mne25", { vertical: true })],
  },
  {
    id: "home",
    group: "film",
    title: "Expectations and Reality",
    kind: "YouTube vlog",
    place: "France",
    desc: "A vlog about moving abroad, filmed at home in warm practical light and cut as an honest conversation.",
    ru: { title: "Ожидания и реальность", kind: "YouTube-влог", place: "Франция", desc: "Влог о переезде: снято дома в тёплом практическом свете и смонтировано как честный разговор." },
    media: [clip("home")],
  },
  {
    id: "seine",
    group: "film",
    title: "A Town on the Seine",
    kind: "Vlog",
    place: "Carrières-sur-Seine",
    desc: "A walk through a small town on the Seine from golden hour to blue hour: rooftops, the church, swans on the river and the willows along the bank.",
    ru: { title: "Городок на Сене", kind: "Влог", place: "Карьер-сюр-Сен", desc: "Прогулка по маленькому городу на Сене от золотого часа до синего: крыши, церковь, лебеди на реке и ивы вдоль берега." },
    media: [clip("terrace"), clip("church"), clip("swan"), clip("willow"), clip("suburb")],
  },
  {
    id: "paris",
    group: "film",
    title: "Paris, Autumn",
    kind: "Reel",
    place: "Paris",
    desc: "A short reel about Paris in October: yellow parks, the elevated metro, the Eiffel Tower and the Seine at sunset.",
    ru: { title: "Париж, осень", kind: "Рилс", place: "Париж", desc: "Короткий рилс о Париже в октябре: жёлтые парки, надземное метро, Эйфелева башня и Сена на закате." },
    media: [clip("park"), clip("metro"), clip("eiffel"), clip("seine"), clip("institut")],
  },
  {
    id: "stills",
    group: "stills",
    title: "Between the City and the River",
    kind: "Photography",
    place: "Paris · Rome",
    desc: "Stills from walks and shoots: blue hour in a sleeping town, the moon over the Seine, Paris in autumn light.",
    ru: { title: "Между городом и рекой", kind: "Фото", place: "Париж · Рим", desc: "Кадры с прогулок и съёмок: синий час в спящем городке, луна над Сеной, Париж в осеннем свете." },
    media: [
      still("rome", { focus: 0.7 }), still("night-0896"), still("night-9984"), still("terrace"),
      still("church"), still("swan"), still("night-0895"), still("eiffel"),
      still("willow"), still("park"), still("institut"), still("seine"),
    ],
  },
];

// Order of frames on the hero film: [project id, frame number inside the project]
window.STRIP = [
  ["seven", 0], ["paris", 0], ["seine", 0], ["mne25", 0], ["paris", 2],
  ["seine", 2], ["home", 0], ["paris", 1], ["seine", 1], ["stills", 2],
  ["paris", 3], ["seine", 3], ["stills", 0], ["paris", 4], ["seine", 4], ["stills", 1],
];

// Projects. Edit titles and descriptions here.
// media: { type: "video" | "photo", src, poster }
//   video: src is a silent loop (1920 wide, media/v/<id>.mp4), poster its jpg.
//          frame/framePoster: the small 960px copy used on the film in the hero.
//   photo: src is a jpg ~1600px on the long side. focus: 0 = keep bottom, 0.5 = centre, 1 = keep top.
// group: "film" goes to Films, "stills" to the contact sheet.
const clip = (id, extra = {}) => ({
  type: "video", src: `media/v/${id}.mp4`, poster: `media/v/${id}.jpg`,
  frame: `media/v/${id}-sm.mp4`, framePoster: `media/v/${id}-sm.jpg`, ...extra,
});
const still = (file, extra = {}) => ({ type: "photo", src: `media/s/${file}.jpg`, ...extra });

window.PROJECTS = [
  {
    id: "seven",
    group: "film",
    title: "Seven Mistakes",
    kind: "YouTube film",
    place: "France",
    desc: "A talking-head film for my own channel. Shot outdoors, cleaned of retakes and cut to a steady pace with chapter titles, B-roll and music.",
    media: [clip("seven")],
  },
  {
    id: "mne25",
    group: "film",
    title: "Me at 25",
    kind: "Short",
    place: "YouTube",
    desc: "A vertical short cut from a long vlog: a hook line in the first second, captions and a 9:16 frame. Russian-language channel.",
    media: [clip("mne25", { vertical: true })],
  },
  {
    id: "home",
    group: "film",
    title: "Expectations and Reality",
    kind: "YouTube vlog",
    place: "France",
    desc: "A vlog about moving abroad, filmed at home in warm practical light and cut as an honest conversation.",
    media: [clip("home")],
  },
  {
    id: "seine",
    group: "film",
    title: "A Town on the Seine",
    kind: "Vlog",
    place: "Carrières-sur-Seine",
    desc: "A walk through a small town on the Seine from golden hour to blue hour: rooftops, the church, swans on the river and the willows along the bank.",
    media: [clip("terrace"), clip("church"), clip("swan"), clip("willow"), clip("suburb")],
  },
  {
    id: "paris",
    group: "film",
    title: "Paris, Autumn",
    kind: "Reel",
    place: "Paris",
    desc: "A short reel about Paris in October: yellow parks, the elevated metro, the Eiffel Tower and the Seine at sunset.",
    media: [clip("park"), clip("metro"), clip("eiffel"), clip("seine"), clip("institut")],
  },
  {
    id: "stills",
    group: "stills",
    title: "Between the City and the River",
    kind: "Photography",
    place: "Paris · Rome",
    desc: "Stills from walks and shoots: blue hour in a sleeping town, the moon over the Seine, Paris in autumn light.",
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

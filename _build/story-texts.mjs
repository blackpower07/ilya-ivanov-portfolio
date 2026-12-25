// The personal story: story/, ru/story/, fr/story/, es/story/. The words are his own, from the film "7 стран за 5 лет", shortened.
// lands: [code, clip, share of the width that must stay in view on a phone, year or "now", date on the print, name, words]
const L = [["LT", "sun-vil", 52, "2022", ""], ["PL", "st-pl", 24, "2022", ""], ["ES", "st-es", 58, "2022", "09.07.2022"], ["GB", "sun-lon", 49, "2023", "20.04.2023"], ["GE", "ca-gorge", 52, "2024", "10.02.2024"], ["FR", "pa-seine", 60, "now", "27.06.2026"]];
const lands = (now, rows) => L.map(([code, clip, x, y, d], i) => ({ code, clip, x, year: y === "now" ? now : y, date: d, name: rows[i][0], text: rows[i][1], alt: rows[i][2] }));
export const STORY = {
  ru: {
    title: "Семь стран за пять лет. Илья Иванов", descr: "Моя история: один билет, один рюкзак и граница за границей.", name: "Илья Иванов", langLabel: "Язык",
    h1a: "Семь стран", h1b: "за пять лет", coverText: "В 2022 году я уехал с одним рюкзаком и билетом в одну сторону.", hint: "Листайте: за линией другая страна", railLabel: "Страны",
    lands: lands("сейчас", [
      ["Литва", "Первая страна. Ни плана, ни надежд: просто купил билет и уехал.", "Илья в лодке на озере, Литва"],
      ["Польша", "Потом приехал к подруге. Плана всё ещё не было.", "Ботинок на траве в инее, Польша"],
      ["Испания", "Здесь я получил первые документы. А Барселона мне не понравилась: я думал, все страны в Европе плюс-минус одинаковые. Никогда я так не ошибался.", "Илья на ветру над Монтсерратом"],
      ["Англия", "Решил, что дело в языке. В стране предпринимателей впервые в жизни пошёл на работу. Только появились друзья, и я опять сменил страну.", "Илья накрыл голову газетой, Лондон"],
      ["Грузия", "Прожил почти год. Друзья, работа, жильё: каждый раз с нуля. У тебя нигде нет вещей, ты везде чужой.", "Илья за рулём, Грузия"],
      ["Франция", "Ехал с мыслью, что в Испании опять что-то не так. Потом понял, что дело было не в ней.", "Илья на берегу, Этрета"]]),
    ansLead: "Причины всегда были разные: работа, виза, деньги.", c5: "Я думал, что ищу идеальную страну. А её не существует. На самом деле я искал себя.",
    c6b: "Возможно, ты просто ещё не нашёл место, где захочешь распаковать чемодан до конца. Я тоже ищу.", endWork: "Мои фильмы и фото", endMake: "Хочу такую историю о себе", altEnd: "Илья со спины над равниной, вдали снежные горы",
  },
  en: {
    title: "Seven countries in five years. Ilya Ivanov", descr: "My story: one ticket, one backpack and border after border.", name: "Ilya Ivanov", langLabel: "Language",
    h1a: "Seven countries", h1b: "in five years", coverText: "In 2022 I left with one backpack and a one-way ticket.", hint: "Scroll: there is another country behind the line", railLabel: "Countries",
    lands: lands("now", [
      ["Lithuania", "The first country. No plan and no hopes: I just bought a ticket and left.", "Ilya in a boat on a lake, Lithuania"],
      ["Poland", "Then I came to a friend's place. There was still no plan.", "A boot on frosted grass, Poland"],
      ["Spain", "I got my first papers here. And I didn't like Barcelona: I thought all the countries in Europe were more or less the same. I have never been so wrong.", "Ilya in the wind above Montserrat"],
      ["England", "I decided it was the language. In a country of entrepreneurs I got the first job of my life. I'd only just made friends, and I changed countries again.", "Ilya with a newspaper over his head, London"],
      ["Georgia", "I stayed almost a year. Friends, work, a home: from zero every time. You have no things anywhere, and you're a stranger everywhere.", "Ilya at the wheel, Georgia"],
      ["France", "I came thinking something was wrong with Spain again. Later I understood it wasn't about Spain.", "Ilya on the coast, Étretat"]]),
    ansLead: "There was always a different reason: work, a visa, money.", c5: "I thought I was looking for the perfect country. There isn't one. I was looking for myself.",
    c6b: "Maybe you just haven't found the place where you'll want to unpack your suitcase all the way. I'm still looking too.", endWork: "My films and photos", endMake: "I want a story like this about me", altEnd: "Ilya from behind above a plain, snowy mountains far away",
  },
  fr: {
    title: "Sept pays en cinq ans. Ilya Ivanov", descr: "Mon histoire : un billet, un sac à dos et une frontière après l'autre.", name: "Ilya Ivanov", langLabel: "Langue",
    h1a: "Sept pays", h1b: "en cinq ans", coverText: "En 2022, je suis parti avec un sac à dos et un aller simple.", hint: "Faites défiler : derrière la ligne, un autre pays", railLabel: "Pays",
    lands: lands("maintenant", [
      ["Lituanie", "Le premier pays. Ni plan ni espoirs : j'ai acheté un billet et je suis parti.", "Ilya dans une barque sur un lac, Lituanie"],
      ["Pologne", "Puis je suis arrivé chez une amie. Il n'y avait toujours pas de plan.", "Une chaussure sur l'herbe givrée, Pologne"],
      ["Espagne", "J'y ai eu mes premiers papiers. Et Barcelone ne m'a pas plu : je croyais que tous les pays d'Europe se ressemblaient. Je ne me suis jamais autant trompé.", "Ilya dans le vent au-dessus de Montserrat"],
      ["Angleterre", "J'ai décidé que c'était la langue. Au pays des entrepreneurs, j'ai eu le premier emploi de ma vie. Je venais de me faire des amis, et j'ai encore changé de pays.", "Ilya, un journal sur la tête, Londres"],
      ["Géorgie", "J'y suis resté presque un an. Les amis, le travail, un toit : chaque fois de zéro. Tu n'as d'affaires nulle part, tu es partout un étranger.", "Ilya au volant, Géorgie"],
      ["France", "Je suis venu en me disant qu'en Espagne, encore une fois, quelque chose n'allait pas. Plus tard, j'ai compris que ça ne venait pas d'elle.", "Ilya sur la côte, Étretat"]]),
    ansLead: "Il y avait toujours une raison différente : le travail, un visa, l'argent.", c5: "Je croyais chercher le pays idéal. Il n'existe pas. Je me cherchais moi-même.",
    c6b: "Peut-être que tu n'as simplement pas encore trouvé l'endroit où tu voudras défaire ta valise jusqu'au bout. Moi aussi, je cherche.", endWork: "Mes films et mes photos", endMake: "Je veux une histoire comme celle-ci", altEnd: "Ilya de dos au-dessus d'une plaine, des montagnes enneigées au loin",
  },
  es: {
    title: "Siete países en cinco años. Ilya Ivanov", descr: "Mi historia: un billete, una mochila y una frontera tras otra.", name: "Ilya Ivanov", langLabel: "Idioma",
    h1a: "Siete países", h1b: "en cinco años", coverText: "En 2022 me fui con una mochila y un billete de ida.", hint: "Baja: detrás de la línea hay otro país", railLabel: "Países",
    lands: lands("ahora", [
      ["Lituania", "El primer país. Ni plan ni esperanzas: compré un billete y me fui.", "Ilya en una barca en un lago, Lituania"],
      ["Polonia", "Luego llegué a casa de una amiga. Seguía sin haber plan.", "Una bota sobre la hierba helada, Polonia"],
      ["España", "Aquí conseguí mis primeros papeles. Y Barcelona no me gustó: pensaba que todos los países de Europa eran más o menos iguales. Nunca me he equivocado tanto.", "Ilya al viento sobre Montserrat"],
      ["Inglaterra", "Decidí que era el idioma. En un país de emprendedores conseguí el primer trabajo de mi vida. Acababa de hacer amigos y volví a cambiar de país.", "Ilya con un periódico en la cabeza, Londres"],
      ["Georgia", "Me quedé casi un año. Amigos, trabajo, casa: cada vez desde cero. No tienes cosas en ningún sitio y en todas partes eres un extraño.", "Ilya al volante, Georgia"],
      ["Francia", "Vine pensando que en España otra vez algo no iba bien. Después entendí que el problema no era España.", "Ilya en la costa, Étretat"]]),
    ansLead: "Siempre había un motivo distinto: el trabajo, un visado, el dinero.", c5: "Creía que buscaba el país ideal. No existe. Me buscaba a mí mismo.",
    c6b: "Quizá todavía no has encontrado el lugar donde querrás deshacer la maleta del todo. Yo también lo busco.", endWork: "Mis películas y fotos", endMake: "Quiero una historia así sobre mí", altEnd: "Ilya de espaldas sobre una llanura, montañas nevadas a lo lejos",
  },
};

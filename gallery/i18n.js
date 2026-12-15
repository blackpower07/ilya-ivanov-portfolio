/* Gallery texts in four languages. Language: ?l= in the link, else the visitor's own choice
   (saved), else the browser language, else English. */
(function () {
  "use strict";
  var LANGS = ["ru", "en", "fr", "es"];
  var T = {
    ru: {
      name: "Илья Иванов", fav: "Избранное", dlAll: "Скачать всё", dlFolder: "Скачать папку", download: "Скачать",
      openDisk: "Открыть на Диске", gallery: "Галерея", openCover: "Открыть обложку",
      locked: "<b>Это превью.</b> Полные файлы без знаков откроются после оплаты. Отметьте сердцем кадры, которые нравятся, — и отправьте мне список.",
      writeIlya: "Написать Илье", write: "Написать", folders: "Папки", loading: "Загружаю…",
      foot: "Снято и отобрано вручную. Если что-то не скачивается — напишите мне, пришлю иначе.",
      errTitle: "Галерея<br>не открылась", errText: "Ссылка устарела или папка закрыта. Напишите мне — пришлю новую.",
      errNotFound: "Папка не найдена: возможно, доступ по ссылке закрыли. Напишите мне — пришлю новую.",
      err429: "Яндекс Диск просит подождать минуту. Обновите страницу чуть позже.",
      view: "Просмотр", addFav: "В избранное", inFav: "В избранном", yaPlayer: "В плеере Яндекса ↗",
      close: "Закрыть", prev: "Предыдущее", next: "Следующее", remove: "Убрать",
      favNote: "Отметьте кадры сердцем и отправьте мне список — например, для ретуши или печати.",
      copyList: "Скопировать список", sendMail: "Отправить письмом", listCopied: "Список скопирован",
      dlStarted: "Скачивание началось", dlFailed: "Не получилось — откройте на Диске",
      zipToast: "Архив собирается — скачивание начнётся само", favSubject: "Избранное", paySubject: "Оплата",
      all: "Все", mFolder: "Папка", mPhotos: "Фото", mVideos: "Видео", mFiles: "Файлы", mSize: "Объём", sizeFrom: "от ", mUpdated: "Обновлено",
      video: "Видео", open: "Открыть", empty: "Здесь пока пусто",
      noPreview: "Превью нет. Файл можно скачать.", noPreviewFile: "Для этого файла нет превью. Его можно скачать.",
      watch: "Смотреть", stall: "Тяжёлый файл, подгружается медленно.", stallBtn: "Плавнее в плеере Яндекса ↗",
      ndVideo: "Это видео откроется после оплаты.<br>Напишите мне — пришлю полную версию.",
      rawVideo: "Это исходник с камеры — браузер его не покажет.<br>Посмотрите в плеере Яндекс Диска или скачайте файл.",
      watchOnYa: "Смотреть на Яндекс Диске ↗",
      units: ["Б", "КБ", "МБ", "ГБ", "ТБ"], locale: "ru-RU",
      // link maker (Ilya's page)
      mkKicker: "Для фотографа", mkTitle: "Ссылка<br>для клиента", fLink: "Публичная ссылка Яндекс Диска",
      fTitle: "Название (необязательно — иначе имя папки)", fTitlePh: "Анна и Максим, Париж",
      fKicker: "Подпись сверху (необязательно)", fKickerPh: "Свадьба · октябрь 2025",
      fCover: "Обложка — имя файла (необязательно, иначе первое фото)",
      fLang: "Язык галереи для клиента", langAuto: "Авто — по языку браузера клиента",
      wm: "Водяной знак", wmSub: "«ILYA IVANOV · PREVIEW» поверх всех фото и видео",
      nd: "Без скачивания", ndSub: "Клиент смотрит и отмечает избранное, кнопок «Скачать» нет",
      hint: "До оплаты кладите в папку копии со знаком, сделанные скриптом <span class=\"mono\">make-proofs</span>: тогда оригиналы вообще не попадают в открытый доступ. После оплаты — новая ссылка на папку с оригиналами, без галочек.",
      outLabel: "Ссылка для клиента", copy: "Скопировать", linkCopied: "Ссылка скопирована",
      step1: "Загрузите фото в папку на Яндекс Диске.", step2: "«Поделиться» → «Скопировать ссылку».", step3: "Вставьте её сюда и отправьте клиенту то, что получилось.",
      errNotYa: "Это не похоже на ссылку Яндекс Диска", errFile: "Это ссылка на файл, а нужна ссылка на папку",
      errClosed: "Папка не открывается. Проверьте, что доступ по ссылке включён", langLabel: "Язык"
    },
    en: {
      name: "Ilya Ivanov", fav: "Favourites", dlAll: "Download all", dlFolder: "Download folder", download: "Download",
      openDisk: "Open on Yandex Disk", gallery: "Gallery", openCover: "Open the cover",
      locked: "<b>This is a preview.</b> Full files without the watermark unlock after payment. Heart the shots you like and send me the list.",
      writeIlya: "Write to Ilya", write: "Write to me", folders: "Folders", loading: "Loading…",
      foot: "Shot and selected by hand. If something won't download, write to me and I'll send it another way.",
      errTitle: "The gallery<br>didn't open", errText: "The link has expired or the folder is closed. Write to me and I'll send a new one.",
      errNotFound: "Folder not found: access by link may have been turned off. Write to me and I'll send a new link.",
      err429: "Yandex Disk asks to wait a minute. Please reload the page a little later.",
      view: "Viewer", addFav: "Add to favourites", inFav: "In favourites", yaPlayer: "Yandex player ↗",
      close: "Close", prev: "Previous", next: "Next", remove: "Remove",
      favNote: "Heart the shots you like and send me the list, for retouching or printing.",
      copyList: "Copy the list", sendMail: "Send by email", listCopied: "List copied",
      dlStarted: "Download started", dlFailed: "That didn't work. Try opening it on Yandex Disk",
      zipToast: "Packing the archive. The download will start by itself", favSubject: "Favourites", paySubject: "Payment",
      all: "All", mFolder: "Folder", mPhotos: "Photos", mVideos: "Videos", mFiles: "Files", mSize: "Size", sizeFrom: "from ", mUpdated: "Updated",
      video: "Video", open: "Open", empty: "Nothing here yet",
      noPreview: "No preview. The file can be downloaded.", noPreviewFile: "This file has no preview. You can download it.",
      watch: "Play", stall: "Heavy file, loading slowly.", stallBtn: "Smoother in the Yandex player ↗",
      ndVideo: "This video unlocks after payment.<br>Write to me and I'll send the full version.",
      rawVideo: "This is a camera original, too heavy for the browser.<br>Watch it in the Yandex Disk player or download the file.",
      watchOnYa: "Watch on Yandex Disk ↗",
      units: ["B", "KB", "MB", "GB", "TB"], locale: "en-GB",
      mkKicker: "For the photographer", mkTitle: "A link<br>for the client", fLink: "Public Yandex Disk link",
      fTitle: "Title (optional, otherwise the folder name)", fTitlePh: "Anna and Max, Paris",
      fKicker: "Line above the title (optional)", fKickerPh: "Wedding · October 2025",
      fCover: "Cover: file name (optional, otherwise the first photo)",
      fLang: "Gallery language for the client", langAuto: "Auto: the client's browser language",
      wm: "Watermark", wmSub: "“ILYA IVANOV · PREVIEW” over every photo and video",
      nd: "No downloads", ndSub: "The client can view and pick favourites, with no Download buttons",
      hint: "Before payment, put watermarked copies made with <span class=\"mono\">make-proofs</span> in the folder, so the originals are never public. After payment, send a new link to the originals folder, with both boxes unticked.",
      outLabel: "Link for the client", copy: "Copy", linkCopied: "Link copied",
      step1: "Upload the photos to a folder on Yandex Disk.", step2: "Share → Copy link.", step3: "Paste it here and send the result to the client.",
      errNotYa: "That doesn't look like a Yandex Disk link", errFile: "That's a link to a file. A folder link is needed",
      errClosed: "The folder won't open. Check that access by link is on", langLabel: "Language"
    },
    fr: {
      name: "Ilya Ivanov", fav: "Favoris", dlAll: "Tout télécharger", dlFolder: "Télécharger le dossier", download: "Télécharger",
      openDisk: "Ouvrir sur Yandex Disk", gallery: "Galerie", openCover: "Ouvrir la couverture",
      locked: "<b>Ceci est un aperçu.</b> Les fichiers complets sans filigrane seront disponibles après le paiement. Mettez un cœur sur les images qui vous plaisent et envoyez-moi la liste.",
      writeIlya: "Écrire à Ilya", write: "M'écrire", folders: "Dossiers", loading: "Chargement…",
      foot: "Photographié et sélectionné à la main. Si un fichier ne se télécharge pas, écrivez-moi, je vous l'enverrai autrement.",
      errTitle: "La galerie<br>ne s'ouvre pas", errText: "Le lien a expiré ou le dossier est fermé. Écrivez-moi, je vous en enverrai un nouveau.",
      errNotFound: "Dossier introuvable : l'accès par lien a peut-être été désactivé. Écrivez-moi, je vous enverrai un nouveau lien.",
      err429: "Yandex Disk demande de patienter une minute. Rechargez la page un peu plus tard.",
      view: "Visionneuse", addFav: "Ajouter aux favoris", inFav: "Dans les favoris", yaPlayer: "Lecteur Yandex ↗",
      close: "Fermer", prev: "Précédent", next: "Suivant", remove: "Retirer",
      favNote: "Mettez un cœur sur les images qui vous plaisent et envoyez-moi la liste, pour la retouche ou l'impression.",
      copyList: "Copier la liste", sendMail: "Envoyer par e-mail", listCopied: "Liste copiée",
      dlStarted: "Téléchargement lancé", dlFailed: "Échec. Ouvrez-le sur Yandex Disk",
      zipToast: "Préparation de l'archive. Le téléchargement démarrera tout seul", favSubject: "Favoris", paySubject: "Paiement",
      all: "Tout", mFolder: "Dossier", mPhotos: "Photos", mVideos: "Vidéos", mFiles: "Fichiers", mSize: "Taille", sizeFrom: "à partir de ", mUpdated: "Mis à jour",
      video: "Vidéo", open: "Ouvrir", empty: "Rien ici pour l'instant",
      noPreview: "Pas d'aperçu. Le fichier peut être téléchargé.", noPreviewFile: "Ce fichier n'a pas d'aperçu. Vous pouvez le télécharger.",
      watch: "Lire", stall: "Fichier lourd, chargement lent.", stallBtn: "Plus fluide dans le lecteur Yandex ↗",
      ndVideo: "Cette vidéo sera disponible après le paiement.<br>Écrivez-moi, je vous enverrai la version complète.",
      rawVideo: "C'est un fichier original de la caméra, trop lourd pour le navigateur.<br>Regardez-le dans le lecteur Yandex Disk ou téléchargez-le.",
      watchOnYa: "Regarder sur Yandex Disk ↗",
      units: ["o", "Ko", "Mo", "Go", "To"], locale: "fr-FR",
      mkKicker: "Pour le photographe", mkTitle: "Un lien<br>pour le client", fLink: "Lien public Yandex Disk",
      fTitle: "Titre (facultatif, sinon le nom du dossier)", fTitlePh: "Anna et Max, Paris",
      fKicker: "Ligne au-dessus du titre (facultatif)", fKickerPh: "Mariage · octobre 2025",
      fCover: "Couverture : nom du fichier (facultatif, sinon la première photo)",
      fLang: "Langue de la galerie pour le client", langAuto: "Auto : langue du navigateur du client",
      wm: "Filigrane", wmSub: "« ILYA IVANOV · PREVIEW » sur toutes les photos et vidéos",
      nd: "Sans téléchargement", ndSub: "Le client regarde et choisit ses favoris, sans boutons Télécharger",
      hint: "Avant le paiement, mettez dans le dossier des copies avec filigrane faites par <span class=\"mono\">make-proofs</span> : les originaux ne sont jamais publics. Après le paiement, envoyez un nouveau lien vers le dossier des originaux, sans cocher les cases.",
      outLabel: "Lien pour le client", copy: "Copier", linkCopied: "Lien copié",
      step1: "Mettez les photos dans un dossier sur Yandex Disk.", step2: "Partager → Copier le lien.", step3: "Collez-le ici et envoyez le résultat au client.",
      errNotYa: "Ce n'est pas un lien Yandex Disk", errFile: "C'est un lien vers un fichier, il faut un lien vers un dossier",
      errClosed: "Le dossier ne s'ouvre pas. Vérifiez que l'accès par lien est activé", langLabel: "Langue"
    },
    es: {
      name: "Ilya Ivanov", fav: "Favoritos", dlAll: "Descargar todo", dlFolder: "Descargar carpeta", download: "Descargar",
      openDisk: "Abrir en Yandex Disk", gallery: "Galería", openCover: "Abrir la portada",
      locked: "<b>Esto es una vista previa.</b> Los archivos completos sin marca de agua se desbloquean tras el pago. Marca con un corazón las fotos que te gusten y envíame la lista.",
      writeIlya: "Escribir a Ilya", write: "Escríbeme", folders: "Carpetas", loading: "Cargando…",
      foot: "Fotografiado y seleccionado a mano. Si algo no se descarga, escríbeme y te lo envío de otra forma.",
      errTitle: "La galería<br>no se abrió", errText: "El enlace ha caducado o la carpeta está cerrada. Escríbeme y te envío uno nuevo.",
      errNotFound: "Carpeta no encontrada: puede que se haya desactivado el acceso por enlace. Escríbeme y te envío un enlace nuevo.",
      err429: "Yandex Disk pide esperar un minuto. Vuelve a cargar la página un poco más tarde.",
      view: "Visor", addFav: "Añadir a favoritos", inFav: "En favoritos", yaPlayer: "Reproductor de Yandex ↗",
      close: "Cerrar", prev: "Anterior", next: "Siguiente", remove: "Quitar",
      favNote: "Marca con un corazón las fotos que te gusten y envíame la lista, para retoque o impresión.",
      copyList: "Copiar la lista", sendMail: "Enviar por correo", listCopied: "Lista copiada",
      dlStarted: "Descarga iniciada", dlFailed: "No ha funcionado. Ábrelo en Yandex Disk",
      zipToast: "Preparando el archivo. La descarga empezará sola", favSubject: "Favoritos", paySubject: "Pago",
      all: "Todo", mFolder: "Carpeta", mPhotos: "Fotos", mVideos: "Vídeos", mFiles: "Archivos", mSize: "Tamaño", sizeFrom: "desde ", mUpdated: "Actualizado",
      video: "Vídeo", open: "Abrir", empty: "Aquí no hay nada todavía",
      noPreview: "Sin vista previa. El archivo se puede descargar.", noPreviewFile: "Este archivo no tiene vista previa. Puedes descargarlo.",
      watch: "Reproducir", stall: "Archivo pesado, carga lenta.", stallBtn: "Más fluido en el reproductor de Yandex ↗",
      ndVideo: "Este vídeo se desbloquea tras el pago.<br>Escríbeme y te envío la versión completa.",
      rawVideo: "Es un original de la cámara, demasiado pesado para el navegador.<br>Míralo en el reproductor de Yandex Disk o descarga el archivo.",
      watchOnYa: "Ver en Yandex Disk ↗",
      units: ["B", "KB", "MB", "GB", "TB"], locale: "es-ES",
      mkKicker: "Para el fotógrafo", mkTitle: "Un enlace<br>para el cliente", fLink: "Enlace público de Yandex Disk",
      fTitle: "Título (opcional, si no, el nombre de la carpeta)", fTitlePh: "Anna y Max, París",
      fKicker: "Línea sobre el título (opcional)", fKickerPh: "Boda · octubre de 2025",
      fCover: "Portada: nombre del archivo (opcional, si no, la primera foto)",
      fLang: "Idioma de la galería para el cliente", langAuto: "Auto: idioma del navegador del cliente",
      wm: "Marca de agua", wmSub: "«ILYA IVANOV · PREVIEW» sobre todas las fotos y vídeos",
      nd: "Sin descargas", ndSub: "El cliente ve y elige favoritos, sin botones de Descargar",
      hint: "Antes del pago, pon en la carpeta copias con marca de agua hechas con <span class=\"mono\">make-proofs</span>: así los originales nunca son públicos. Tras el pago, envía un enlace nuevo a la carpeta de originales, sin marcar las casillas.",
      outLabel: "Enlace para el cliente", copy: "Copiar", linkCopied: "Enlace copiado",
      step1: "Sube las fotos a una carpeta en Yandex Disk.", step2: "Compartir → Copiar enlace.", step3: "Pégalo aquí y envía el resultado al cliente.",
      errNotYa: "No parece un enlace de Yandex Disk", errFile: "Es un enlace a un archivo; se necesita el de una carpeta",
      errClosed: "La carpeta no se abre. Comprueba que el acceso por enlace está activado", langLabel: "Idioma"
    }
  };

  function pick() {
    var p = new URLSearchParams(location.search).get("l");
    if (p && T[p]) return p;
    try { var s = localStorage.getItem("gal-lang"); if (s && T[s]) return s; } catch (e) {}
    var nav = (navigator.languages || [navigator.language || "en"]);
    for (var i = 0; i < nav.length; i++) { var c = String(nav[i]).slice(0, 2).toLowerCase(); if (T[c]) return c; }
    return "en";
  }
  var lang = pick();
  var dict = T[lang];

  window.I18N = {
    langs: LANGS, lang: lang,
    t: function (k) { return dict[k] != null ? dict[k] : (T.en[k] != null ? T.en[k] : k); },
    set: function (l) {
      if (!T[l]) return;
      try { localStorage.setItem("gal-lang", l); } catch (e) {}
      var u = new URL(location.href);
      if (u.searchParams.has("l")) u.searchParams.set("l", l);
      location.replace(u.toString());
    },
    apply: function (root) {
      var t = this.t;
      document.documentElement.lang = lang;
      (root || document).querySelectorAll("[data-i]").forEach(function (n) { n.textContent = t(n.getAttribute("data-i")); });
      (root || document).querySelectorAll("[data-ih]").forEach(function (n) { n.innerHTML = t(n.getAttribute("data-ih")); });
      (root || document).querySelectorAll("[data-ia]").forEach(function (n) { n.setAttribute("aria-label", t(n.getAttribute("data-ia"))); });
      (root || document).querySelectorAll("[data-ip]").forEach(function (n) { n.setAttribute("placeholder", t(n.getAttribute("data-ip"))); });
    }
  };
})();

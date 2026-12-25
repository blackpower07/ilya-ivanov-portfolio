// Strings the scripts need (app.js, day.js, sheet.js). {mail} and {name} are filled in on the page.
export const UI = {
  en: {
    openNow: "Open the project now on the film", play: "Play the film", pause: "Pause the film", open: "Open the project",
    photo: "photograph", errName: "Tell me what to call you", errContact: "Leave an email or a Telegram username",
    errTypo: "Looks like a typo: an email like name@mail.com or a username like @name",
    sending: "Sending…", send: "Send the brief", got: "Got it.",
    fail: 'Couldn\'t send it. Write to <a class="link" href="mailto:{mail}">{mail}</a> or try again.',
    subject: "Brief from the site: ",
    sentTitle: "Brief received!", sentText: "Thank you, {name}. I'll reply within a day and suggest a time for a call.", again: "Send another one",
  },
  ru: {
    openNow: "Открыть проект с плёнки", play: "Запустить плёнку", pause: "Остановить плёнку", open: "Открыть проект",
    photo: "фото", errName: "Напишите, как к вам обращаться", errContact: "Оставьте почту или ник в Телеграме",
    errTypo: "Похоже на опечатку: нужна почта вида name@mail.ru или ник вида @username",
    sending: "Отправляем…", send: "Отправить заявку", got: "Получено.",
    fail: 'Не получилось отправить. Напишите на <a class="link" href="mailto:{mail}">{mail}</a> или попробуйте ещё раз.',
    subject: "Заявка с сайта: ",
    sentTitle: "Заявка у меня!", sentText: "Спасибо, {name}. Отвечу в течение дня и предложу время для созвона.", again: "Отправить ещё одну",
  },
  fr: {
    openNow: "Ouvrir le projet affiché sur la pellicule", play: "Lancer la pellicule", pause: "Arrêter la pellicule", open: "Ouvrir le projet",
    photo: "photo", errName: "Dites-moi comment vous appeler", errContact: "Laissez un e-mail ou un pseudo Telegram",
    errTypo: "On dirait une faute de frappe : il faut un e-mail du type nom@mail.fr ou un pseudo du type @pseudo",
    sending: "Envoi…", send: "Envoyer la demande", got: "Bien reçu.",
    fail: 'L\'envoi n\'a pas marché. Écrivez à <a class="link" href="mailto:{mail}">{mail}</a> ou réessayez.',
    subject: "Demande depuis le site : ",
    sentTitle: "Demande reçue !", sentText: "Merci, {name}. Je réponds sous 24 heures et je propose un horaire pour un appel.", again: "En envoyer une autre",
  },
  es: {
    openNow: "Abrir el proyecto que está en la película", play: "Poner la película en marcha", pause: "Parar la película", open: "Abrir el proyecto",
    photo: "foto", errName: "Dime cómo te llamas", errContact: "Deja un correo o un usuario de Telegram",
    errTypo: "Parece una errata: hace falta un correo como nombre@mail.com o un usuario como @nombre",
    sending: "Enviando…", send: "Enviar la solicitud", got: "Recibido.",
    fail: 'No se ha podido enviar. Escribe a <a class="link" href="mailto:{mail}">{mail}</a> o inténtalo de nuevo.',
    subject: "Solicitud desde la web: ",
    sentTitle: "¡Solicitud recibida!", sentText: "Gracias, {name}. Respondo en un día y te propongo una hora para hablar.", again: "Enviar otra",
  },
};

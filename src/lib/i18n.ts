export type Lang = 'en' | 'es' | 'fr' | 'zh'

export const LANGUAGES: { code: Lang; label: string; native: string; voice: string }[] = [
  { code: 'en', label: 'English', native: 'English', voice: 'en-GB' },
  { code: 'es', label: 'Spanish', native: 'Español', voice: 'es-ES' },
  { code: 'fr', label: 'French', native: 'Français', voice: 'fr-FR' },
  { code: 'zh', label: 'Mandarin', native: '中文', voice: 'zh-CN' },
]

type Dict = Record<string, string>

/**
 * Focused translation set: the strings an older carer reads most — navigation,
 * the plain-language status view, and the accessibility settings. Deeper
 * configuration screens stay in English in this prototype.
 */
const STRINGS: Record<Lang, Dict> = {
  en: {
    'nav.home': 'Home',
    'nav.alerts': 'Alerts',
    'nav.prompts': 'Prompts',
    'nav.setup': 'Add tray',
    'nav.settings': 'Access',
    'tag.support': 'Item routine support',

    'status.title': 'Right now',
    'status.readStatus': 'Read status aloud',
    'status.reading': 'Reading…',
    'status.home': 'Home',
    'status.missing': 'Missing',
    'status.wrongTray': 'Wrong tray',
    'status.allHome': 'Everything is home',
    'status.nothing': 'No trays set up yet',

    'speak.onTray': '{item} is home on the tray.',
    'speak.removed': '{item} was taken at {time}.',
    'speak.missing': '{item} is missing.',
    'speak.wrong': '{item} is in the wrong tray.',
    'speak.allHome': 'All items are home. Nothing to worry about.',

    'settings.title': 'Accessibility',
    'settings.intro': 'Make Retrayce easier to see, hear and read.',
    'settings.largeText': 'Large text',
    'settings.largeTextHint': 'Bigger type across the whole app.',
    'settings.voice': 'Spoken status',
    'settings.voiceHint': 'Adds a button that reads item status out loud.',
    'settings.language': 'Language',
    'settings.preview': 'Preview',
    'settings.testVoice': 'Test the voice',
  },
  es: {
    'nav.home': 'Inicio',
    'nav.alerts': 'Alertas',
    'nav.prompts': 'Mensajes',
    'nav.setup': 'Añadir bandeja',
    'nav.settings': 'Acceso',
    'tag.support': 'Apoyo a la rutina de objetos',

    'status.title': 'Ahora mismo',
    'status.readStatus': 'Leer estado en voz alta',
    'status.reading': 'Leyendo…',
    'status.home': 'En su sitio',
    'status.missing': 'Ausente',
    'status.wrongTray': 'Bandeja equivocada',
    'status.allHome': 'Todo está en su sitio',
    'status.nothing': 'Aún no hay bandejas',

    'speak.onTray': 'Las {item} están en la bandeja.',
    'speak.removed': 'Se retiró {item} a las {time}.',
    'speak.missing': 'Falta {item}.',
    'speak.wrong': '{item} está en la bandeja equivocada.',
    'speak.allHome': 'Todos los objetos están en su sitio. No hay de qué preocuparse.',

    'settings.title': 'Accesibilidad',
    'settings.intro': 'Haz que Retrayce sea más fácil de ver, oír y leer.',
    'settings.largeText': 'Texto grande',
    'settings.largeTextHint': 'Letra más grande en toda la app.',
    'settings.voice': 'Estado hablado',
    'settings.voiceHint': 'Añade un botón que lee el estado en voz alta.',
    'settings.language': 'Idioma',
    'settings.preview': 'Vista previa',
    'settings.testVoice': 'Probar la voz',
  },
  fr: {
    'nav.home': 'Accueil',
    'nav.alerts': 'Alertes',
    'nav.prompts': 'Messages',
    'nav.setup': 'Ajouter',
    'nav.settings': 'Accès',
    'tag.support': 'Soutien de la routine des objets',

    'status.title': 'En ce moment',
    'status.readStatus': 'Lire le statut à voix haute',
    'status.reading': 'Lecture…',
    'status.home': 'À sa place',
    'status.missing': 'Absent',
    'status.wrongTray': 'Mauvais plateau',
    'status.allHome': 'Tout est à sa place',
    'status.nothing': 'Aucun plateau configuré',

    'speak.onTray': 'Les {item} sont sur le plateau.',
    'speak.removed': '{item} a été retiré à {time}.',
    'speak.missing': '{item} est introuvable.',
    'speak.wrong': '{item} est sur le mauvais plateau.',
    'speak.allHome': 'Tous les objets sont à leur place. Rien à signaler.',

    'settings.title': 'Accessibilité',
    'settings.intro': 'Rendez Retrayce plus facile à voir, entendre et lire.',
    'settings.largeText': 'Grand texte',
    'settings.largeTextHint': 'Texte plus grand dans toute l’application.',
    'settings.voice': 'Statut parlé',
    'settings.voiceHint': 'Ajoute un bouton qui lit le statut à voix haute.',
    'settings.language': 'Langue',
    'settings.preview': 'Aperçu',
    'settings.testVoice': 'Tester la voix',
  },
  zh: {
    'nav.home': '主页',
    'nav.alerts': '提醒',
    'nav.prompts': '语音提示',
    'nav.setup': '添加托盘',
    'nav.settings': '无障碍',
    'tag.support': '物品习惯辅助',

    'status.title': '当前状态',
    'status.readStatus': '朗读状态',
    'status.reading': '朗读中…',
    'status.home': '在托盘',
    'status.missing': '不见了',
    'status.wrongTray': '放错托盘',
    'status.allHome': '所有物品都在',
    'status.nothing': '尚未设置托盘',

    'speak.onTray': '{item}在托盘上。',
    'speak.removed': '{item}于{time}被拿走。',
    'speak.missing': '{item}不见了。',
    'speak.wrong': '{item}放在了错误的托盘里。',
    'speak.allHome': '所有物品都在托盘上，无需担心。',

    'settings.title': '无障碍',
    'settings.intro': '让 Retrayce 更易看、易听、易读。',
    'settings.largeText': '大字体',
    'settings.largeTextHint': '整个应用使用更大的文字。',
    'settings.voice': '语音状态',
    'settings.voiceHint': '添加一个朗读物品状态的按钮。',
    'settings.language': '语言',
    'settings.preview': '预览',
    'settings.testVoice': '测试语音',
  },
}

export function translate(lang: Lang, key: string, vars?: Record<string, string>) {
  let s = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v)
  return s
}

export const voiceFor = (lang: Lang) => LANGUAGES.find((l) => l.code === lang)?.voice ?? 'en-GB'

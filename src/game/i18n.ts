export interface LanguageOption {
  code: string;
  nativeName: string;
  englishName: string;
}

export const LANGUAGES_33: LanguageOption[] = [
  { code: 'uz', nativeName: 'O‘zbekcha', englishName: 'Uzbek' },
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish' },
  { code: 'kk', nativeName: 'Қазақша', englishName: 'Kazakh' },
  { code: 'ky', nativeName: 'Кыргызча', englishName: 'Kyrgyz' },
  { code: 'tg', nativeName: 'Тоҷикӣ', englishName: 'Tajik' },
  { code: 'tk', nativeName: 'Türkmençe', englishName: 'Turkmen' },
  { code: 'az', nativeName: 'Azərbaycan', englishName: 'Azerbaijani' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic' },
  { code: 'fa', nativeName: 'فارسی', englishName: 'Persian' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish' },
  { code: 'fr', nativeName: 'Français', englishName: 'French' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese' },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish' },
  { code: 'uk', nativeName: 'Українська', englishName: 'Ukrainian' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch' },
  { code: 'sv', nativeName: 'Svenska', englishName: 'Swedish' },
  { code: 'no', nativeName: 'Norsk', englishName: 'Norwegian' },
  { code: 'fi', nativeName: 'Suomi', englishName: 'Finnish' },
  { code: 'el', nativeName: 'Ελληνικά', englishName: 'Greek' },
  { code: 'ro', nativeName: 'Română', englishName: 'Romanian' },
  { code: 'cs', nativeName: 'Čeština', englishName: 'Czech' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian' },
  { code: 'ms', nativeName: 'Bahasa Melayu', englishName: 'Malay' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese' },
  { code: 'th', nativeName: 'ไทย', englishName: 'Thai' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese' },
  { code: 'zh', nativeName: '中文', englishName: 'Chinese' },
];

export type UiTextKey =
  | 'chooseLanguage'
  | 'createProfile'
  | 'creatorAccess'
  | 'playerName'
  | 'saveAndStart'
  | 'enterSavedProfile'
  | 'creatorCodePrompt'
  | 'unlockCreatorVip'
  | 'playLevel'
  | 'shop'
  | 'inventory'
  | 'pets'
  | 'quests'
  | 'friends'
  | 'ownerGift'
  | 'dailyGift'
  | 'avatar'
  | 'settings'
  | 'switchAccount'
  | 'online'
  | 'offline'
  | 'sendFriendRequest'
  | 'accept'
  | 'decline'
  | 'claimGift'
  | 'sendGift'
  | 'touchControls';

type TranslationPack = Record<UiTextKey, string>;

const UZ_PACK: TranslationPack = {
  chooseLanguage: 'Tilni Tanlang (33 ta til)',
  createProfile: 'Akkaunt Ochish / Kirish',
  creatorAccess: 'Creator Account · VIP Kod',
  playerName: 'O‘yinchi Ismi',
  saveAndStart: 'Profilni Saqlash va Boshlash',
  enterSavedProfile: 'Mavjud Profilga Kirish',
  creatorCodePrompt: 'Har kirishda Creator kodini kiritish mumkin (ixtiyoriy)',
  unlockCreatorVip: 'Creator VIP Ochish',
  playLevel: 'O‘YNASH · LEVEL',
  shop: 'Magazin',
  inventory: 'Inventar',
  pets: 'Petlar',
  quests: 'Vazifalar',
  friends: 'Do‘stlar',
  ownerGift: 'Owner Gift',
  dailyGift: 'Kunlik Sovg‘a',
  avatar: 'Avatar',
  settings: 'Sozlamalar',
  switchAccount: 'Akkaunt / Kod',
  online: 'Online',
  offline: 'Offline',
  sendFriendRequest: 'O‘rtoqlik Tashlash',
  accept: 'Qabul Qilish',
  decline: 'Rad Etish',
  claimGift: 'Sovg‘ani Olish',
  sendGift: 'Sovg‘a Tashlash',
  touchControls: 'Sensorli Boshqaruv (Telefon / Sensor PC)',
};

const EN_PACK: TranslationPack = {
  chooseLanguage: 'Choose Language (33 Languages)',
  createProfile: 'Create Account / Sign In',
  creatorAccess: 'Creator Account · VIP Code',
  playerName: 'Player Name',
  saveAndStart: 'Save Profile & Enter',
  enterSavedProfile: 'Continue Saved Profile',
  creatorCodePrompt: 'Enter Creator Passcode anytime on sign-in (optional)',
  unlockCreatorVip: 'Unlock Creator VIP',
  playLevel: 'PLAY LEVEL',
  shop: 'Shop',
  inventory: 'Inventory',
  pets: 'Pets',
  quests: 'Quests',
  friends: 'Friends',
  ownerGift: 'Owner Gift',
  dailyGift: 'Daily Gift',
  avatar: 'Avatar',
  settings: 'Settings',
  switchAccount: 'Account / Code',
  online: 'Online',
  offline: 'Offline',
  sendFriendRequest: 'Add Friend',
  accept: 'Accept',
  decline: 'Decline',
  claimGift: 'Claim Gift',
  sendGift: 'Send Gift',
  touchControls: 'Touch Controls (Phone & Touch PC)',
};

const RU_PACK: TranslationPack = {
  chooseLanguage: 'Выберите язык (33 языка)',
  createProfile: 'Создать аккаунт / Вход',
  creatorAccess: 'Creator Аккаунт · VIP Код',
  playerName: 'Имя игрока',
  saveAndStart: 'Сохранить и начать',
  enterSavedProfile: 'Войти в профиль',
  creatorCodePrompt: 'Код создателя можно ввести при каждом входе',
  unlockCreatorVip: 'Открыть Creator VIP',
  playLevel: 'ИГРАТЬ · УРОВЕНЬ',
  shop: 'Магазин',
  inventory: 'Инвентарь',
  pets: 'Питомцы',
  quests: 'Квесты',
  friends: 'Друзья',
  ownerGift: 'Owner Gift',
  dailyGift: 'Подарок дня',
  avatar: 'Аватар',
  settings: 'Настройки',
  switchAccount: 'Аккаунт / Код',
  online: 'Онлайн',
  offline: 'Офлайн',
  sendFriendRequest: 'Добавить в друзья',
  accept: 'Принять',
  decline: 'Отклонить',
  claimGift: 'Забрать подарок',
  sendGift: 'Отправить подарок',
  touchControls: 'Сенсорное управление',
};

const TR_PACK: TranslationPack = {
  chooseLanguage: 'Dil Seçin (33 Dil)',
  createProfile: 'Hesap Oluştur / Giriş',
  creatorAccess: 'Creator Hesabı · VIP Kod',
  playerName: 'Oyuncu Adı',
  saveAndStart: 'Kaydet ve Başla',
  enterSavedProfile: 'Kayıtlı Profile Gir',
  creatorCodePrompt: 'Creator kodunu her girişte girebilirsiniz',
  unlockCreatorVip: 'Creator VIP Aç',
  playLevel: 'OYNA · SEVİYE',
  shop: 'Mağaza',
  inventory: 'Envanter',
  pets: 'Evcil Hayvanlar',
  quests: 'Görevler',
  friends: 'Arkadaşlar',
  ownerGift: 'Owner Gift',
  dailyGift: 'Günlük Hediye',
  avatar: 'Avatar',
  settings: 'Ayarlar',
  switchAccount: 'Hesap / Kod',
  online: 'Çevrimiçi',
  offline: 'Çevrimdışı',
  sendFriendRequest: 'Arkadaş Ekle',
  accept: 'Kabul Et',
  decline: 'Reddet',
  claimGift: 'Hediyeyi Al',
  sendGift: 'Hediye Gönder',
  touchControls: 'Dokunmatik Kontroller',
};

const PARTIAL_PACKS: Record<string, Partial<TranslationPack>> = {
  kk: {
    chooseLanguage: 'Тілді таңдаңыз (33 тіл)',
    createProfile: 'Аккаунт ашу / Кіру',
    playLevel: 'ОЙНАУ · ДЕҢГЕЙ',
    shop: 'Дүкен',
    friends: 'Достар',
    online: 'Онлайн',
    offline: 'Офлайн',
  },
  ky: {
    chooseLanguage: 'Тилди тандаңыз (33 тил)',
    createProfile: 'Аккаунт ачуу / Кирүү',
    playLevel: 'ОЙНОО · ДЕҢГЭЭЛ',
    shop: 'Дүкөн',
    friends: 'Достор',
  },
  tg: {
    chooseLanguage: 'Забонро интихоб кунед (33 забон)',
    createProfile: 'Кушодани аккаунт / Вуруд',
    shop: 'Мағоза',
    friends: 'Дӯстон',
  },
  tk: {
    chooseLanguage: 'Dil saýlaň (33 dil)',
    createProfile: 'Hasap açmak / Giriş',
    shop: 'Dükan',
    friends: 'Dostlar',
  },
  az: {
    chooseLanguage: 'Dil seçin (33 dil)',
    createProfile: 'Hesab yarat / Daxil ol',
    shop: 'Mağaza',
    friends: 'Dostlar',
    online: 'Onlayn',
    offline: 'Oflayn',
  },
  ar: {
    chooseLanguage: 'اختر اللغة (33 لغة)',
    createProfile: 'إنشاء حساب / تسجيل الدخول',
    playLevel: 'العب · المستوى',
    shop: 'المتجر',
    friends: 'الأصدقاء',
    online: 'متصل',
    offline: 'غير متصل',
  },
  fa: {
    chooseLanguage: 'انتخاب زبان (33 زبان)',
    createProfile: 'ساخت حساب / ورود',
    shop: 'فروشگاه',
    friends: 'دوستان',
    online: 'آنلاین',
    offline: 'آفلاین',
  },
  es: {
    chooseLanguage: 'Elige idioma (33 idiomas)',
    createProfile: 'Crear cuenta / Entrar',
    playLevel: 'JUGAR · NIVEL',
    shop: 'Tienda',
    inventory: 'Inventario',
    pets: 'Mascotas',
    quests: 'Misiones',
    friends: 'Amigos',
    settings: 'Ajustes',
    online: 'En línea',
    offline: 'Desconectado',
  },
  fr: {
    chooseLanguage: 'Choisir la langue (33 langues)',
    createProfile: 'Créer un compte / Connexion',
    playLevel: 'JOUER · NIVEAU',
    shop: 'Boutique',
    inventory: 'Inventaire',
    pets: 'Familiers',
    quests: 'Quêtes',
    friends: 'Amis',
    settings: 'Paramètres',
    online: 'En ligne',
    offline: 'Hors ligne',
  },
  de: {
    chooseLanguage: 'Sprache wählen (33 Sprachen)',
    createProfile: 'Konto erstellen / Anmelden',
    playLevel: 'SPIELEN · LEVEL',
    shop: 'Laden',
    inventory: 'Inventar',
    friends: 'Freunde',
    settings: 'Einstellungen',
    online: 'Online',
    offline: 'Offline',
  },
  it: {
    chooseLanguage: 'Scegli lingua (33 lingue)',
    shop: 'Negozio',
    friends: 'Amici',
  },
  pt: {
    chooseLanguage: 'Escolher idioma (33 idiomas)',
    shop: 'Loja',
    friends: 'Amigos',
  },
  pl: {
    chooseLanguage: 'Wybierz język (33 języki)',
    shop: 'Sklep',
    friends: 'Znajomi',
  },
  uk: {
    chooseLanguage: 'Оберіть мову (33 мови)',
    shop: 'Магазин',
    friends: 'Друзі',
  },
  nl: { chooseLanguage: 'Kies taal (33 talen)', shop: 'Winkel', friends: 'Vrienden' },
  sv: { chooseLanguage: 'Välj språk (33 språk)', shop: 'Butik', friends: 'Vänner' },
  no: { chooseLanguage: 'Velg språk (33 språk)', shop: 'Butikk', friends: 'Venner' },
  fi: { chooseLanguage: 'Valitse kieli (33 kieltä)', shop: 'Kauppa', friends: 'Ystävät' },
  el: { chooseLanguage: 'Επιλογή γλώσσας (33)', shop: 'Κατάστημα', friends: 'Φίλοι' },
  ro: { chooseLanguage: 'Alege limba (33 limbi)', shop: 'Magazin', friends: 'Prieteni' },
  cs: { chooseLanguage: 'Vyberte jazyk (33 jazyků)', shop: 'Obchod', friends: 'Přátelé' },
  hi: { chooseLanguage: 'भाषा चुनें (33 भाषाएँ)', shop: 'दुकान', friends: 'दोस्त' },
  id: { chooseLanguage: 'Pilih Bahasa (33 Bahasa)', shop: 'Toko', friends: 'Teman' },
  ms: { chooseLanguage: 'Pilih Bahasa (33 Bahasa)', shop: 'Kedai', friends: 'Rakan' },
  vi: { chooseLanguage: 'Chọn ngôn ngữ (33 ngôn ngữ)', shop: 'Cửa hàng', friends: 'Bạn bè' },
  th: { chooseLanguage: 'เลือกภาษา (33 ภาษา)', shop: 'ร้านค้า', friends: 'เพื่อน' },
  ko: { chooseLanguage: '언어 선택 (33개 언어)', shop: '상점', friends: '친구', online: '온라인', offline: '오프라인' },
  ja: { chooseLanguage: '言語を選択 (33言語)', shop: 'ショップ', friends: 'フレンド', online: 'オンライン', offline: 'オフライン' },
  zh: { chooseLanguage: '选择语言 (33种语言)', shop: '商店', friends: '好友', online: '在线', offline: '离线' },
};

export function t(langCode: string | undefined, key: UiTextKey): string {
  const code = (langCode || 'uz').toLowerCase();
  if (code === 'uz') return UZ_PACK[key];
  if (code === 'en') return EN_PACK[key];
  if (code === 'ru') return RU_PACK[key];
  if (code === 'tr') return TR_PACK[key];
  const partial = PARTIAL_PACKS[code];
  if (partial && partial[key]) return partial[key] as string;
  return EN_PACK[key];
}

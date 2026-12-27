export const GIFT_SHAPES = [
  { id: 'cube', label: 'Cube', am: 'ኩብ' },
  { id: 'tall', label: 'Tall', am: 'ረጅም' },
  { id: 'flat', label: 'Flat', am: 'ዝርግ' },
  { id: 'round', label: 'Round', am: 'ክብ' },
  { id: 'mesob', label: 'Mesob', am: 'መሶብ' },
  { id: 'chest', label: 'Chest', am: 'ሳጥን' },
  { id: 'hexagon', label: 'Hexagon', am: 'ስድስት ማዕዘን' },
  { id: 'star', label: 'Star', am: 'ኮከብ' },
];

export const GIFT_PATTERNS = [
  { id: 'tibeb', label: 'Tibeb', am: 'ጥበብ' },
  { id: 'crosses', label: 'Crosses', am: 'መስቀሎች' },
  { id: 'diamonds', label: 'Diamonds', am: 'አልማዝ' },
  { id: 'adey', label: 'Adey abeba', am: 'አደይ አበባ' },
  { id: 'harag', label: 'Harag', am: 'ሐረግ' },
  { id: 'stars', label: 'Stars', am: 'ኮከቦች' },
  { id: 'basketry', label: 'Basketry', am: 'ስፌት' },
  { id: 'windows', label: 'Windows', am: 'መስኮቶች' },
  { id: 'buna', label: 'Buna', am: 'ቡና' },
  { id: 'stripes', label: 'Stripes', am: 'መስመር' },
  { id: 'gilded', label: 'Gilded', am: 'ወርቃማ' },
  { id: 'plain', label: 'Plain', am: 'ንጹህ' },
];

export const GIFT_COLORS = [
  { id: 'crimson', label: 'Crimson', am: 'ደማቅ ቀይ', hex: '#9b1f2e', accent: '#f3d8a0' },
  { id: 'forest', label: 'Forest', am: 'አረንጓዴ', hex: '#1e5a3b', accent: '#e7c667' },
  { id: 'saffron', label: 'Saffron', am: 'ቢጫ', hex: '#d3921a', accent: '#fff4d4' },
  { id: 'indigo', label: 'Indigo', am: 'ሰማያዊ', hex: '#263a72', accent: '#f2cf78' },
  { id: 'plum', label: 'Plum', am: 'ወይን ጠጅ', hex: '#5f284c', accent: '#f0cf88' },
  { id: 'terracotta', label: 'Terracotta', am: 'ሸክላ', hex: '#b45638', accent: '#f6e4bc' },
  { id: 'ivory', label: 'Ivory', am: 'ነጭ', hex: '#f2ead7', accent: '#9e262e' },
  { id: 'sky', label: 'Sky', am: 'ፈካ ያለ ሰማያዊ', hex: '#3d749c', accent: '#f7efd8' },
  { id: 'midnight', label: 'Midnight', am: 'ሌሊት', hex: '#18223f', accent: '#e9c46a' },
  { id: 'rose', label: 'Rose', am: 'ጽጌረዳ', hex: '#a4435c', accent: '#f7e4c5' },
  { id: 'coffee', label: 'Coffee', am: 'ቡናማ', hex: '#4f3222', accent: '#e5b961' },
  { id: 'olive', label: 'Olive', am: 'ወይራ', hex: '#5b6630', accent: '#f2dfa8' },
];

export const GIFT_RIBBONS = [
  { id: 'gold', label: 'Gold', am: 'ወርቅ', hex: '#d8aa3f' },
  { id: 'ivory', label: 'Ivory', am: 'ነጭ', hex: '#f3ede0' },
  { id: 'red', label: 'Red', am: 'ቀይ', hex: '#a91d2f' },
  { id: 'green', label: 'Green', am: 'አረንጓዴ', hex: '#1f6d43' },
  { id: 'silver', label: 'Silver', am: 'ብር', hex: '#cfd6de' },
  { id: 'plum', label: 'Plum', am: 'ወይን', hex: '#6c2f58' },
];

export const GIFT_IDEAS = [
  { id: 'mesob', label: 'Emama’s mesob', am: 'የእማማ መሶብ', shape: 'mesob', pattern: 'tibeb', color: 'ivory', ribbon: 'red' },
  { id: 'buna', label: 'Buna', am: 'ቡና', shape: 'round', pattern: 'buna', color: 'coffee', ribbon: 'gold' },
  { id: 'lalibela', label: 'Lalibela night', am: 'የላሊበላ ሌሊት', shape: 'tall', pattern: 'windows', color: 'midnight', ribbon: 'gold' },
  { id: 'star', label: 'Guiding star', am: 'መሪ ኮከብ', shape: 'star', pattern: 'stars', color: 'indigo', ribbon: 'ivory' },
  { id: 'adey', label: 'Adey abeba', am: 'አደይ አበባ', shape: 'cube', pattern: 'adey', color: 'forest', ribbon: 'gold' },
  { id: 'royal', label: 'Royal chest', am: 'ንጉሣዊ ሳጥን', shape: 'chest', pattern: 'gilded', color: 'crimson', ribbon: 'gold' },
  { id: 'manuscript', label: 'Manuscript', am: 'ብራና መጽሐፍ', shape: 'flat', pattern: 'crosses', color: 'terracotta', ribbon: 'ivory' },
  { id: 'tilet', label: 'Tilet', am: 'ጥለት', shape: 'hexagon', pattern: 'harag', color: 'plum', ribbon: 'green' },
];

export const DEFAULT_GIFT_CONFIG = {
  shape: 'mesob',
  pattern: 'tibeb',
  color: 'ivory',
  ribbon: 'red',
};

export function getColorMeta(id) {
  return GIFT_COLORS.find((c) => c.id === id) || GIFT_COLORS[6];
}

export function getRibbonMeta(id) {
  return GIFT_RIBBONS.find((r) => r.id === id) || GIFT_RIBBONS[0];
}

export function randomGiftConfig() {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
  return {
    shape: pick(GIFT_SHAPES),
    pattern: pick(GIFT_PATTERNS),
    color: pick(GIFT_COLORS),
    ribbon: pick(GIFT_RIBBONS),
  };
}

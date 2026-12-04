/* Каталог скинов. Цены и id не менять без миграции сохранений. */
const SKINS = [
  { id: 'default',      name: 'Школьник',               price: 0,   preview: '🧑‍🎓', desc: 'Обычный пацан с рюкзаком' },
  { id: 'default_gold', name: 'Золотой школьник',       price: 100, preview: '👑',   desc: 'Школьник, но из золота' },
  { id: 'golda',        name: 'Голдаджон',              price: 50,  preview: '👨🏿', desc: 'Тёмная кожа, цепь, без рубашки' },
  { id: 'golda_gold',   name: 'Золотой Голдаджон',      price: 150, preview: '🏆',   desc: 'Голдаджон из чистого золота' },
  { id: 'man',          name: 'Мужчина с фото',         price: 200, preview: '🧔🏿', desc: 'Чёрное худи с серым узором' },
  { id: 'man_gold',     name: 'Золотой мужчина с фото', price: 350, preview: '🌟',   desc: 'Тот же мужик, но золотой' }
];

function skinById(id) {
  for (let i = 0; i < SKINS.length; i++) {
    if (SKINS[i].id === id) return SKINS[i];
  }
  return null;
}
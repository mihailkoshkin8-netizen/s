/* Глобальная конфигурация клиента. */
const CONFIG = {
  // Адрес твоего сервера. Пока MOCK_SERVER = true — не используется.
  SERVER_URL: 'https://your-server.example.com',

  // true  — сервер имитируется локально (игра работает без бэкенда)
  // false — реальные запросы к SERVER_URL
  MOCK_SERVER: true,

  // Требовать интернет для входа в игру.
  REQUIRE_ONLINE: true,

  PING_INTERVAL: 5000,   // мс, проверка соединения во время игры
  PING_TIMEOUT: 3000,    // мс, таймаут запроса

  CLIENT_VERSION: '1.0.0',

  // Для локальной проверки событий сервера (x2 голда).
  // На реальном сервере события приходят из /api/events и по WS.
  MOCK_EVENTS: false
};
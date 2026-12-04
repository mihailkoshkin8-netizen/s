\# SR3D Netrun Server



\## Загрузка



1\. Запакуй папку `server-netrun` в ZIP (без `node\_modules`).

2\. В Netrun: \*\*Create project → Upload archive\*\*.

3\. Netrun сам определит Node.js, выполнит `npm install` и запустит `npm start`.

4\. В \*\*Secrets\*\* добавь:

&#x20;  - `ADMIN\_TOKEN` — любой длинный пароль для админ-API.

5\. Ссылка вида `https://твой-проект.netrun.io` — это и есть сервер игры.



\## Постоянное хранилище



Netrun сохраняет всё, что лежит в папке `/data`. Файлы `players.json`,

`events.json`, `commands.json`, `promos.json`, `version.json` создаются

автоматически и переживают перезапуск и обновление кода.



\## OTA-обновления



Положи файлы игры в `public/`. Netrun будет раздавать их по тому же адресу.

В Capacitor укажи:



```json

"server": { "url": "https://твой-проект.netrun.io" }


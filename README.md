## Description

BookBox-Mobile — это мобильное приложение онлайн-магазина книг BookBox для платформы Android или iOS. Предоставляет пользователям доступ к каталогу, поиску книг, оформлению заказов, отслеживанию доставки и управлению личным кабинетом прямо со смартфона.

## Локальный запуск

Приложение использует Node.js 22.13 или новее и React Native с Expo SDK 57. В каталоге `BookBox-Mobile` выполните:

```bash
npm ci
npm start
```

В терминале появится QR-код для совместимой версии Expo Go. Для настроенного Android-эмулятора используйте `npm run android`, для iOS Simulator на macOS — `npm run ios`. Команда `npm run build` экспортирует JavaScript для Android и iOS в `dist/`.

# Pizza Delivery API

12 тестов на Playwright проверяют создание, поиск, смену статуса, отмену и удаление заказов.

Нужны Docker Compose, Node.js 22+ и Java 8+.

## Приложение

Запустите TestProject в отдельной папке.

```sh
git clone https://github.com/NZRV-88/TestProject.git
cd TestProject
git checkout a43ef6f
docker compose up --build
```

## Тесты

После запуска приложения выполните в папке с тестами:

```sh
npm ci
npm test
```

Адрес по умолчанию `http://localhost:8080`. Его можно поменять через `API_URL`.

## Allure

```sh
npm run report
npm run report:open
```

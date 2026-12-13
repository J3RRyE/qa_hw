import { check, sleep } from 'k6';
import http from 'k6/http';

export default function () {
  const response = http.get('http://127.0.0.1:3333/api/quotes', {
    headers: { Accept: 'application/json' },
    redirects: 0,
    timeout: '2s',
    tags: { name: 'GET /api/quotes' },
    responseCallback: http.expectedStatuses(200),
  });
  let quotes;

  try {
    quotes = response.json()?.quotes;
  } catch {
    quotes = null;
  }

  check(response, {
    'HTTP 200': (result) => result.status === 200,
    'Тело ответа': () => Array.isArray(quotes) && quotes.length > 0 &&
      quotes.every((quote) => typeof quote === 'string' && quote.length > 0),
  });

  sleep(1);
}

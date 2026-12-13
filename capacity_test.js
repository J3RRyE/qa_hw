import { check } from 'k6';
import http from 'k6/http';
import exec from 'k6/execution';

const baseUrl = 'http://127.0.0.1:3333';
const stageSeconds = 25;
const gapSeconds = 5;
const defaultRates = '12,48,144,432,864';
const rates = (__ENV.STAGE_RPS || defaultRates).split(',').map(Number);

if (rates.length !== 5 || rates.some((rate, index) =>
  !Number.isInteger(rate) || rate < 6 || rate > 1200 || rate % 6 !== 0 ||
  (index > 0 && rate <= rates[index - 1]))) {
  throw new Error('Некорректное значение STAGE_RPS');
}

export const options = {
  scenarios: loadScenarios(),
  summaryTrendStats: ['med', 'p(95)', 'p(99)'],
  thresholds: {
    http_req_duration: ['p(95)<150', 'p(99)<300'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    ...stageThresholds(),
  },
};

export function setup() {
  const credentials = {
    username: `k6-${Date.now()}-${randomInt(1000, 9999)}`,
    password: `quickpizza-${randomInt(100000, 999999)}`,
  };

  if (!register(credentials)) {
    throw new Error('QuickPizza не зарегистрировала тестового пользователя');
  }

  const session = logIn(credentials);

  if (!session) {
    throw new Error('QuickPizza не вернула токен');
  }

  return { token: session.token };
}

export function read({ token }) {
  if (exec.scenario.iterationInTest % 4 === 3) {
    getRatings(token);
  } else {
    getQuotes();
  }
}

export function write({ token }) {
  const recommendation = createPizza(token, {
    maxCaloriesPerSlice: randomInt(400, 1200),
    mustBeVegetarian: Math.random() < 0.5,
    minNumberOfToppings: 2,
    maxNumberOfToppings: randomInt(2, 6),
  });

  if (recommendation) {
    ratePizza(token, recommendation.pizza.id, randomInt(1, 5));
  }
}

export function handleSummary({ metrics }) {
  const stages = stageSummary(metrics);
  const droppedIterations = metrics.dropped_iterations?.values?.count ?? 0;
  const summary = JSON.stringify({ stages, droppedIterations }, null, 2);

  return { stdout: `${summary}\n` };
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function loadScenarios() {
  return Object.fromEntries(rates.flatMap((rps, index) => {
    const stage = `step_${index + 1}`;
    const startTime = `${index * (stageSeconds + gapSeconds)}s`;

    return [
      [`${stage}_read`, scenario('read', rps * 4 / 6, stage, startTime)],
      [`${stage}_write`, scenario('write', rps / 6, stage, startTime)],
    ];
  }));
}

function scenario(exec, rate, stage, startTime) {
  return {
    executor: 'ramping-arrival-rate',
    exec,
    startTime,
    startRate: rate,
    timeUnit: '1s',
    stages: [{ duration: `${stageSeconds}s`, target: rate }],
    preAllocatedVUs: Math.ceil(rate / 10) + 2,
    maxVUs: Math.min(rate * 2 + 2, 200),
    gracefulStop: `${gapSeconds}s`,
    tags: { stage },
  };
}

function stageThresholds() {
  const thresholds = {};

  for (const [index] of rates.entries()) {
    const tag = `{stage:step_${index + 1}}`;

    thresholds[`http_req_duration${tag}`] = ['p(95)<150', 'p(99)<300'];
    thresholds[`http_req_failed${tag}`] = ['rate<0.01'];
    thresholds[`checks${tag}`] = ['rate>0.99'];
    thresholds[`http_reqs${tag}`] = ['count>0'];
  }

  return thresholds;
}

function stageSummary(metrics) {
  return rates.map((targetRps, index) => {
    const stage = `step_${index + 1}`;
    const tag = `{stage:${stage}}`;
    const requestCount = metrics[`http_reqs${tag}`]?.values?.count ?? 0;
    const duration = metrics[`http_req_duration${tag}`]?.values;
    const failureRate = metrics[`http_req_failed${tag}`]?.values?.rate ?? null;
    const checkRate = metrics[`checks${tag}`]?.values?.rate ?? null;

    return {
      stage,
      targetRps,
      actualRps: requestCount / stageSeconds,
      medianMs: duration?.med ?? null,
      p95Ms: duration?.['p(95)'] ?? null,
      p99Ms: duration?.['p(99)'] ?? null,
      errorsPct: failureRate === null ? null : failureRate * 100,
      checksPct: checkRate === null ? null : checkRate * 100,
      sloMet: requestCount > 0 && duration?.['p(95)'] < 150 &&
        duration?.['p(99)'] < 300 && failureRate !== null && failureRate < 0.01 &&
        checkRate !== null && checkRate > 0.99,
    };
  });
}

function request(method, path, status, { data, token } = {}) {
  const headers = { Accept: 'application/json' };

  if (data !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Token ${token}`;
  }

  return http.request(method, baseUrl + path, data === undefined ? null : JSON.stringify(data), {
    headers,
    redirects: 0,
    timeout: '2s',
    tags: { name: `${method} ${path}` },
    responseCallback: http.expectedStatuses(status),
  });
}

function checkResponse(response, name, status, hasExpectedBody) {
  let body;

  try {
    body = response.json();
  } catch {
    body = null;
  }

  const passed = check(response, {
    [`${name}: HTTP ${status}`]: (result) => result.status === status,
    [`${name}: тело ответа`]: () => hasExpectedBody(body),
  });

  return passed ? body : null;
}

function isId(value) {
  return Number.isInteger(value) && value > 0;
}

function register(credentials) {
  const path = '/api/users';
  const response = request('POST', path, 201, { data: credentials });

  return checkResponse(response, 'Регистрация', 201, (body) =>
    isId(body?.id) && body.username === credentials.username);
}

function logIn(credentials) {
  const path = '/api/users/token/login';
  const response = request('POST', path, 200, { data: credentials });

  return checkResponse(response, 'Вход', 200, (body) =>
    typeof body?.token === 'string' && body.token.length > 0);
}

function getQuotes() {
  const response = request('GET', '/api/quotes', 200);

  return checkResponse(response, 'Цитаты', 200, (body) =>
    Array.isArray(body?.quotes) &&
    body.quotes.length > 0 &&
    body.quotes.every((quote) => typeof quote === 'string' && quote.length > 0));
}

function getRatings(token) {
  const response = request('GET', '/api/ratings', 200, { token });

  return checkResponse(response, 'Список оценок', 200, (body) =>
    Array.isArray(body?.ratings) && body.ratings.every((rating) =>
      isId(rating?.id) && isId(rating.pizza_id) &&
      Number.isInteger(rating.stars) && rating.stars >= 1 && rating.stars <= 5));
}

function createPizza(token, data) {
  const response = request('POST', '/api/pizza', 200, { token, data });

  return checkResponse(response, 'Генерация пиццы', 200, (body) => isId(body?.pizza?.id));
}

function ratePizza(token, pizzaId, stars) {
  const data = { pizza_id: pizzaId, stars };
  const response = request('POST', '/api/ratings', 201, { token, data });

  return checkResponse(response, 'Запись оценки', 201, (body) =>
    isId(body?.id) && body.pizza_id === pizzaId && body.stars === stars);
}

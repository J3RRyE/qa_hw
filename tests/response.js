import { STATUS_CODES } from 'node:http';
import { expect } from '@playwright/test';

export const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function readJson(response, status) {
  const body = await response.text();

  expect(response.status(), body).toBe(status);
  expect(response.headers()['content-type']).toMatch(/^application\/json(?:;|$)/i);

  return JSON.parse(body);
}

export async function expectApiError(response, status, path, message) {
  const error = await readJson(response, status);

  expect(error).toEqual({
    timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    status,
    error: STATUS_CODES[status],
    message,
    path,
  });
  expect(Number.isNaN(Date.parse(error.timestamp))).toBe(false);
}

export async function expectOrder(response, expected) {
  const order = await readJson(response, 200);

  expect(order).toEqual({ ...expected, items: expect.arrayContaining(expected.items) });
  expect(order.items).toHaveLength(expected.items.length);
}

export async function expectNoContent(response) {
  const body = await response.text();

  expect(response.status(), body).toBe(204);
  expect(body).toBe('');
}

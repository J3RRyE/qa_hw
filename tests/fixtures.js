import { expect, test as base } from '@playwright/test';
import { OrdersApi } from '../api/orders.js';
import { cancellationReason, orderData } from '../data/orders.js';
import { readJson, uuidPattern } from './response.js';

export const test = base.extend({
  orders: async ({ request }, use) => {
    await use(new OrdersApi(request));
  },

  createdOrder: async ({ orders }, use) => {
    const data = orderData();
    const response = await orders.create(data);
    const body = await readJson(response, 201);

    expect(body.id).toMatch(uuidPattern);

    try {
      await use({ body, data, location: response.headers().location });
    } finally {
      const removed = await orders.remove(body.id, cancellationReason);
      const details = await removed.text();

      expect([204, 404], `Очистка заказа ${body.id}: ${details}`).toContain(removed.status());
    }
  },
});

import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { invalidOrders, totalAmount } from '../data/orders.js';
import { test } from './fixtures.js';
import { expectApiError, expectOrder, readJson, uuidPattern } from './response.js';

test.describe('Создание заказа', () => {
  test('API создаёт заказ и считает стоимость двух позиций', async ({ createdOrder }) => {
    const { body, data, location } = createdOrder;

    expect(body).toEqual({
      id: expect.stringMatching(uuidPattern),
      address: data.address,
      items: data.items,
      status: 'CREATED',
      totalAmount,
      currency: 'EUR',
      deliveryZone: 'CENTER',
      cancellationReason: null,
    });
    expect(location).toBe(`/orders/${body.id}`);
  });

  for (const { title, data, message } of invalidOrders) {
    test(`API отклоняет заказ ${title}`, async ({ orders }) => {
      const response = await orders.create(data);

      await expectApiError(response, 400, '/orders', message);
    });
  }
});

test.describe('Поиск заказов', () => {
  test('По ID возвращается заказ со всеми позициями', async ({ orders, createdOrder }) => {
    const order = createdOrder.body;
    const response = await orders.get(order.id);

    await expectOrder(response, order);
  });

  test('Новый заказ появляется в списке', async ({ orders, createdOrder }) => {
    const { id } = createdOrder.body;
    const response = await orders.list();
    const list = await readJson(response, 200);

    expect(Array.isArray(list)).toBe(true);
    expect(list).toContainEqual({
      id,
      status: 'CREATED',
      totalAmount,
      currency: 'EUR',
      deliveryZone: 'CENTER',
    });
  });

  test('Для неизвестного ID API возвращает 404', async ({ orders }) => {
    const id = randomUUID();
    const response = await orders.get(id);

    await expectApiError(response, 404, `/orders/${id}`, `Order not found: ${id}`);
  });
});

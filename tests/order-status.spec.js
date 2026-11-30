import { cancellationReason } from '../data/orders.js';
import { test } from './fixtures.js';
import { expectApiError, expectNoContent, expectOrder } from './response.js';

test.describe('Смена статуса', () => {
  test('После оплаты заказ остаётся в статусе PAID', async ({ orders, createdOrder }) => {
    const order = createdOrder.body;
    const response = await orders.changeStatus(order.id, 'PAID');
    const paid = { ...order, status: 'PAID' };

    await expectOrder(response, paid);

    const savedOrder = await orders.get(order.id);

    await expectOrder(savedOrder, paid);
  });

  test('Заказ нельзя отправить на кухню до оплаты', async ({ orders, createdOrder }) => {
    const order = createdOrder.body;
    const response = await orders.changeStatus(order.id, 'COOKING');

    await expectApiError(
      response,
      409,
      `/orders/${order.id}/status`,
      'Illegal status transition: CREATED -> COOKING',
    );

    const savedOrder = await orders.get(order.id);

    await expectOrder(savedOrder, order);
  });
});

test.describe('Отмена и удаление', () => {
  test('Заказ можно повторно отменить с той же причиной', async ({ orders, createdOrder }) => {
    const order = createdOrder.body;

    await expectNoContent(await orders.cancel(order.id, cancellationReason));
    await expectNoContent(await orders.cancel(order.id, cancellationReason));

    const savedOrder = await orders.get(order.id);

    await expectOrder(savedOrder, {
      ...order,
      status: 'CANCELLED',
      cancellationReason,
    });
  });

  test('Пустая причина не отменяет заказ', async ({ orders, createdOrder }) => {
    const order = createdOrder.body;
    const response = await orders.cancel(order.id, '');

    await expectApiError(
      response,
      400,
      `/orders/${order.id}`,
      'Cancellation reason must contain 1 to 1000 characters',
    );

    const savedOrder = await orders.get(order.id);

    await expectOrder(savedOrder, order);
  });

  test('После удаления заказ нельзя получить по ID', async ({ orders, createdOrder }) => {
    const { id } = createdOrder.body;

    await expectNoContent(await orders.remove(id, cancellationReason));

    const response = await orders.get(id);

    await expectApiError(response, 404, `/orders/${id}`, `Order not found: ${id}`);
  });
});

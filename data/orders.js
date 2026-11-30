export const totalAmount = 32;
export const cancellationReason = 'Заказ создан по ошибке';

export function orderData() {
  return {
    address: {
      city: 'Amsterdam',
      street: 'Damrak',
      house: '1',
      apartment: '12',
      postcode: '1012',
    },
    items: [
      { name: 'Margherita', size: 'MEDIUM', qty: 2 },
      { name: 'Pepperoni', size: 'LARGE', qty: 1 },
    ],
  };
}

const order = orderData();

export const invalidOrders = [
  {
    title: 'без пицц',
    data: { ...order, items: [] },
    message: 'items must be non-empty',
  },
  {
    title: 'с нулевым количеством пицц',
    data: { ...order, items: [{ ...order.items[0], qty: 0 }] },
    message: 'item.qty must be > 0',
  },
  {
    title: 'без почтового индекса',
    data: { ...order, address: { ...order.address, postcode: '' } },
    message: 'address.postcode must be non-blank',
  },
];

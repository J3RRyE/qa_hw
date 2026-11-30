export class OrdersApi {
  constructor(request) {
    this.request = request;
  }

  create(order) {
    return this.request.post('/orders', { data: order });
  }

  list() {
    return this.request.get('/orders');
  }

  get(id) {
    return this.request.get(`/orders/${id}`);
  }

  changeStatus(id, status) {
    return this.request.patch(`/orders/${id}/status`, { data: { status } });
  }

  cancel(id, reason) {
    return this.request.delete(`/orders/${id}`, { params: { reason } });
  }

  remove(id, reason) {
    return this.request.delete(`/orders/${id}/remove`, { params: { reason } });
  }
}

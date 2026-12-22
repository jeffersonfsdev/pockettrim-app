import { orderRepository } from '../repositories/orderRepository';
import { PaymentMethod } from '../types/models';

export const paymentService = {
  async addPayment(input: {
    order_id: number;
    amount: number;
    method: PaymentMethod;
    notes?: string | null;
  }): Promise<void> {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error('Informe um valor de pagamento maior que zero.');
    }
    return orderRepository.addPayment(input);
  },

  async removePayment(paymentId: number, orderId: number): Promise<void> {
    return orderRepository.removePayment(paymentId, orderId);
  },
};

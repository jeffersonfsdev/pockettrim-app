import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Share } from 'react-native';
import {
  CreateOrderInput,
  OrderFilterType,
  orderRepository,
} from '../repositories/orderRepository';
import {
  FinancialStatus,
  Order,
  OrderDetails,
  OrderListItem,
  OrderStatus,
  PaymentMethod,
} from '../types/models';
import { formatCurrency } from '../utils/currency';
import { getTodayISO } from '../utils/dates';

export const WHATSAPP_TEMPLATE_KEY = '@pockettrim/whatsapp_ready_template';

export const DEFAULT_WHATSAPP_TEMPLATE =
  'Olá {cliente}! Seu pedido #{numero} no PocketTrim está pronto para retirada. Valor total: {total}. Saldo restante: {saldo}.';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  RECEIVED: 'Recebido',
  IN_PROGRESS: 'Em Andamento',
  READY: 'Pronto para Retirada',
  DELIVERED: 'Entregue',
  CANCELLED: 'Cancelado',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'Pix',
  CASH: 'Dinheiro',
  CARD: 'Cartão',
  OTHER: 'Outro',
};

export const FINANCIAL_STATUS_LABELS: Record<FinancialStatus, string> = {
  PENDING: 'Pendente',
  PARTIAL: 'Sinal Pago',
  PAID: 'Pago',
};

export const orderService = {
  formatOrderNumber(id: number): string {
    return `#${String(id).padStart(3, '0')}`;
  },

  getCustomerDisplayName(order: {
    customer_name?: string | null;
    customer_alias?: string | null;
  }): string {
    return order.customer_name || order.customer_alias || 'Cliente Avulso';
  },

  getFinancialStatus(order: Pick<Order, 'total_amount' | 'paid_amount'>): FinancialStatus {
    if (order.paid_amount >= order.total_amount && order.total_amount > 0) {
      return 'PAID';
    }
    if (order.paid_amount > 0 && order.paid_amount < order.total_amount) {
      return 'PARTIAL';
    }
    if (order.total_amount === 0 && order.paid_amount === 0) {
      return 'PAID';
    }
    return 'PENDING';
  },

  isOverdue(order: Pick<Order, 'due_date' | 'status'>): boolean {
    if (order.status === 'DELIVERED' || order.status === 'CANCELLED') {
      return false;
    }
    return order.due_date < getTodayISO();
  },

  canEditItems(status: OrderStatus): boolean {
    return status !== 'DELIVERED' && status !== 'CANCELLED';
  },

  getNextStatus(status: OrderStatus): OrderStatus | null {
    switch (status) {
      case 'RECEIVED':
        return 'IN_PROGRESS';
      case 'IN_PROGRESS':
        return 'READY';
      case 'READY':
        return 'DELIVERED';
      default:
        return null;
    }
  },

  getPreviousStatus(status: OrderStatus): OrderStatus | null {
    switch (status) {
      case 'IN_PROGRESS':
        return 'RECEIVED';
      case 'READY':
        return 'IN_PROGRESS';
      case 'DELIVERED':
        return 'READY';
      case 'CANCELLED':
        return 'RECEIVED';
      default:
        return null;
    }
  },

  async getNextOrderNumber(): Promise<number> {
    return orderRepository.getNextOrderNumber();
  },

  async listOrders(params?: {
    filter?: OrderFilterType;
    search?: string;
    customerId?: number;
  }): Promise<OrderListItem[]> {
    return orderRepository.findAll(params);
  },

  async getOrderDetails(id: number): Promise<OrderDetails | null> {
    return orderRepository.findById(id);
  },

  async createOrder(input: CreateOrderInput): Promise<number> {
    if (!input.customer_id && !input.customer_alias?.trim()) {
      throw new Error('Selecione um cliente ou informe um nome avulso.');
    }
    if (!input.items.length) {
      throw new Error('Adicione pelo menos uma peça/serviço.');
    }
    for (const item of input.items) {
      if (!item.description.trim()) {
        throw new Error('Preencha a descrição de todas as peças.');
      }
      if (item.quantity <= 0) {
        throw new Error('A quantidade deve ser maior que zero.');
      }
      if (item.unit_price < 0) {
        throw new Error('O valor não pode ser negativo.');
      }
    }
    return orderRepository.createWithItems(input);
  },

  async updateStatus(id: number, status: OrderStatus): Promise<void> {
    return orderRepository.updateStatus(id, status);
  },

  async updateOrderItemsAndDetails(
    id: number,
    input: {
      due_date: string;
      notes?: string | null;
      items: Array<{
        service_type: string;
        description: string;
        quantity: number;
        unit_price: number;
      }>;
    }
  ): Promise<void> {
    if (!input.items.length) {
      throw new Error('A OS precisa ter pelo menos um item.');
    }
    return orderRepository.updateOrderItemsAndDetails(id, input);
  },

  async getWhatsAppTemplate(): Promise<string> {
    try {
      const saved = await AsyncStorage.getItem(WHATSAPP_TEMPLATE_KEY);
      return saved || DEFAULT_WHATSAPP_TEMPLATE;
    } catch {
      return DEFAULT_WHATSAPP_TEMPLATE;
    }
  },

  async setWhatsAppTemplate(template: string): Promise<void> {
    await AsyncStorage.setItem(
      WHATSAPP_TEMPLATE_KEY,
      template.trim() || DEFAULT_WHATSAPP_TEMPLATE
    );
  },

  async notifyCustomerReady(order: OrderDetails): Promise<void> {
    const template = await this.getWhatsAppTemplate();
    const customerName = this.getCustomerDisplayName(order);
    const remaining = Math.max(0, order.total_amount - order.paid_amount);

    const message = template
      .replace(/\{cliente\}/g, customerName)
      .replace(/\{numero\}/g, String(order.id).padStart(3, '0'))
      .replace(/\{total\}/g, formatCurrency(order.total_amount))
      .replace(/\{saldo\}/g, formatCurrency(remaining));

    const phoneDigits = order.customer_phone?.replace(/\D/g, '') || '';

    if (phoneDigits.length >= 10) {
      const fullPhone = phoneDigits.startsWith('55')
        ? phoneDigits
        : `55${phoneDigits}`;
      const url = `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
        return;
      }
    }

    await Share.share({ message });
  },

  async openWhatsAppChat(phone: string, text?: string): Promise<void> {
    const digits = phone.replace(/\D/g, '');
    if (!digits) return;
    const fullPhone = digits.startsWith('55') ? digits : `55${digits}`;
    const url = text
      ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/${fullPhone}`;
    await Linking.openURL(url);
  },
};

import { Message } from 'node-nats-streaming';
import {
  Listener,
  OrderStatus,
  PaymentCreatedEvent,
  Subjects,
} from '@zbgtickets/common';
import { Order } from '../../models/order';
import { queueGroupName } from './queue-group-name';

export class PaymentCreatedListener extends Listener<PaymentCreatedEvent> {
  readonly subject = Subjects.PaymentCreated;
  readonly queueGroupName = queueGroupName;

  async onMessage(data: PaymentCreatedEvent['data'], msg: Message) {
    const order = await Order.findById(data.orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    if (
      order.status === OrderStatus.Cancelled ||
      order.status === OrderStatus.Complete
    ) {
      msg.ack();
      return;
    }

    order.set({ status: OrderStatus.Complete });
    await order.save();
    msg.ack();
  }
}

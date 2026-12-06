import { Message } from 'node-nats-streaming';
import { Listener, OrderCreatedEvent, Subjects } from '@zbgtickets/common';
import { Order } from '../../models/order';
import { queueGroupName } from './queue-group-name';

export class OrderCreatedListener extends Listener<OrderCreatedEvent> {
  readonly subject = Subjects.OrderCreated;
  readonly queueGroupName = queueGroupName;

  async onMessage(data: OrderCreatedEvent['data'], msg: Message) {
    const existing = await Order.findById(data.id);
    if (existing) {
      if (existing.version >= data.version) {
        msg.ack();
        return;
      }
      throw new Error('Order create event arrived after a newer order version');
    }

    const order = Order.build({
      id: data.id,
      version: data.version,
      userId: data.userId,
      price: data.ticket.price,
      status: data.status,
      expiresAt: new Date(data.expiresAt),
    });
    await order.save();
    msg.ack();
  }
}

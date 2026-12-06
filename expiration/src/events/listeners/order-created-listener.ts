import { Message } from 'node-nats-streaming';
import { Listener, OrderCreatedEvent, Subjects } from '@zbgtickets/common';
import { getExpirationQueue } from '../../queues/expiration-queue';
import { queueGroupName } from './queue-group-name';

export class OrderCreatedListener extends Listener<OrderCreatedEvent> {
  readonly subject = Subjects.OrderCreated;
  readonly queueGroupName = queueGroupName;

  async onMessage(data: OrderCreatedEvent['data'], msg: Message) {
    const delay = Math.max(0, new Date(data.expiresAt).getTime() - Date.now());
    await getExpirationQueue().add(
      { orderId: data.id },
      {
        delay,
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
      },
    );
    msg.ack();
  }
}

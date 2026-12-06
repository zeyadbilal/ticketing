import { Message } from 'node-nats-streaming';
import { Listener, Subjects, TicketCreatedEvent } from '@zbgtickets/common';
import { Ticket } from '../../models/ticket';
import { queueGroupName } from './queue-group-name';

export class TicketCreatedListener extends Listener<TicketCreatedEvent> {
  readonly subject = Subjects.TicketCreated;
  readonly queueGroupName = queueGroupName;

  async onMessage(data: TicketCreatedEvent['data'], msg: Message) {
    const existing = await Ticket.findById(data.id);
    if (existing) {
      if (existing.version >= data.version) {
        msg.ack();
        return;
      }
      throw new Error(
        'Ticket create event arrived after a newer ticket version',
      );
    }

    const ticket = Ticket.build({
      id: data.id,
      title: data.title,
      price: data.price,
    });
    await ticket.save();
    msg.ack();
  }
}

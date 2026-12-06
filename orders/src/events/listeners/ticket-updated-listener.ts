import { Message } from 'node-nats-streaming';
import { Listener, Subjects, TicketUpdatedEvent } from '@zbgtickets/common';
import { Ticket } from '../../models/ticket';
import { queueGroupName } from './queue-group-name';

export class TicketUpdatedListener extends Listener<TicketUpdatedEvent> {
  readonly subject = Subjects.TicketUpdated;
  readonly queueGroupName = queueGroupName;

  async onMessage(data: TicketUpdatedEvent['data'], msg: Message) {
    const existing = await Ticket.findById(data.id);
    if (existing && existing.version >= data.version) {
      msg.ack();
      return;
    }

    const ticket = await Ticket.findByEvent(data);
    if (!ticket) {
      throw new Error('Ticket update version is out of sequence');
    }

    ticket.set({ title: data.title, price: data.price });
    await ticket.save();
    msg.ack();
  }
}

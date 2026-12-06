import { Publisher, Subjects, TicketCreatedEvent } from '@zbgtickets/common';

export class TicketCreatedPublisher extends Publisher<TicketCreatedEvent> {
  readonly subject = Subjects.TicketCreated;
}

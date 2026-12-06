import { Publisher, Subjects, TicketUpdatedEvent } from '@zbgtickets/common';

export class TicketUpdatedPublisher extends Publisher<TicketUpdatedEvent> {
  readonly subject = Subjects.TicketUpdated;
}

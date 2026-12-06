import { OrderCancelledEvent, Publisher, Subjects } from '@zbgtickets/common';

export class OrderCancelledPublisher extends Publisher<OrderCancelledEvent> {
  readonly subject = Subjects.OrderCancelled;
}

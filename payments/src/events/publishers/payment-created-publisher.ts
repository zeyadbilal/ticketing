import { PaymentCreatedEvent, Publisher, Subjects } from '@zbgtickets/common';

export class PaymentCreatedPublisher extends Publisher<PaymentCreatedEvent> {
  readonly subject = Subjects.PaymentCreated;
}

import {
  ExpirationCompleteEvent,
  Publisher,
  Subjects,
} from '@zbgtickets/common';

export class ExpirationCompletePublisher extends Publisher<ExpirationCompleteEvent> {
  readonly subject = Subjects.ExpirationComplete;
}

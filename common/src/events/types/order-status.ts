export enum OrderStatus {
  // The order was created but the ticket has not yet been reserved.
  Created = 'created',
  // The user cancelled the order or its reservation expired.
  Cancelled = 'cancelled',
  // The ticket is reserved while payment is pending.
  AwaitingPayment = 'awaiting:payment',
  // Payment completed successfully.
  Complete = 'complete',
}

import { Provider } from '@angular/core';
import { RSVPEXPRESS_SERVICE } from '@sneat/extension-rsvpexpress-contract';
import { ListService } from './services';

// Registers concrete services against the public RSVP Express contract tokens.
// The application composition root wires this private runtime at bootstrap.
export function provideRsvpexpress(): Provider[] {
  return [ListService, { provide: RSVPEXPRESS_SERVICE, useExisting: ListService }];
}

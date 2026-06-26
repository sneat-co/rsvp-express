import { Provider } from '@angular/core';
import { RSVPEXPRESS_SERVICE } from '@sneat/extension-rsvpexpress-contract';
import { ListService } from './services';

// Registers the concrete ListService and binds it to the RSVPEXPRESS_SERVICE token so
// consumers depend only on the IRsvpexpressService contract. Wired in at app bootstrap
// (consumers do not import this factory directly).
export function provideRsvpexpressInternal(): Provider[] {
  return [ListService, { provide: RSVPEXPRESS_SERVICE, useExisting: ListService }];
}

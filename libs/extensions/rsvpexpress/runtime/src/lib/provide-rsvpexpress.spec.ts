import { RSVPEXPRESS_SERVICE } from '@sneat/extension-rsvpexpress-contract';
import { ListService } from './services';
import { provideRsvpexpress } from './provide-rsvpexpress';

describe('provideRsvpexpress', () => {
  it('provides ListService and binds it to RSVPEXPRESS_SERVICE', () => {
    const providers = provideRsvpexpress();
    expect(providers).toContain(ListService);
    expect(providers).toContainEqual({
      provide: RSVPEXPRESS_SERVICE,
      useExisting: ListService,
    });
  });
});

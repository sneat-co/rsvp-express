import { RSVPEXPRESS_SERVICE } from '@sneat/extension-rsvpexpress-contract';
import { ListService } from './services';
import { provideRsvpexpressInternal } from './provide-rsvpexpress-internal';

describe('provideRsvpexpressInternal', () => {
  it('provides ListService and binds it to RSVPEXPRESS_SERVICE', () => {
    const providers = provideRsvpexpressInternal();
    expect(providers).toContain(ListService);
    expect(providers).toContainEqual({
      provide: RSVPEXPRESS_SERVICE,
      useExisting: ListService,
    });
  });
});

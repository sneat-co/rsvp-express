import { NgModule } from '@angular/core';
import {
  IRsvpexpressAppStateService,
  RsvpexpressAppStateService,
} from './rsvpexpress-app-state.service';

// Provides the template UI-state service. The concrete ListService is no longer
// provided here — it is bound to the RSVPEXPRESS_SERVICE contract token by
// provideRsvpexpressInternal() at app bootstrap (the app is the composition root).
@NgModule({
  providers: [
    {
      provide: IRsvpexpressAppStateService,
      useClass: RsvpexpressAppStateService,
    },
  ],
})
export class RsvpexpressCoreServicesModule {}

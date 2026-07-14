import { NgModule } from '@angular/core';
import {
  IRsvpexpressAppStateService,
  RsvpexpressAppStateService,
} from './rsvpexpress-app-state.service';

// Provides the template UI-state service. The concrete ListService is no longer
// provided here — the app composition root binds it to the contract token via
// provideRsvpexpress().
@NgModule({
  providers: [
    {
      provide: IRsvpexpressAppStateService,
      useClass: RsvpexpressAppStateService,
    },
  ],
})
export class RsvpexpressCoreServicesModule {}

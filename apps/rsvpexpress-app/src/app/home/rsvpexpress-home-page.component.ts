import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonMenuButton } from '@ionic/angular/ion-menu-button';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { UserRequiredFieldsService } from '@sneat/auth-ui';
import { SpacesCardComponent } from '@sneat/space-components';
import { SpaceService } from '@sneat/space-services';

// Authenticated landing page for template.app. Reuses the shared
// SpacesCardComponent to list the user's spaces. The menu button opens the side
// menu (in the app shell) which shows the signed-in user + sign-out.
@Component({
  selector: 'rsvpexpress-home-page',
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonMenuButton,
    SpacesCardComponent,
  ],
  // SpaceService and UserRequiredFieldsService are @Injectable() (not
  // providedIn:'root' before @sneat 0.9.1). The embedded SpacesCard -> SpacesList
  // chain needs both, so this root-level landing page provides them.
  providers: [SpaceService, UserRequiredFieldsService],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title class="brand">
          <!-- Site root is OUTSIDE the app's /app/ base href → plain href="/"
               (a routerLink would resolve to /app/). -->
          <a href="/">RSVP.express</a>
          <span class="sep" aria-hidden="true">/</span>
          <!-- App root: routerLink is base-href-aware → renders /app/. -->
          <a routerLink="/">App</a>
        </ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <sneat-spaces-card />
    </ion-content>
  `,
  styles: `
    .brand a {
      color: inherit;
      text-decoration: none;
    }
    .brand a:hover {
      text-decoration: underline;
    }
    .brand .sep {
      margin: 0 0.4rem;
      opacity: 0.5;
    }
  `,
})
export class RsvpexpressHomePageComponent {}

// Reverse proxy for Firebase Auth helper endpoints.
//
// Firebase's redirect/popup sign-in derives `authDomain` from the app origin
// (rsvp.express) and navigates the browser to
// `https://rsvp.express/__/auth/handler` (+ /__/auth/iframe, /__/auth/*.js,
// /__/firebase/*). On Firebase Hosting those paths are auto-served; rsvp.express
// is served by Cloudflare, so they 404 and sign-in cannot complete.
//
// This worker (bound to `rsvp.express/__/*`) forwards those requests to the
// Firebase project's auth domain, exactly like Firebase Hosting's built-in
// reverse proxy — keeping the auth handler/iframe SAME-ORIGIN with the app so
// redirect sign-in works (and Safari/Brave don't block it as third-party).
const FIREBASE_AUTH_HOST = 'sneat-eur3-1.firebaseapp.com';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    url.protocol = 'https:';
    url.hostname = FIREBASE_AUTH_HOST;
    url.port = '';

    // Rebuild headers without the inbound Host so fetch targets firebaseapp.com.
    const headers = new Headers(request.headers);
    headers.delete('host');

    const init = {
      method: request.method,
      headers,
      redirect: 'manual', // pass Firebase's redirects straight back to the browser
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
    }

    return fetch(url.toString(), init);
  },
};

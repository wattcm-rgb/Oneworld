// Where games are kept. This is the same free Firebase project the Traitors app uses, but every Oneworld
// game sits under its own key, games/oneworld-CODE, so the two never touch each other.
// (A Firebase web key is an address, not a password: it is meant to be public.)
self.CONFIG = {
  prefix: 'oneworld-',
  firebase: { apiKey: 'AIzaSyAQXWGzqwV2L7qQ7JeFAggLkcP9LcY-tBA', authDomain: 'traitors-859ce.firebaseapp.com', databaseURL: 'https://traitors-859ce-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'traitors-859ce', appId: '1:540070908318:web:6c34a333e4337cfc3f468f' }
};

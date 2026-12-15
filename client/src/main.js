import angular from 'angular';
import './styles/tokens.css';
import './styles/global.css';
import './styles/layout.css';
import './styles/components.css';
import './app.module.js';

angular.element(document).ready(() => {
  const rootEl = document.getElementById('app');
  if (rootEl) {
    angular.bootstrap(rootEl, ['blessedBitesApp']);
  }
});

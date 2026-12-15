import template from './app-root.html?raw';

function AppRootController($rootScope) {
  const ctrl = this;
  let offRouteChange = null;

  ctrl.$onInit = function onInit() {
    offRouteChange = $rootScope.$on('$routeChangeSuccess', () => {
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
    });
  };

  ctrl.$onDestroy = function onDestroy() {
    if (offRouteChange) {
      offRouteChange();
      offRouteChange = null;
    }
  };
}

AppRootController.$inject = ['$rootScope'];

export const appRootComponent = {
  template,
  controller: AppRootController
};

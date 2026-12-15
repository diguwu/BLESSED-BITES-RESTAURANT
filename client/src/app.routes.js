export function configureRoutes($routeProvider, $locationProvider) {
  $locationProvider.hashPrefix('');

  $routeProvider
    .when('/login', {
      template: '<bb-login-view></bb-login-view>'
    })
    .when('/home', {
      template: '<bb-home-view></bb-home-view>'
    })
    .when('/menu', {
      template: '<bb-menu-view></bb-menu-view>'
    })
    .when('/dashboard', {
      template: '<bb-dashboard-view></bb-dashboard-view>'
    })
    .otherwise({
      redirectTo: '/login'
    });
}

configureRoutes.$inject = ['$routeProvider', '$locationProvider'];

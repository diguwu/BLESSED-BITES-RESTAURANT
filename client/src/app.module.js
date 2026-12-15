import angular from 'angular';
import ngRoute from 'angular-route';

import { configureRoutes } from './app.routes.js';
import { RestaurantStateService } from './services/restaurant-state.service.js';
import { ModalService } from './services/modal.service.js';
import {
  seatSummaryFilter,
  statusTitleFilter,
  timeSlotLabelFilter
} from './filters/restaurant.filters.js';
import { isoDateInputDirective } from './directives/iso-date-input.directive.js';

import { appRootComponent } from './components/app-root/app-root.component.js';
import { tableCardComponent } from './components/table-card/table-card.component.js';
import { dishCardComponent } from './components/dish-card/dish-card.component.js';
import { bookingsDrawerComponent } from './components/drawers/bookings-drawer.component.js';
import { cartDrawerComponent } from './components/drawers/cart-drawer.component.js';
import { managementModalsComponent } from './components/modals/management-modals.component.js';
import { toastBannerComponent } from './components/toast-banner/toast-banner.component.js';

import { loginViewComponent } from './views/login/login.component.js';
import { homeViewComponent } from './views/home/home.component.js';
import { menuViewComponent } from './views/menu/menu.component.js';
import { dashboardViewComponent } from './views/dashboard/dashboard.component.js';

export const appModule = angular
  .module('blessedBitesApp', [ngRoute])
  .config(configureRoutes)
  .service('RestaurantStateService', RestaurantStateService)
  .service('ModalService', ModalService)
  .filter('timeSlotLabel', timeSlotLabelFilter)
  .filter('statusTitle', statusTitleFilter)
  .filter('seatSummary', seatSummaryFilter)
  .directive('bbIsoDateInput', isoDateInputDirective)
  .component('bbApp', appRootComponent)
  .component('bbTableCard', tableCardComponent)
  .component('bbDishCard', dishCardComponent)
  .component('bbBookingsDrawer', bookingsDrawerComponent)
  .component('bbCartDrawer', cartDrawerComponent)
  .component('bbManagementModals', managementModalsComponent)
  .component('bbToastBanner', toastBannerComponent)
  .component('bbLoginView', loginViewComponent)
  .component('bbHomeView', homeViewComponent)
  .component('bbMenuView', menuViewComponent)
  .component('bbDashboardView', dashboardViewComponent);

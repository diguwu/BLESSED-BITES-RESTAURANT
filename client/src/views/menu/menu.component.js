import template from './menu.html?raw';
import { useStoreState } from '../../hooks/use-store-hooks.js';
import {
  buildMenuCategoryCounts,
  filterMenuItems,
  getUserBookings
} from '../../utils/array-helpers.js';

function MenuController($location, RestaurantStateService, ModalService) {
  const ctrl = this;
  ctrl.activeCategory = 'All';
  ctrl.searchQuery = '';
  ctrl.rawMenuItems = [];
  ctrl.visibleDishes = [];
  ctrl.categoryTabs = [];

  ctrl.recomputeDishes = function recomputeDishes() {
    ctrl.categoryTabs = buildMenuCategoryCounts(ctrl.rawMenuItems);
    ctrl.visibleDishes = filterMenuItems(ctrl.rawMenuItems, {
      category: ctrl.activeCategory,
      query: ctrl.searchQuery
    });
  };

  useStoreState(ctrl, RestaurantStateService, (state) => ({
    profile: state.profile,
    rawMenuItems: state.menuItems,
    cartCount: state.cart.reduce((sum, item) => sum + item.quantity, 0),
    myBookingsCount: getUserBookings(state.reservations, state.tables, state.currentUser).length
  }), (state) => {
    if (!state.currentUser) {
      $location.path('/login');
      return;
    }
    ctrl.recomputeDishes();
  });

  ctrl.setCategory = function setCategory(category) {
    ctrl.activeCategory = category;
    ctrl.recomputeDishes();
  };

  ctrl.addToOrder = function addToOrder(dish) {
    RestaurantStateService.addToCart(dish);
  };

  ctrl.openCart = function openCart() {
    ModalService.openDrawer('cart');
  };

  ctrl.openBookings = function openBookings() {
    ModalService.openDrawer('bookings');
  };
}

MenuController.$inject = ['$location', 'RestaurantStateService', 'ModalService'];

export const menuViewComponent = {
  template,
  controller: MenuController
};

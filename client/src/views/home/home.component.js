import template from './home.html?raw';
import styles from './home.module.css';
import { useStoreState } from '../../hooks/use-store-hooks.js';
import {
  filterTables,
  getFeaturedDishes,
  getUserBookings
} from '../../utils/array-helpers.js';

function HomeController($location, RestaurantStateService, ModalService) {
  const ctrl = this;
  ctrl.styles = styles;

  useStoreState(ctrl, RestaurantStateService, (state) => {
    const tables = state.tables;
    const availableTables = filterTables(tables, { status: 'available' });
    const reservedTables = tables.filter((t) => t.status !== 'available');
    const myBookings = getUserBookings(state.reservations, tables, state.currentUser);
    const cartCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);

    return {
      profile: state.profile,
      currentUser: state.currentUser,
      tables,
      availableTables,
      reservedTables,
      featuredDishes: getFeaturedDishes(state.menuItems),
      totalDishes: state.menuItems.length,
      myBookingsCount: myBookings.length,
      cartCount
    };
  }, (state) => {
    if (!state.currentUser) {
      $location.path('/login');
    }
  });

  ctrl.scrollToTables = function scrollToTables() {
    const el = document.getElementById('choose-table');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  ctrl.openBookModal = function openBookModal(table) {
    ModalService.openModal('bookTable', { table });
  };

  ctrl.openBookings = function openBookings() {
    ModalService.openDrawer('bookings');
  };

  ctrl.openCart = function openCart() {
    ModalService.openDrawer('cart');
  };

  ctrl.addToOrder = function addToOrder(dish) {
    RestaurantStateService.addToCart(dish);
  };
}

HomeController.$inject = ['$location', 'RestaurantStateService', 'ModalService'];

export const homeViewComponent = {
  template,
  controller: HomeController
};

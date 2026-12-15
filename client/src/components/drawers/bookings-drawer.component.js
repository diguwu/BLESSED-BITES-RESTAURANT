import template from './bookings-drawer.html?raw';
import styles from './drawer.module.css';
import { useStoreState } from '../../hooks/use-store-hooks.js';
import { getUserBookings } from '../../utils/array-helpers.js';

function BookingsDrawerController($location, RestaurantStateService, ModalService) {
  const ctrl = this;
  ctrl.styles = styles;
  ctrl.isOpen = false;
  ctrl.bookings = [];

  useStoreState(ctrl, RestaurantStateService, (state) => ({
    profile: state.profile,
    bookings: getUserBookings(state.reservations, state.tables, state.currentUser)
  }));

  useStoreState(ctrl, ModalService, (modalState) => ({
    isOpen: modalState.activeDrawer === 'bookings'
  }));

  ctrl.close = function close() {
    ModalService.closeDrawer();
  };

  ctrl.handleBackdrop = function handleBackdrop(event) {
    if (event.target === event.currentTarget) {
      ctrl.close();
    }
  };

  ctrl.cancelBooking = function cancelBooking(reservationId) {
    RestaurantStateService.cancelReservation(reservationId);
  };

  ctrl.logout = function logout() {
    ModalService.closeDrawer();
    RestaurantStateService.logout();
    $location.path('/login');
  };
}

BookingsDrawerController.$inject = ['$location', 'RestaurantStateService', 'ModalService'];

export const bookingsDrawerComponent = {
  template,
  controller: BookingsDrawerController
};

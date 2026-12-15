import template from './cart-drawer.html?raw';
import styles from './drawer.module.css';
import { useStoreState } from '../../hooks/use-store-hooks.js';

function CartDrawerController(RestaurantStateService, ModalService) {
  const ctrl = this;
  ctrl.styles = styles;
  ctrl.isOpen = false;
  ctrl.orderType = 'Takeout';
  ctrl.cart = [];
  ctrl.total = 0;

  useStoreState(ctrl, RestaurantStateService, (state) => ({
    cart: state.cart,
    total: state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }));

  useStoreState(ctrl, ModalService, (modalState) => ({
    isOpen: modalState.activeDrawer === 'cart'
  }));

  ctrl.close = function close() {
    ModalService.closeDrawer();
  };

  ctrl.handleBackdrop = function handleBackdrop(event) {
    if (event.target === event.currentTarget) {
      ctrl.close();
    }
  };

  ctrl.updateQty = function updateQty(itemId, delta) {
    RestaurantStateService.updateCartQty(itemId, delta);
  };

  ctrl.placeOrder = function placeOrder() {
    const res = RestaurantStateService.placeOrder(ctrl.orderType);
    if (res.ok) {
      ctrl.close();
    }
  };
}

CartDrawerController.$inject = ['RestaurantStateService', 'ModalService'];

export const cartDrawerComponent = {
  template,
  controller: CartDrawerController
};

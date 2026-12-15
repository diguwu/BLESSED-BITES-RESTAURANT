import template from './toast-banner.html?raw';
import { useStoreState } from '../../hooks/use-store-hooks.js';

function ToastBannerController(RestaurantStateService) {
  const ctrl = this;

  useStoreState(ctrl, RestaurantStateService, (state) => ({
    toast: state.toast
  }));

  ctrl.dismiss = function dismiss() {
    RestaurantStateService.clearToast();
  };
}

ToastBannerController.$inject = ['RestaurantStateService'];

export const toastBannerComponent = {
  template,
  controller: ToastBannerController
};

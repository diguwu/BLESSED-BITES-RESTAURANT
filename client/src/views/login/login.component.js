import template from './login.html?raw';
import styles from './login.module.css';
import { useStoreState } from '../../hooks/use-store-hooks.js';

function LoginController($location, RestaurantStateService) {
  const ctrl = this;
  ctrl.styles = styles;
  ctrl.mode = 'login';
  ctrl.role = 'customer';
  ctrl.submitting = false;
  ctrl.errorMessage = '';

  ctrl.form = {
    name: '',
    email: '',
    password: ''
  };

  useStoreState(ctrl, RestaurantStateService, (state) => ({
    profile: state.profile,
    currentUser: state.currentUser
  }), (state) => {
    if (state.currentUser) {
      $location.path(state.currentUser.role === 'owner' ? '/dashboard' : '/home');
    }
  });

  ctrl.toggleMode = function toggleMode(nextMode) {
    ctrl.mode = nextMode;
    ctrl.role = 'customer';
    ctrl.errorMessage = '';
  };

  ctrl.toggleRole = function toggleRole() {
    ctrl.mode = 'login';
    ctrl.role = ctrl.role === 'owner' ? 'customer' : 'owner';
    ctrl.errorMessage = '';
    ctrl.form.email = '';
    ctrl.form.password = '';
  };

  ctrl.fillDemo = function fillDemo() {
    if (ctrl.role === 'owner') {
      ctrl.form.email = 'admin@blessedbites.com';
      ctrl.form.password = 'admin123';
    } else {
      ctrl.form.email = 'demo@gmail.com';
      ctrl.form.password = 'demo123';
    }
    ctrl.errorMessage = '';
  };

  ctrl.submit = function submit() {
    ctrl.errorMessage = '';
    ctrl.submitting = true;

    const action =
      ctrl.mode === 'register'
        ? RestaurantStateService.register(ctrl.form)
        : RestaurantStateService.login({
            email: ctrl.form.email,
            password: ctrl.form.password,
            role: ctrl.role
          });

    Promise.resolve(action).then((result) => {
      ctrl.submitting = false;
      if (!result.ok) {
        ctrl.errorMessage = result.error || 'Authentication failed.';
        return;
      }
      $location.path(result.user.role === 'owner' ? '/dashboard' : '/home');
    });
  };
}

LoginController.$inject = ['$location', 'RestaurantStateService'];

export const loginViewComponent = {
  template,
  controller: LoginController
};

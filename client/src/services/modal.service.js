export function ModalService($rootScope) {
  let state = {
    activeModal: null, // 'bookTable' | 'addTable' | 'dishForm' | 'editProfile' | null
    activeDrawer: null, // 'bookings' | 'cart' | null
    payload: null
  };
  const listeners = new Set();

  function notify() {
    listeners.forEach((fn) => fn(state));
    $rootScope.$evalAsync();
  }

  return {
    getState() {
      return state;
    },
    subscribe(fn) {
      listeners.add(fn);
      fn(state);
      return () => listeners.delete(fn);
    },
    openModal(modalName, payload = null) {
      state = { ...state, activeModal: modalName, payload };
      notify();
    },
    closeModal() {
      state = { ...state, activeModal: null, payload: null };
      notify();
    },
    openDrawer(drawerName) {
      state = { ...state, activeDrawer: drawerName };
      notify();
    },
    closeDrawer() {
      state = { ...state, activeDrawer: null };
      notify();
    }
  };
}

ModalService.$inject = ['$rootScope'];

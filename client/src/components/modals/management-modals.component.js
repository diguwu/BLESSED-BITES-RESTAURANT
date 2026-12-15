import template from './management-modals.html?raw';
import { MENU_CATEGORIES, TIME_SLOTS, getTodayIsoDate } from '../../data/seed-data.js';
import { useStoreState } from '../../hooks/use-store-hooks.js';

function ManagementModalsController(RestaurantStateService, ModalService) {
  const ctrl = this;
  ctrl.categories = MENU_CATEGORIES;
  ctrl.timeSlots = TIME_SLOTS;
  ctrl.activeModal = null;
  ctrl.errorMessage = '';
  ctrl.editingDishId = null;

  ctrl.bookForm = {};
  ctrl.tableForm = {};
  ctrl.dishForm = {};
  ctrl.profileForm = {};

  useStoreState(ctrl, RestaurantStateService, (state) => ({
    profile: state.profile,
    currentUser: state.currentUser
  }));

  useStoreState(ctrl, ModalService, (modalState) => ({
    activeModal: modalState.activeModal,
    modalPayload: modalState.payload
  }), (modalState) => {
    ctrl.errorMessage = '';
    if (modalState.activeModal === 'bookTable' && modalState.payload?.table) {
      const tbl = modalState.payload.table;
      ctrl.bookForm = {
        tableId: tbl.id,
        tableName: tbl.number,
        floor: tbl.floor,
        maxCapacity: tbl.capacity,
        guestName: ctrl.currentUser?.name || 'Guest',
        guestEmail: ctrl.currentUser?.email || '',
        date: getTodayIsoDate(),
        timeSlot: '19:30',
        partySize: Math.min(tbl.capacity, 2),
        occasion: 'Evening Dining',
        notes: ''
      };
    } else if (modalState.activeModal === 'addTable') {
      ctrl.tableForm = {
        number: '',
        capacity: 4,
        floor: 'Floor 1',
        image: '/images/dining-hero.jpg'
      };
    } else if (modalState.activeModal === 'dishForm') {
      const dish = modalState.payload?.dish || null;
      ctrl.editingDishId = dish ? dish.id : null;
      ctrl.dishForm = dish
        ? { ...dish }
        : {
            name: '',
            category: 'Main Course',
            price: 169,
            image: '/images/dish-risotto.jpg',
            description: '',
            featured: false
          };
    } else if (modalState.activeModal === 'editProfile') {
      ctrl.profileForm = { ...ctrl.profile };
    }
  });

  ctrl.close = function close() {
    ModalService.closeModal();
  };

  ctrl.handleBackdrop = function handleBackdrop(event) {
    if (event.target === event.currentTarget) {
      ctrl.close();
    }
  };

  ctrl.submitBooking = function submitBooking() {
    ctrl.errorMessage = '';
    const res = RestaurantStateService.createReservation(ctrl.bookForm);
    if (!res.ok) {
      ctrl.errorMessage = res.error;
      return;
    }
    ctrl.close();
  };

  ctrl.submitAddTable = function submitAddTable() {
    ctrl.errorMessage = '';
    const res = RestaurantStateService.createTable(ctrl.tableForm);
    if (!res.ok) {
      ctrl.errorMessage = res.error;
      return;
    }
    ctrl.close();
  };

  ctrl.submitDish = function submitDish() {
    ctrl.errorMessage = '';
    const res = ctrl.editingDishId
      ? RestaurantStateService.updateMenuItem(ctrl.editingDishId, ctrl.dishForm)
      : RestaurantStateService.createMenuItem(ctrl.dishForm);
    if (!res.ok) {
      ctrl.errorMessage = res.error;
      return;
    }
    ctrl.close();
  };

  ctrl.submitProfile = function submitProfile() {
    RestaurantStateService.updateProfile(ctrl.profileForm);
    ctrl.close();
  };
}

ManagementModalsController.$inject = ['RestaurantStateService', 'ModalService'];

export const managementModalsComponent = {
  template,
  controller: ManagementModalsController
};

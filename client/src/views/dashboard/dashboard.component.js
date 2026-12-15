import template from './dashboard.html?raw';
import styles from './dashboard.module.css';
import { ORDER_STATUSES } from '../../data/seed-data.js';
import { useStoreState } from '../../hooks/use-store-hooks.js';
import {
  buildMenuCategoryCounts,
  buildOrderStatusTabs,
  enrichTablesWithReservations,
  filterMenuItems,
  filterOrdersByStatus
} from '../../utils/array-helpers.js';

function DashboardController($location, RestaurantStateService, ModalService) {
  const ctrl = this;
  ctrl.styles = styles;
  ctrl.orderStatuses = ORDER_STATUSES;
  ctrl.orderStatusFilter = 'All Orders';
  ctrl.menuCategoryFilter = 'All';
  ctrl.rawOrders = [];
  ctrl.rawMenuItems = [];
  ctrl.visibleOrders = [];
  ctrl.orderTabs = [];
  ctrl.visibleMenuItems = [];
  ctrl.menuCategoryTabs = [];

  ctrl.recomputeLists = function recomputeLists() {
    ctrl.orderTabs = buildOrderStatusTabs(ctrl.rawOrders);
    ctrl.visibleOrders = filterOrdersByStatus(ctrl.rawOrders, ctrl.orderStatusFilter);
    ctrl.menuCategoryTabs = buildMenuCategoryCounts(ctrl.rawMenuItems);
    ctrl.visibleMenuItems = filterMenuItems(ctrl.rawMenuItems, {
      category: ctrl.menuCategoryFilter
    });
  };

  useStoreState(ctrl, RestaurantStateService, (state) => {
    const tables = state.tables;
    const totalTables = tables.length;
    const bookedCount = tables.filter((t) => t.status !== 'available').length;
    const freeCount = totalTables - bookedCount;
    const occupancyPct = totalTables > 0 ? Math.round((bookedCount / totalTables) * 100) : 0;
    const activeOrders = state.orders.filter((o) => o.status !== 'Delivered').length;

    return {
      profile: state.profile,
      currentUser: state.currentUser,
      enrichedTables: enrichTablesWithReservations(tables, state.reservations),
      rawOrders: state.orders,
      rawMenuItems: state.menuItems,
      kpis: {
        totalTables,
        bookedCount,
        freeCount,
        occupancyPct,
        activeOrders
      }
    };
  }, (state) => {
    if (!state.currentUser || state.currentUser.role !== 'owner') {
      $location.path('/login');
      return;
    }
    ctrl.recomputeLists();
  });

  ctrl.slugify = function slugify(text) {
    return String(text || '').toLowerCase().replace(/\s+/g, '-');
  };

  ctrl.setOrderFilter = function setOrderFilter(label) {
    ctrl.orderStatusFilter = label;
    ctrl.recomputeLists();
  };

  ctrl.setMenuCategory = function setMenuCategory(category) {
    ctrl.menuCategoryFilter = category;
    ctrl.recomputeLists();
  };

  ctrl.refresh = function refresh() {
    RestaurantStateService.refreshState();
  };

  ctrl.changeOrderStatus = function changeOrderStatus(orderId, status) {
    RestaurantStateService.updateOrderStatus(orderId, status);
  };

  ctrl.freeTable = function freeTable(table) {
    if (table.activeBooking) {
      RestaurantStateService.cancelReservation(table.activeBooking.id);
    } else {
      RestaurantStateService.setTableStatus(table.id, 'available');
    }
  };

  ctrl.deleteTable = function deleteTable(tableId) {
    RestaurantStateService.deleteTable(tableId);
  };

  ctrl.deleteDish = function deleteDish(itemId) {
    RestaurantStateService.deleteMenuItem(itemId);
  };

  ctrl.openEditProfile = function openEditProfile() {
    ModalService.openModal('editProfile');
  };

  ctrl.openAddFood = function openAddFood() {
    ModalService.openModal('dishForm', null);
  };

  ctrl.openEditDish = function openEditDish(dish) {
    ModalService.openModal('dishForm', { dish });
  };

  ctrl.openAddTable = function openAddTable() {
    ModalService.openModal('addTable');
  };

  ctrl.logout = function logout() {
    RestaurantStateService.logout();
    $location.path('/login');
  };
}

DashboardController.$inject = ['$location', 'RestaurantStateService', 'ModalService'];

export const dashboardViewComponent = {
  template,
  controller: DashboardController
};

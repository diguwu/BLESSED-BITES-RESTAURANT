import { createRestaurantStore } from './store-core.js';

export function RestaurantStateService($http, $rootScope, $timeout) {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  const store = createRestaurantStore(storage);
  let toastTimer = null;

  store.subscribe((snapshot) => {
    if (snapshot.toast) {
      if (toastTimer) $timeout.cancel(toastTimer);
      toastTimer = $timeout(() => store.clearToast(), 3600);
    }
    $rootScope.$evalAsync();
  });

  function syncWithServer(requestPromise) {
    return requestPromise
      .then((response) => {
        if (response?.data?.state) {
          store.hydrateFromServer(response.data.state);
        } else if (response?.data?.tables) {
          store.hydrateFromServer(response.data);
        }
        return response;
      })
      .catch(() => null);
  }

  function refreshState() {
    return syncWithServer($http.get('/api/state'));
  }

  refreshState();

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    clearToast: store.clearToast,
    showToast: store.showToast,
    refreshState,

    login(credentials) {
      return $http
        .post('/api/auth/login', credentials)
        .then((res) => {
          store.setCurrentUser(res.data.user);
          return { ok: true, user: res.data.user };
        })
        .catch((err) => {
          if (err && err.status >= 400 && err.status < 500) {
            return { ok: false, error: err.data?.error || 'Sign-in failed.' };
          }
          return store.loginLocal(credentials);
        });
    },

    register(payload) {
      return $http
        .post('/api/auth/register', payload)
        .then((res) => {
          store.setCurrentUser(res.data.user);
          return { ok: true, user: res.data.user };
        })
        .catch((err) => {
          if (err && err.status >= 400 && err.status < 500) {
            return { ok: false, error: err.data?.error || 'Registration failed.' };
          }
          return store.registerLocal(payload);
        });
    },

    logout: store.logout,

    createReservation(payload) {
      const localResult = store.createReservation(payload);
      if (localResult.ok) {
        syncWithServer($http.post('/api/reservations', payload));
      }
      return localResult;
    },

    cancelReservation(reservationId) {
      const localResult = store.cancelReservation(reservationId);
      if (localResult.ok) {
        syncWithServer($http.post(`/api/reservations/${reservationId}/cancel`, {}));
      }
      return localResult;
    },

    createTable(payload) {
      const localResult = store.createTable(payload);
      if (localResult.ok) {
        syncWithServer($http.post('/api/tables', payload));
      }
      return localResult;
    },

    deleteTable(tableId) {
      const localResult = store.deleteTable(tableId);
      if (localResult.ok) {
        syncWithServer($http.delete(`/api/tables/${tableId}`));
      }
      return localResult;
    },

    setTableStatus(tableId, status) {
      const localResult = store.setTableStatus(tableId, status);
      if (localResult.ok) {
        syncWithServer($http.patch(`/api/tables/${tableId}/status`, { status }));
      }
      return localResult;
    },

    addToCart: store.addToCart,
    updateCartQty: store.updateCartQty,

    placeOrder(orderType = 'Takeout') {
      const snapshot = store.getState();
      const orderPayload = {
        customerName: snapshot.currentUser?.name || 'Guest',
        customerEmail: snapshot.currentUser?.email || '',
        orderType,
        items: snapshot.cart
      };
      const localResult = store.placeOrder(orderType);
      if (localResult.ok) {
        syncWithServer($http.post('/api/orders', orderPayload));
      }
      return localResult;
    },

    updateOrderStatus(orderId, status) {
      const localResult = store.updateOrderStatus(orderId, status);
      if (localResult.ok) {
        syncWithServer($http.patch(`/api/orders/${orderId}/status`, { status }));
      }
      return localResult;
    },

    createMenuItem(payload) {
      const localResult = store.createMenuItem(payload);
      if (localResult.ok) {
        syncWithServer($http.post('/api/menu', payload));
      }
      return localResult;
    },

    updateMenuItem(itemId, updates) {
      const localResult = store.updateMenuItem(itemId, updates);
      if (localResult.ok) {
        syncWithServer($http.patch(`/api/menu/${itemId}`, updates));
      }
      return localResult;
    },

    deleteMenuItem(itemId) {
      const localResult = store.deleteMenuItem(itemId);
      if (localResult.ok) {
        syncWithServer($http.delete(`/api/menu/${itemId}`));
      }
      return localResult;
    },

    updateProfile(updates) {
      const localResult = store.updateProfile(updates);
      if (localResult.ok) {
        syncWithServer($http.patch('/api/profile', updates));
      }
      return localResult;
    },

    resetDemoData() {
      store.resetDemoData();
      syncWithServer($http.post('/api/reset', {}));
    }
  };
}

RestaurantStateService.$inject = ['$http', '$rootScope', '$timeout'];

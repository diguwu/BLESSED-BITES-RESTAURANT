/**
 * Lifecycle & reactive state hooks for AngularJS 1.x component controllers.
 * Wraps AngularJS $onInit / $onDestroy hooks so components cleanly subscribe
 * to centralized store slices and automatically clean up on unmount.
 */
export function useStoreState(ctrl, storeService, mapState, onChangeCallback = null) {
  let unsubscribe = null;
  const originalOnInit = typeof ctrl.$onInit === 'function' ? ctrl.$onInit.bind(ctrl) : null;
  const originalOnDestroy = typeof ctrl.$onDestroy === 'function' ? ctrl.$onDestroy.bind(ctrl) : null;

  function applySnapshot(snapshot) {
    const mapped = mapState(snapshot);
    Object.assign(ctrl, mapped);
    if (typeof onChangeCallback === 'function') {
      onChangeCallback(snapshot, mapped);
    }
  }

  ctrl.$onInit = function onInitHook() {
    if (originalOnInit) {
      originalOnInit();
    }
    unsubscribe = storeService.subscribe((snapshot) => {
      applySnapshot(snapshot);
    });
  };

  ctrl.$onDestroy = function onDestroyHook() {
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
    if (originalOnDestroy) {
      originalOnDestroy();
    }
  };
}

/**
 * Registers an AngularJS $onChanges hook handler cleanly without clobbering
 * existing controller logic.
 */
export function useInputChangeHook(ctrl, handler) {
  const originalOnChanges = typeof ctrl.$onChanges === 'function' ? ctrl.$onChanges.bind(ctrl) : null;
  ctrl.$onChanges = function onChangesHook(changesObj) {
    if (originalOnChanges) {
      originalOnChanges(changesObj);
    }
    handler(changesObj);
  };
}

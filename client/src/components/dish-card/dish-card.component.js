import template from './dish-card.html?raw';
import styles from './dish-card.module.css';

function DishCardController() {
  const ctrl = this;
  ctrl.styles = styles;
}

export const dishCardComponent = {
  bindings: {
    dish: '<',
    onAdd: '&'
  },
  template,
  controller: DishCardController
};

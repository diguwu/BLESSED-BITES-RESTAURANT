import template from './table-card.html?raw';
import styles from './table-card.module.css';

function TableCardController() {
  const ctrl = this;
  ctrl.styles = styles;
}

export const tableCardComponent = {
  bindings: {
    table: '<',
    onBook: '&'
  },
  template,
  controller: TableCardController
};

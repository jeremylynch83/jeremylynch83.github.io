import Vue from "vue";
import {
    BButton, BButtonGroup, BContainer, BDropdown, BDropdownItem,
    BFormGroup, BFormInput, BJumbotron, BLink, BNavItem, BNavItemDropdown,
    BNavbar, BNavbarBrand, BNavbarNav, BTable, ModalPlugin
} from "bootstrap-vue";

// Keep the existing BootstrapVue components used on index.html. ModalPlugin
// also registers v-b-modal and preserves the existing modal events.
Vue.use(ModalPlugin);
for (const [name, component] of Object.entries({
    "b-button": BButton,
    "b-button-group": BButtonGroup,
    "b-container": BContainer,
    "b-dropdown": BDropdown,
    "b-dropdown-item": BDropdownItem,
    "b-form-group": BFormGroup,
    "b-form-input": BFormInput,
    "b-jumbotron": BJumbotron,
    "b-link": BLink,
    "b-nav-item": BNavItem,
    "b-nav-item-dropdown": BNavItemDropdown,
    "b-navbar": BNavbar,
    "b-navbar-brand": BNavbarBrand,
    "b-navbar-nav": BNavbarNav,
    "b-table": BTable
})) Vue.component(name, component);

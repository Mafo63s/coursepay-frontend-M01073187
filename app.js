const { createApp } = Vue;

const DEFAULT_API_BASE_URL = 'https://coursepay-backend-m01073187.onrender.com';

createApp({
  data() {
    return {
      apiBaseUrl: DEFAULT_API_BASE_URL,
      lessons: [],
      allLessonsCache: [],
      teachers: [],
      enrolments: {},
      cart: [],
      showCart: false,
      loading: true,
      loadError: '',
      searchQuery: '',
      selectedTeacherId: 'All',
      selectedCategory: 'All',
      selectedLocation: 'All',
      sortAttribute: 'subject',
      sortOrder: 'asc',
      selectedLesson: null,
      toastMessage: '',
      checkoutForm: {
        name: '',
        phone: ''
      },
      checkoutTouched: {
        name: false,
        phone: false
      },
      submittingOrder: false,
      checkoutError: '',
      orderConfirmation: null
    };
  },
  computed: {
    heroImageUrl() {
      return `${this.apiBaseUrl}/images/hero.jpg`;
    },
    cartTotalSpaces() {
      return this.cart.reduce((total, item) => total + item.spaces, 0);
    },
    cartTotalPrice() {
      return this.cart.reduce((total, item) => total + item.lesson.price * item.spaces, 0);
    }
  },
  methods: {
    toggleCartView() {
      if (this.cartTotalSpaces === 0 && !this.showCart) {
        return;
      }
      this.showCart = !this.showCart;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    openCatalogView() {
      this.showCart = false;
    },
    scrollToCatalog() {
      const section = document.getElementById('activities-catalog');
      if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
      }
    },
    onSearchInput() {
      // Backend search handler connected in Commit #9
    },
    clearSearch() {
      this.searchQuery = '';
    },
    getImageUrl(filename) {
      return `${this.apiBaseUrl}/images/${filename}`;
    },
    handleImageError(event) {
      event.target.src =
        "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22800%22%20height%3D%22600%22%20viewBox%3D%220%200%20800%20600%22%3E%3Crect%20fill%3D%22%23EAE5DC%22%20width%3D%22800%22%20height%3D%22600%22%2F%3E%3Ctext%20fill%3D%22%235C5852%22%20font-family%3D%22Georgia,serif%22%20font-size%3D%2224%22%20x%3D%2250%25%22%20y%3D%2250%25%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%3ECoursepay%20London%20Cohort%3C%2Ftext%3E%3C%2Fsvg%3E";
    }
  }
}).mount('#app');

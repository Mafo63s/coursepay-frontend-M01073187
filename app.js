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
      categoryOptions: ['All', 'STEM', 'Tech', 'Strategy', 'Creative', 'Music', 'Athletics'],
      locationOptions: [
        'All',
        'Camden',
        'Hendon',
        'Hampstead',
        'Greenwich',
        'Kensington',
        'Westminster',
        'Islington',
        'Chelsea',
        'Stratford',
        'Richmond'
      ],
      sortAttribute: 'subject',
      sortOrder: 'asc',
      sortOptions: [
        { key: 'subject', label: 'Subject' },
        { key: 'location', label: 'Location' },
        { key: 'price', label: 'Price' },
        { key: 'spaces', label: 'Availability (Spaces)' },
        { key: 'teacher', label: 'Teacher' }
      ],
      selectedLesson: null,
      toastMessage: '',
      toastTimer: null,
      searchTimer: null,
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
    },
    isNameValid() {
      const trimmed = this.checkoutForm.name.trim();
      return trimmed.length > 0 && /^[A-Za-z\s]+$/.test(trimmed);
    },
    isPhoneValid() {
      const trimmed = this.checkoutForm.phone.trim();
      return trimmed.length > 0 && /^[0-9]+$/.test(trimmed);
    },
    canCheckout() {
      return this.cart.length > 0 && this.isNameValid && this.isPhoneValid;
    },
    hasActiveFilters() {
      return (
        this.searchQuery.trim().length > 0 ||
        this.selectedTeacherId !== 'All' ||
        this.selectedCategory !== 'All' ||
        this.selectedLocation !== 'All'
      );
    },
    selectedTeacherName() {
      if (this.selectedTeacherId === 'All') return '';
      const found = this.teachers.find((t) => t.teacherId === this.selectedTeacherId);
      return found ? `${found.firstName} ${found.lastName}` : this.selectedTeacherId;
    },
    displayedLessons() {
      const filtered = this.lessons.filter((lesson) => {
        const matchesCategory =
          this.selectedCategory === 'All' || lesson.category === this.selectedCategory;
        const matchesLocation =
          this.selectedLocation === 'All' || lesson.location === this.selectedLocation;
        return matchesCategory && matchesLocation;
      });

      const direction = this.sortOrder === 'asc' ? 1 : -1;

      return [...filtered].sort((a, b) => {
        if (this.sortAttribute === 'price') {
          return (Number(a.price) - Number(b.price)) * direction;
        }
        if (this.sortAttribute === 'spaces') {
          return (Number(a.spaces) - Number(b.spaces)) * direction;
        }
        if (this.sortAttribute === 'location') {
          return String(a.location).localeCompare(String(b.location)) * direction;
        }
        if (this.sortAttribute === 'teacher') {
          const teacherA = `${a.teacherFirstName || ''} ${a.teacherLastName || ''}`.trim();
          const teacherB = `${b.teacherFirstName || ''} ${b.teacherLastName || ''}`.trim();
          return teacherA.localeCompare(teacherB) * direction;
        }
        return String(a.subject).localeCompare(String(b.subject)) * direction;
      });
    }
  },
  methods: {
    fetchLessons() {
      this.loading = true;
      this.loadError = '';

      return fetch(`${this.apiBaseUrl}/lessons`)
        .then((response) => {
          if (!response.ok) {
            throw new Error(`Unable to retrieve lessons (HTTP ${response.status})`);
          }
          return response.json();
        })
        .then((data) => {
          const synced = this.applyCartReservations(data);
          this.allLessonsCache = synced;
          this.lessons = synced;
          this.fetchAllEnrolments(synced);
        })
        .catch((err) => {
          console.error('Error loading lessons:', err);
          this.loadError =
            'Unable to load classes from the server right now. If the Render service is waking from sleep, wait a few seconds and click Retry.';
        })
        .finally(() => {
          this.loading = false;
        });
    },
    applyCartReservations(rawLessons) {
      return rawLessons.map((lesson) => {
        const inCart = this.cart.find((item) => item.lesson._id === lesson._id);
        const reserved = inCart ? inCart.spaces : 0;
        return {
          ...lesson,
          spaces: Math.max(0, Number(lesson.spaces) - reserved)
        };
      });
    },
    fetchTeachers() {
      return fetch(`${this.apiBaseUrl}/teachers`)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`Unable to retrieve teachers (${res.status})`);
          }
          return res.json();
        })
        .then((data) => {
          this.teachers = data;
        })
        .catch((err) => {
          console.error('Error loading teachers:', err);
        });
    },
    selectTeacher(teacherId) {
      this.selectedTeacherId = teacherId;
      this.searchQuery = '';

      if (teacherId === 'All') {
        this.lessons = [...this.allLessonsCache];
        return;
      }

      fetch(`${this.apiBaseUrl}/teachers/${encodeURIComponent(teacherId)}/lessons`)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`Unable to retrieve teacher lessons (${res.status})`);
          }
          return res.json();
        })
        .then((payload) => {
          const teacherLessons = Array.isArray(payload.lessons) ? payload.lessons : [];
          this.lessons = this.applyCartReservations(teacherLessons);
        })
        .catch((err) => {
          console.error('Teacher lessons filter error:', err);
          this.lessons = this.allLessonsCache.filter((l) => l.teacherId === teacherId);
        });
    },
    getCategoryCount(category) {
      if (category === 'All') return this.allLessonsCache.length;
      return this.allLessonsCache.filter((l) => l.category === category).length;
    },
    fetchLessonEnrolment(lessonId) {
      return fetch(`${this.apiBaseUrl}/enrolment/${encodeURIComponent(lessonId)}`)
        .then((res) => {
          if (!res.ok) return null;
          return res.json();
        })
        .then((data) => {
          if (data && typeof data.enrolled === 'number') {
            this.enrolments = {
              ...this.enrolments,
              [lessonId]: data.enrolled
            };
          }
        })
        .catch(() => {});
    },
    fetchAllEnrolments(lessonsList) {
      lessonsList.forEach((lesson) => {
        if (lesson && lesson._id) {
          this.fetchLessonEnrolment(lesson._id);
        }
      });
    },
    getEnrolledCount(lessonId) {
      return this.enrolments[lessonId] || 0;
    },
    getCartQuantityForLesson(lessonId) {
      const found = this.cart.find((item) => item.lesson._id === lessonId);
      return found ? found.spaces : 0;
    },
    handleKeydown(event) {
      if (event.key === 'Escape') {
        if (this.orderConfirmation) {
          this.orderConfirmation = null;
        } else if (this.selectedLesson) {
          this.selectedLesson = null;
        }
      }
    },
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
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }

      const trimmed = this.searchQuery.trim();
      if (!trimmed) {
        this.selectedTeacherId = 'All';
        this.lessons = [...this.allLessonsCache];
        return;
      }

      this.searchTimer = setTimeout(() => {
        this.selectedTeacherId = 'All';
        fetch(`${this.apiBaseUrl}/search?q=${encodeURIComponent(trimmed)}`)
          .then((res) => {
            if (!res.ok) {
              throw new Error(`Search request failed (${res.status})`);
            }
            return res.json();
          })
          .then((results) => {
            this.lessons = this.applyCartReservations(results);
          })
          .catch((err) => {
            console.error('Backend search error:', err);
          });
      }, 220);
    },
    clearSearch() {
      this.searchQuery = '';
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }
      if (this.selectedTeacherId === 'All') {
        this.lessons = [...this.allLessonsCache];
      }
    },
    resetAllFilters() {
      this.searchQuery = '';
      this.selectedTeacherId = 'All';
      this.selectedCategory = 'All';
      this.selectedLocation = 'All';
      this.lessons = [...this.allLessonsCache];
    },
    addToCart(lesson) {
      if (!lesson || lesson.spaces <= 0) {
        return;
      }

      this.adjustLessonSpaces(lesson._id, -1);

      const existing = this.cart.find((item) => item.lesson._id === lesson._id);
      if (existing) {
        existing.spaces += 1;
      } else {
        const canonical =
          this.allLessonsCache.find((l) => l._id === lesson._id) || lesson;
        this.cart.push({
          lesson: canonical,
          spaces: 1
        });
      }

      this.toastMessage = `${lesson.subject} (${lesson.location})`;
      if (this.toastTimer) {
        clearTimeout(this.toastTimer);
      }
      this.toastTimer = setTimeout(() => {
        this.toastMessage = '';
      }, 4000);
    },
    adjustLessonSpaces(lessonId, delta) {
      const targetActive = this.lessons.find((l) => l._id === lessonId);
      const targetCached = this.allLessonsCache.find((l) => l._id === lessonId);

      if (targetActive) {
        targetActive.spaces = Math.max(0, targetActive.spaces + delta);
      }
      if (targetCached && targetCached !== targetActive) {
        targetCached.spaces = Math.max(0, targetCached.spaces + delta);
      }
      if (
        this.selectedLesson &&
        this.selectedLesson._id === lessonId &&
        this.selectedLesson !== targetActive &&
        this.selectedLesson !== targetCached
      ) {
        this.selectedLesson.spaces = Math.max(0, this.selectedLesson.spaces + delta);
      }
    },
    decrementCartItem(lessonId) {
      const index = this.cart.findIndex((item) => item.lesson._id === lessonId);
      if (index === -1) return;

      this.adjustLessonSpaces(lessonId, 1);

      if (this.cart[index].spaces > 1) {
        this.cart[index].spaces -= 1;
      } else {
        this.cart.splice(index, 1);
      }
    },
    removeCartItem(lessonId) {
      const index = this.cart.findIndex((item) => item.lesson._id === lessonId);
      if (index === -1) return;

      const countToRestore = this.cart[index].spaces;
      this.adjustLessonSpaces(lessonId, countToRestore);
      this.cart.splice(index, 1);
    },
    touchCheckoutField(field) {
      this.checkoutTouched[field] = true;
    },
    submitCheckout() {
      if (!this.canCheckout || this.submittingOrder) {
        return;
      }

      this.submittingOrder = true;
      this.checkoutError = '';

      const cartSnapshot = [...this.cart];
      const lessonIDs = [];
      const items = cartSnapshot.map((entry) => {
        for (let i = 0; i < entry.spaces; i += 1) {
          lessonIDs.push(entry.lesson._id);
        }
        return {
          lessonId: entry.lesson._id,
          subject: entry.lesson.subject,
          location: entry.lesson.location,
          price: entry.lesson.price,
          spaces: entry.spaces
        };
      });

      const orderPayload = {
        name: this.checkoutForm.name.trim(),
        phone: this.checkoutForm.phone.trim(),
        lessonIDs,
        spaces: this.cartTotalSpaces,
        items,
        totalPrice: this.cartTotalPrice
      };

      let savedOrderResponse = null;

      fetch(`${this.apiBaseUrl}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      })
        .then((res) =>
          res.json().then((body) => {
            if (!res.ok) {
              throw new Error(body.error || 'Failed to submit order.');
            }
            return body;
          })
        )
        .then((orderData) => {
          savedOrderResponse = orderData;

          const putRequests = cartSnapshot.map((entry) =>
            fetch(`${this.apiBaseUrl}/lessons/${encodeURIComponent(entry.lesson._id)}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ spaces: entry.lesson.spaces })
            }).then((putRes) => {
              if (!putRes.ok) {
                throw new Error(`Failed to update spaces for ${entry.lesson.subject}`);
              }
              return putRes.json();
            })
          );

          return Promise.all(putRequests);
        })
        .then(() => {
          cartSnapshot.forEach((entry) => {
            this.fetchLessonEnrolment(entry.lesson._id);
          });

          this.orderConfirmation = savedOrderResponse;
          this.cart = [];
          this.checkoutForm = { name: '', phone: '' };
          this.checkoutTouched = { name: false, phone: false };
          this.showCart = false;
        })
        .catch((err) => {
          console.error('Checkout submission error:', err);
          this.checkoutError = err.message || 'Unable to submit order. Please try again.';
        })
        .finally(() => {
          this.submittingOrder = false;
        });
    },
    getImageUrl(filename) {
      return `${this.apiBaseUrl}/images/${filename}`;
    },
    handleImageError(event) {
      event.target.src =
        "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22800%22%20height%3D%22600%22%20viewBox%3D%220%200%20800%20600%22%3E%3Crect%20fill%3D%22%23EAE5DC%22%20width%3D%22800%22%20height%3D%22600%22%2F%3E%3Ctext%20fill%3D%22%235C5852%22%20font-family%3D%22Georgia,serif%22%20font-size%3D%2224%22%20x%3D%2250%25%22%20y%3D%2250%25%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%3ECoursepay%20London%20Cohort%3C%2Ftext%3E%3C%2Fsvg%3E";
    }
  },
  mounted() {
    const params = new URLSearchParams(window.location.search);
    const customApi = params.get('api');
    if (customApi) {
      this.apiBaseUrl = customApi.replace(/\/$/, '');
    }
    this.fetchLessons();
    this.fetchTeachers();
    window.addEventListener('keydown', this.handleKeydown);
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.handleKeydown);
  }
}).mount('#app');

// English dictionary — the source of truth for the `Dictionary` type.
// Every other locale (ru, he) must match this shape exactly.
// Placeholders use {name} syntax and are filled with fmt() from ../config.

const en = {
  common: {
    appName: "GetPro",
    back: "Back",
    dash: "—",
    notSpecified: "Not specified",
    save: "Save",
    saving: "Saving…",
    noReviews: "no reviews",
  },

  language: {
    label: "Language",
    en: "English",
    ru: "Русский",
    he: "עברית",
  },
  country: {
    label: "Country",
    US: "United States",
    IL: "Israel",
  },

  nav: {
    dashboard: "Overview",
    myRequests: "My requests",
    feed: "Requests feed",
    offers: "My offers",
    orders: "Orders",
    specialists: "Specialists",
  },

  header: {
    login: "Log in",
    register: "Sign up",
    logout: "Log out",
    themeToggle: "Toggle theme",
  },

  footer: {
    specialists: "Specialists",
    becomeSpecialist: "Become a specialist",
  },

  home: {
    badge: "Specialists compete for your task",
    heroTitlePre: "Find a specialist for",
    heroTitleHighlight: "any job",
    lead: "Describe your task — a plumber, electrician, handyman and other professionals will send offers with prices and timing. Pick the best by rating and reviews.",
    ctaRequest: "Post a request",
    ctaSpecialist: "Become a specialist",
    howItWorks: "How it works",
    step1Title: "1. Post a request",
    step1Text: "Describe the job and a convenient time. It's free and takes a minute.",
    step2Title: "2. Get offers",
    step2Text: "Specialists send their price and how long the offer is valid. Everything is visible right away.",
    step3Title: "3. Pick the best",
    step3Text: "Compare prices, ratings and reviews — and place your order in one click.",
    popularCategories: "Popular categories",
    allSpecialists: "All specialists",
    readyTitle: "Ready to start?",
    readyLead: "Post a request for free and get your first offers today.",
  },

  auth: {
    loginTitle: "Log in to GetPro",
    registerTitle: "Sign up for GetPro",
    email: "Email",
    password: "Password",
    name: "What's your name",
    minPassword: "At least 6 characters",
    loggingIn: "Logging in…",
    login: "Log in",
    creatingAccount: "Creating account…",
    register: "Sign up",
    noAccount: "No account?",
    haveAccount: "Already have an account?",
    goRegister: "Sign up",
    goLogin: "Log in",
    invalidCredentials: "Invalid email or password",
  },

  roles: {
    client: "Client",
    specialist: "Specialist",
    both: "Client and specialist",
  },
  roleOptions: {
    title: "Your role",
    clientTitle: "Client",
    clientDesc: "I want to find a specialist",
    specialistTitle: "Specialist",
    specialistDesc: "I want to take jobs",
    bothTitle: "Both",
    bothDesc: "Both roles at once",
  },

  dashboard: {
    greeting: "Hi, {name}!",
    newRequest: "New request",
    cardMyRequests: "My requests",
    cardOpenFeed: "Open requests",
    cardMyOffers: "My offers",
    cardOrders: "Orders",
    clientCardTitle: "Need a specialist?",
    clientCardText: "Describe your task — and get offers from specialists.",
    clientCardButton: "Create a request",
    specialistCardTitle: "Looking for jobs?",
    specialistCardText: "Browse open requests and send your offers.",
    specialistCardButton: "Open the feed",
  },

  feed: {
    title: "Requests feed",
    lead: "Open requests from clients. Send your offer — price and timing.",
    allCategories: "All categories",
    allCities: "All cities",
    found: "Found: {count}",
    emptyTitle: "No open requests",
    emptyDesc: "New requests will appear here automatically — no need to refresh.",
  },

  requests: {
    myTitle: "My requests",
    newRequest: "New request",
    createRequest: "Create a request",
    emptyTitle: "You don't have any requests yet",
    emptyDesc: "Create your first request — and specialists will send you offers.",
    newTitle: "New request",
    newLead: "Describe your task — specialists will send offers.",
    detailsTitle: "Job details",
    publishedAgo: "Posted {ago}",
    goToOrder: "Go to order",
    budgetEstimate: "Estimate: {price}",
    yourOffer: "Your offer",
    validUntil: "Valid until {date}",
    notAcceptingOffers: "This request is no longer accepting offers.",
    offersTitle: "Specialists' offers",
    offersCount: "{count} offers",
    budgetUpTo: "up to {price}",
  },

  requestForm: {
    titleLabel: "What needs to be done",
    titlePlaceholder: "e.g. replace the kitchen faucet",
    category: "Category",
    selectCategory: "Select a category",
    city: "City",
    cityNone: "Not specified",
    description: "Job description",
    descriptionPlaceholder: "Describe the task in detail: what, where, materials, specifics…",
    addressHint: "Address / area (optional)",
    addressHintPlaceholder: "Share the exact address with the chosen specialist",
    timeFrom: "Preferred time, from",
    timeTo: "Preferred time, to",
    budgetHint: "Budget estimate, {currency} (optional)",
    budgetPlaceholder: "e.g. 3000",
    publishing: "Publishing…",
    publish: "Publish request",
  },

  offerForm: {
    success: "Your offer has been sent! The client will see it immediately.",
    price: "Your price, {currency}",
    validUntil: "Offer valid until",
    message: "Comment (optional)",
    messagePlaceholder: "When you can start, what's included in the price…",
    sending: "Sending…",
    submit: "Send offer",
  },

  offers: {
    myTitle: "My offers",
    emptyTitle: "You haven't sent any offers yet",
    emptyDesc: "Check the requests feed and offer your price.",
    emptyAction: "Open the requests feed",
    requestDeleted: "Request deleted",
    validUntilShort: "until {date}",
  },

  offersList: {
    emptyTitle: "No offers yet",
    emptyDesc: "As soon as a specialist responds, their offer will appear here automatically.",
    validUntil: "valid until {date}",
    accept: "Choose this offer",
    chosen: "You chose this specialist",
  },

  orders: {
    title: "Orders",
    created: "Order created! The specialist will be notified.",
    emptyTitle: "No orders yet",
    emptyDesc: "When you accept an offer (or your offer is accepted), the order will appear here.",
    orderFallback: "Order",
    createdAt: "Created {date}",
    markCompleted: "Work completed",
    rateSpecialist: "Rate the specialist's work",
    counterpartySpecialist: "Specialist",
    counterpartyClient: "Client",
  },

  reviewForm: {
    thanks: "Thanks for your review!",
    yourRating: "Your rating",
    ratingAria: "{i} out of 5",
    comment: "Comment",
    commentPlaceholder: "How did the work go?",
    sending: "Sending…",
    submit: "Leave a review",
  },

  profile: {
    editTitle: "Edit profile",
    saved: "Profile saved",
    name: "Name",
    city: "City",
    cityNone: "Not specified",
    phone: "Phone",
    phonePlaceholder: "+1 555 123-4567",
    bio: "About you (for specialists)",
    bioPlaceholder: "Experience, specialization, what you do…",
    professions: "Professions",
    save: "Save",
  },

  onboarding: {
    title: "Tell us about yourself",
    lead: "A couple of steps to start using GetPro.",
    cardTitle: "Profile",
    submit: "Continue",
  },

  specialists: {
    title: "Specialists",
    lead: "Verified professionals with ratings and reviews.",
    emptyTitle: "No specialists yet",
    emptyDesc: "Be the first — sign up as a specialist.",
    backAll: "All specialists",
    reviewsTitle: "Reviews",
    reviewsEmptyTitle: "No reviews yet",
    reviewsEmptyDesc: "Reviews will appear after completed orders.",
    reviewAuthorFallback: "Client",
  },

  statuses: {
    request: {
      open: "Open",
      assigned: "In progress",
      completed: "Completed",
      cancelled: "Cancelled",
    },
    offer: {
      active: "Active",
      accepted: "Accepted",
      declined: "Declined",
      expired: "Expired",
    },
    order: {
      in_progress: "In progress",
      completed: "Completed",
      cancelled: "Cancelled",
    },
  },

  categories: {
    plumber: "Plumber",
    electrician: "Electrician",
    handyman: "Handyman",
    carpenter: "Carpenter",
    painter: "Painter",
    tiler: "Tiler",
    furniture_assembly: "Furniture assembly",
    cleaning: "Cleaning",
    hvac: "Air conditioning",
    mover: "Mover",
    appliance_repair: "Appliance repair",
    other: "Other",
  },

  cities: {
    // United States
    new_york: "New York",
    los_angeles: "Los Angeles",
    chicago: "Chicago",
    houston: "Houston",
    phoenix: "Phoenix",
    san_diego: "San Diego",
    miami: "Miami",
    seattle: "Seattle",
    // Israel
    tel_aviv: "Tel Aviv",
    jerusalem: "Jerusalem",
    haifa: "Haifa",
    rishon_lezion: "Rishon LeZion",
    petah_tikva: "Petah Tikva",
    ashdod: "Ashdod",
    beer_sheva: "Beer Sheva",
    netanya: "Netanya",
    // Shared
    other: "Other city",
  },

  dates: {
    anyTime: "Any time",
    from: "from {date}",
    to: "until {date}",
    window: "{from} — {to}",
  },

  errors: {
    genericTitle: "Something went wrong",
    genericMessage: "An unexpected error occurred.",
    retry: "Try again",
    notFoundTitle: "Page not found",
    notFoundMessage: "The link may be outdated or the page was removed.",
    goHome: "Go home",
  },

  validation: {
    checkData: "Please check the data",
    invalidEmail: "Enter a valid email",
    minPassword: "At least 6 characters",
    enterName: "Enter your name",
    titleMin: "Describe the task briefly (min. 4 characters)",
    descriptionMin: "Describe the task in more detail (min. 10 characters)",
    priceNegative: "Price cannot be negative",
    validUntilRequired: "Specify how long the offer is valid",
    offerDuplicate: "You have already sent an offer for this request",
    reviewDuplicate: "You have already left a review for this order",
  },
};

export type Dictionary = typeof en;
export default en;

(function initBionodoRuntimeConfig() {
  window.BIONODO_RUNTIME = window.BIONODO_RUNTIME || {
    frontBaseUrl: "https://bionodo-front.onrender.com/",
    services: {
      users: "https://bionodo-users-api.onrender.com",
      catalogo: "https://bionodo-catalogo-api.onrender.com",
      progress: "https://bionodo-progress-api.onrender.com",
      unlock: "https://bionodo-progress-api.onrender.com"
    }
  };
})();

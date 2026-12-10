(function () {
  function statusOf(el) {
    return el.closest(".column").dataset.status;
  }

  document.querySelectorAll(".cards").forEach(function (list) {
    new Sortable(list, {
      group: "jobs",
      draggable: ".card",
      animation: 150,
      delay: 150,
      delayOnTouchOnly: true,
      filter: "button, a, input, textarea, label",
      preventOnFilter: false,
      ghostClass: "drag-ghost",
      onEnd: async function (evt) {
        if (evt.from === evt.to) {
          loadJobs();
          return;
        }
        try {
          await authFetch(API + "/" + evt.item.dataset.id, {
            method: "PUT",
            body: JSON.stringify({ status: statusOf(evt.to) }),
          });
        } catch (e) {}
        loadJobs();
      },
    });
  });
})();

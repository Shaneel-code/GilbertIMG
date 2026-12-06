(() => {
  "use strict";

  try {
    const saved = localStorage.getItem("gilbert-theme");
    if (saved === "light" || saved === "dark") {
      const root = document.documentElement;
      root.classList.remove("mdui-theme-auto");
      root.classList.add("mdui-theme-" + saved);
      root.dataset.theme = saved;
    }
  } catch (error) {}

  document.addEventListener("gesturestart", (event) => event.preventDefault(), { passive: false });
})();

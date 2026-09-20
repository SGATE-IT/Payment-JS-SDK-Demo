(function (window, document) {
  "use strict";

  const tabs = [...document.querySelectorAll(".code-tab")];
  const copyButton = document.querySelector("[data-copy-code]");
  const orderId = new URLSearchParams(window.location.search).get("orderId") || "未提供";

  document.querySelectorAll("[data-order-id]").forEach((element) => {
    element.textContent = orderId;
    element.title = orderId;
  });

  const activateTab = (activeTab) => {
    tabs.forEach((tab) => {
      const isActive = tab === activeTab;
      const pane = document.getElementById(`pane-${tab.dataset.tab}`);
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
      pane.hidden = !isActive;
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => activateTab(tab));
  });

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  };

  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      const activeTab = document.querySelector(".code-tab.active") || tabs[0];
      const code = document.querySelector(`#pane-${activeTab.dataset.tab} code`);
      const originalLabel = copyButton.querySelector("span").textContent;

      try {
        await copyText(code.textContent);
        copyButton.dataset.copied = "true";
        copyButton.querySelector("span").textContent = "已复制";
        window.setTimeout(() => {
          delete copyButton.dataset.copied;
          copyButton.querySelector("span").textContent = originalLabel;
        }, 1600);
      } catch (error) {
        console.error("复制代码失败", error);
      }
    });
  }
})(window, document);

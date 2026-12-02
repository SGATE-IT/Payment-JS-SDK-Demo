import { getPaymentEnvironment } from "./environment.js";
import { createPaymentSnippets, initializePayment } from "./payment-example.js";

(function (window, document) {
  "use strict";

  const tabs = [...document.querySelectorAll(".code-tab")];
  const copyButton = document.querySelector("[data-copy-code]");
  const orderId = new URLSearchParams(window.location.search).get("orderId")?.trim();
  const paymentType = document.body.dataset.paymentType;
  const { label, sdkUrl, override } = getPaymentEnvironment(window.location.search);
  document.getElementById("environmentLabel").textContent = label;
  if (override) {
    document.querySelector(".back-link").href = `index.html?_env=${encodeURIComponent(override)}`;
  }

  document.querySelectorAll("[data-order-id]").forEach((element) => {
    element.textContent = orderId || "未提供";
    element.title = orderId || "未提供";
  });

  const fields = document.querySelectorAll("#container [data-sdk-field]");
  const { html, javascript } = createPaymentSnippets(paymentType, fields);
  document.getElementById("code-html").textContent = html;
  document.getElementById("code-js").textContent = javascript;
  document.querySelector("[data-sdk-script]").textContent = `<script src=${JSON.stringify(sdkUrl)}></script>`;
  const highlight = () => window.hljs?.highlightAll();
  if (window.hljs) highlight();
  else document.querySelector("[data-code-highlight]")?.addEventListener("load", highlight, { once: true });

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
    try {
      if (!document.execCommand("copy")) throw new Error("浏览器未允许复制");
    } finally {
      textarea.remove();
    }
  };

  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      const activeTab = document.querySelector(".code-tab.active") || tabs[0];
      const code = document.querySelector(`#pane-${activeTab.dataset.tab} code`);
      const label = copyButton.querySelector("span");

      try {
        await copyText(code.textContent);
        copyButton.dataset.copied = "true";
        label.textContent = "已复制";
      } catch (error) {
        console.error("复制代码失败", error);
        label.textContent = "复制失败";
      }
      window.setTimeout(() => {
        delete copyButton.dataset.copied;
        label.textContent = "复制代码";
      }, 1600);
    });
  }

  void initializePayment(orderId, paymentType, sdkUrl).then((result) => {
    if (!result) return;
    const { tgtCurrency, tgtTradeAmt } = result;
    document.querySelector("[data-order-currency]").textContent = tgtCurrency || "—";
    document.querySelector("[data-order-amount]").textContent = tgtTradeAmt == null || tgtTradeAmt === "" ? "—" : tgtTradeAmt;
  });
})(window, document);

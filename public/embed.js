(function () {
  "use strict";

  var SYMBOLS = { NGN: "₦", USD: "$", GBP: "£", EUR: "€", PHP: "₱" };

  function getAppUrl(el) {
    var explicit = el.getAttribute("data-app-url");
    if (explicit) return explicit.replace(/\/+$/, "");
    var scripts = document.querySelectorAll('script[src*="embed.js"]');
    for (var i = 0; i < scripts.length; i++) {
      try {
        var u = new URL(scripts[i].src);
        return u.origin;
      } catch (_) {}
    }
    return "https://anypay.app";
  }

  function formatAmount(n) {
    return Number(n).toLocaleString();
  }

  function createButton(container) {
    var merchant = container.getAttribute("data-merchant") || "";
    var amount = container.getAttribute("data-amount") || "0";
    var currency = (container.getAttribute("data-currency") || "USD").toUpperCase();
    var name = container.getAttribute("data-name") || "Merchant";
    var theme = container.getAttribute("data-theme") || "light";
    var appUrl = getAppUrl(container);
    var symbol = SYMBOLS[currency] || "$";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "◎ Pay " + symbol + formatAmount(amount) + " with AnyPay";

    var isDark = theme === "dark";
    btn.style.cssText = [
      "background:" + (isDark ? "#16a34a" : "#22c55e"),
      "color:#fff",
      "border:none",
      "border-radius:12px",
      "padding:14px 28px",
      "font-size:16px",
      "font-weight:600",
      "cursor:pointer",
      "font-family:system-ui,-apple-system,sans-serif",
      "transition:opacity .15s",
    ].join(";");

    btn.onmouseenter = function () { btn.style.opacity = "0.9"; };
    btn.onmouseleave = function () { btn.style.opacity = "1"; };

    btn.onclick = function () {
      btn.disabled = true;
      btn.textContent = "Creating payment…";

      fetch(appUrl + "/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantAddress: merchant,
          merchantName: name,
          amount: parseFloat(amount),
          currency: currency,
        }),
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.error) throw new Error(data.error);
          var payUrl = data.payUrl;
          var w = 440, h = 700;
          var left = (screen.width - w) / 2;
          var top = (screen.height - h) / 2;
          var popup = window.open(
            payUrl,
            "anypay",
            "width=" + w + ",height=" + h + ",left=" + left + ",top=" + top
          );
          if (!popup) window.location.href = payUrl;
        })
        .catch(function (err) {
          alert("AnyPay error: " + err.message);
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = "◎ Pay " + symbol + formatAmount(amount) + " with AnyPay";
        });
    };

    container.appendChild(btn);
  }

  function init() {
    var els = document.querySelectorAll("[data-anypay]");
    for (var i = 0; i < els.length; i++) createButton(els[i]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

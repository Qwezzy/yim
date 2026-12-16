(function () {
  const cfg = (typeof window !== "undefined" && window.YIM) || {};
  const pf = cfg.payfast || {};
  const amounts = [150, 350, 750, 1500];
  let selected = 350;

  function formatDateYMD(date) {
    const d = date instanceof Date ? date : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function buildPayFastFields({ pfConfig, name, email, freq, cause, amount, origin, now }) {
    const parts = String(name || "").trim().split(/\s+/);
    const first = parts[0] || "Supporter";
    const last = parts.slice(1).join(" ") || "Donor";
    const amtStr = Number(amount).toFixed(2);
    const base = String(origin || "").replace(/\/?$/, "/");

    const fields = {
      merchant_id: pfConfig.merchantId || "",
      merchant_key: pfConfig.merchantKey || "",
      return_url: pfConfig.returnUrl || `${base}donate.html?status=thanks`,
      cancel_url: pfConfig.cancelUrl || `${base}donate.html?status=cancel`,
      name_first: first,
      name_last: last,
      email_address: String(email || "").trim(),
      amount: amtStr,
      item_name: `YIM donation — ${cause}`,
      item_description: `${freq === "monthly" ? "Monthly" : "Once-off"} donation to Yakha Ikusasa Manje`,
      custom_str1: cause,
      custom_str2: freq
    };

    if (pfConfig.notifyUrl) {
      fields.notify_url = pfConfig.notifyUrl;
    }

    if (freq === "monthly") {
      fields.subscription_type = "1";
      fields.billing_date = formatDateYMD(now);
      fields.recurring_amount = amtStr;
      fields.frequency = "3";
      fields.cycles = "0";
    }

    return fields;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { buildPayFastFields, formatDateYMD };
  }

  if (typeof document === "undefined") return;

  const grid = document.getElementById("amounts");
  const customInput = document.getElementById("customAmount");
  const freqSelect = document.getElementById("freq");
  const causeSelect = document.getElementById("cause");
  const totalEl = document.getElementById("totalLabel");
  const scheduleEl = document.getElementById("scheduleLabel");
  const form = document.getElementById("donateForm");
  const formError = document.getElementById("formError");
  const modeNote = document.getElementById("modeNote");
  const bankBox = document.getElementById("bankBox");

  function showError(msg) {
    if (!formError) return;
    formError.textContent = msg;
    formError.hidden = !msg;
  }

  function updateSummary() {
    const validAmt = Number.isFinite(selected) && selected > 0 ? selected : 0;
    const isMonthly = freqSelect?.value === "monthly";
    if (totalEl) totalEl.textContent = `R${validAmt.toFixed(2)}`;
    if (scheduleEl) {
      scheduleEl.textContent = isMonthly
        ? "Monthly recurring via PayFast (cancel anytime)"
        : "Once-off payment via PayFast";
    }
  }

  if (grid) {
    grid.innerHTML = amounts
      .map((n) => `<button type="button" class="amt${n === selected ? " active" : ""}" data-amt="${n}" aria-pressed="${n === selected}">R${n}</button>`)
      .join("");
    grid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-amt]");
      if (!btn) return;
      selected = Number(btn.dataset.amt);
      if (customInput) customInput.value = "";
      grid.querySelectorAll(".amt").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      showError("");
      updateSummary();
    });
  }

  customInput?.addEventListener("input", () => {
    const v = Number(customInput.value);
    if (v > 0) {
      selected = v;
      grid?.querySelectorAll(".amt").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
    } else if (!customInput.value) {
      selected = 350;
      const defaultBtn = grid?.querySelector('[data-amt="350"]');
      defaultBtn?.classList.add("active");
      defaultBtn?.setAttribute("aria-pressed", "true");
    }
    showError("");
    updateSummary();
  });

  freqSelect?.addEventListener("change", updateSummary);
  updateSummary();

  if (modeNote) {
    modeNote.textContent = pf.sandbox
      ? "PayFast sandbox is active. No live money is taken until js/config.js is switched to live merchant details."
      : "Live PayFast payments are enabled. You will be redirected to PayFast’s secure checkout.";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  if (bankBox && cfg.bank) {
    const b = cfg.bank;
    const rows = [
      { label: "Account holder", value: b.name, copy: b.name },
      { label: "Bank", value: b.bank, copy: "" },
      ...(b.branchName ? [{ label: "Branch", value: b.branchName, copy: "" }] : []),
      { label: "Branch code", value: b.branch, copy: b.branch },
      { label: "Account number", value: b.type ? `${b.account} (${b.type})` : b.account, copy: b.account },
      { label: "Reference", value: b.referenceHint, copy: b.referenceHint }
    ];
    bankBox.innerHTML = rows
      .map(
        (r) => `
        <div class="bank-row">
          <div><b>${escapeHtml(r.label)}</b><br><span>${escapeHtml(r.value)}</span></div>
          ${r.copy ? `<button type="button" class="copy" data-copy="${escapeHtml(r.copy)}">Copy</button>` : ""}
        </div>`
      )
      .join("");

    bankBox.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-copy]");
      if (!btn) return;
      const value = btn.dataset.copy || "";
      try {
        await navigator.clipboard.writeText(value);
        const orig = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => { btn.textContent = orig; }, 1600);
      } catch {
        btn.textContent = "Select & copy";
      }
    });
  }

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    showError("");

    const name = document.getElementById("donorName")?.value.trim() || "";
    const email = document.getElementById("donorEmail")?.value.trim() || "";
    const freq = freqSelect?.value || "once";
    const cause = causeSelect?.value || "Where most needed";
    const amount = Number(selected);

    if (!name) {
      showError("Please enter your full name.");
      document.getElementById("donorName")?.focus();
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError("Please enter a valid email address for your donation receipt.");
      document.getElementById("donorEmail")?.focus();
      return;
    }
    if (!Number.isFinite(amount) || amount < 10) {
      showError("Please select or enter an amount of at least R10.");
      customInput?.focus();
      return;
    }

    const action = pf.sandbox
      ? "https://sandbox.payfast.co.za/eng/process"
      : "https://www.payfast.co.za/eng/process";
    const origin = location.origin + location.pathname.replace(/[^/]+$/, "");
    const fields = buildPayFastFields({
      pfConfig: pf,
      name,
      email,
      freq,
      cause,
      amount,
      origin,
      now: new Date()
    });

    const pfForm = document.createElement("form");
    pfForm.method = "POST";
    pfForm.action = action;
    Object.entries(fields).forEach(([k, v]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = k;
      input.value = v;
      pfForm.appendChild(input);
    });
    document.body.appendChild(pfForm);
    pfForm.submit();
  });

  const status = new URLSearchParams(location.search).get("status");
  const banner = document.getElementById("statusBanner");
  if (banner && status === "thanks") {
    banner.hidden = false;
    banner.className = "notice notice-success";
    banner.textContent = "Thank you. If your PayFast payment completed, YIM has received your gift.";
  }
  if (banner && status === "cancel") {
    banner.hidden = false;
    banner.className = "notice notice-warn";
    banner.textContent = "Payment was cancelled. You can adjust your amount below or donate via EFT.";
  }
})();

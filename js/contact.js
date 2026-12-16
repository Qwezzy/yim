(function () {
  const cfg = window.YIM || {};
  const targetEmail = cfg.email || "info@yim.org.za";
  const form = document.getElementById("contactForm");
  if (!form) return;

  const nameEl = document.getElementById("contactName");
  const emailEl = document.getElementById("contactEmail");
  const phoneEl = document.getElementById("contactPhone");
  const topicEl = document.getElementById("contactTopic");
  const msgEl = document.getElementById("contactMessage");
  const hpEl = document.getElementById("contactWebsite");
  const submitBtn = document.getElementById("contactSubmit");
  const statusEl = document.getElementById("contactStatus");
  const fallbackBox = document.getElementById("contactFallback");
  const mailtoBtn = document.getElementById("mailtoFallback");
  const copyEmailBtn = document.getElementById("copyEmailBtn");

  const topicParam = new URLSearchParams(location.search).get("topic");
  if (topicParam && topicEl) {
    const match = Array.from(topicEl.options).find(
      (opt) => opt.value.toLowerCase() === topicParam.toLowerCase() || opt.textContent.toLowerCase().includes(topicParam.toLowerCase())
    );
    if (match) topicEl.value = match.value;
  }

  function setStatus(kind, message) {
    if (!statusEl) return;
    if (!message) {
      statusEl.hidden = true;
      statusEl.textContent = "";
      statusEl.className = "notice";
      return;
    }
    statusEl.hidden = false;
    statusEl.className = `notice ${kind ? `notice-${kind}` : ""}`.trim();
    statusEl.textContent = message;
  }

  function buildMailtoUrl({ name, email, phone, topic, message }) {
    const subject = `YIM website enquiry — ${topic}`;
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : "",
      `Topic: ${topic}`,
      "",
      message
    ]
      .filter(Boolean)
      .join("\n");
    return `mailto:${encodeURIComponent(targetEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  copyEmailBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(targetEmail);
      const prev = copyEmailBtn.textContent;
      copyEmailBtn.textContent = "Email copied";
      setTimeout(() => { copyEmailBtn.textContent = prev; }, 1600);
    } catch {
      copyEmailBtn.textContent = targetEmail;
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setStatus("", "");
    if (fallbackBox) fallbackBox.hidden = true;

    const payload = {
      name: nameEl?.value.trim() || "",
      email: emailEl?.value.trim() || "",
      phone: phoneEl?.value.trim() || "",
      topic: topicEl?.value || "General enquiry",
      message: msgEl?.value.trim() || "",
      website: hpEl?.value || ""
    };

    if (!payload.name) {
      setStatus("error", "Please enter your name.");
      nameEl?.focus();
      return;
    }
    if (!payload.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setStatus("error", "Please enter a valid email address.");
      emailEl?.focus();
      return;
    }
    if (payload.message.length < 10) {
      setStatus("error", "Please enter a brief message (at least 10 characters).");
      msgEl?.focus();
      return;
    }

    if (mailtoBtn) {
      mailtoBtn.href = buildMailtoUrl(payload);
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";
    }

    try {
      const res = await fetch("php/form-process.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Non-PHP host");
      }

      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (res.status >= 500) {
          setStatus("warn", data.message || "Email delivery is not configured on this server yet.");
          if (fallbackBox) fallbackBox.hidden = false;
        } else {
          setStatus("error", data.message || "Please check your details and try again.");
        }
        return;
      }

      setStatus("success", data.message || "Thank you. Your message has been sent to YIM.");
      form.reset();
    } catch {
      setStatus("warn", "Direct web submission is unavailable on this static host. Use your email app below — your message is pre-filled.");
      if (fallbackBox) fallbackBox.hidden = false;
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Send message";
      }
    }
  });
})();

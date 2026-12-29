/* ==========================================================================
   PREVIEW ACCESS GATE — Client-Side Web Crypto Decryptor (v20)
   PBKDF2-SHA256 (250,000 iterations) + AES-256-GCM
   ========================================================================== */

(function initPreviewLock() {
  if (typeof window === "undefined") return;

  const STORAGE_KEY = "mh_preview_pass";
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const b64ToBytes = (b64) => {
    const bin = window.atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  };

  const decryptPayload = async (password) => {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Encrypted preview requires HTTPS or localhost.");
    }
    const payload = window.__PREVIEW_PAYLOAD__;
    if (!payload || !payload.salt || !payload.iv || !payload.ct) {
      throw new Error("Preview payload is unavailable.");
    }

    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    const aesKey = await window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: b64ToBytes(payload.salt),
        iterations: payload.iter || 250000,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    const plaintextBuf = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: b64ToBytes(payload.iv) },
      aesKey,
      b64ToBytes(payload.ct)
    );

    return new TextDecoder().decode(plaintextBuf);
  };

  const bootPreview = (html, animateGate) => {
    const app = document.getElementById("preview-app");
    const gate = document.getElementById("preview-gate");
    if (!app) return;

    const finishMount = () => {
      app.innerHTML = html;
      app.hidden = false;

      const lockBtn = document.getElementById("preview-lock-btn");
      if (lockBtn) {
        lockBtn.addEventListener("click", () => {
          try {
            window.sessionStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore storage errors
          }
          window.location.reload();
        });
      }

      if (gate) gate.remove();
      window.scrollTo(0, 0);

      if (typeof window.__INIT_OBSIDIAN_ARCHIVE__ === "function") {
        window.__INIT_OBSIDIAN_ARCHIVE__();
      }
      if (typeof window.__INIT_OBSIDIAN_MOTION__ === "function") {
        window.__INIT_OBSIDIAN_MOTION__();
      }
    };

    if (animateGate && gate && window.gsap && !prefersReducedMotion) {
      window.gsap.to(gate, {
        opacity: 0,
        y: -12,
        duration: 0.28,
        ease: "power2.in",
        onComplete: finishMount
      });
    } else {
      finishMount();
    }
  };

  const onReady = () => {
    const gate = document.getElementById("preview-gate");
    const card = gate?.querySelector(".preview-gate-card");
    const form = document.getElementById("preview-gate-form");
    const input = document.getElementById("preview-password");
    const toggleBtn = document.getElementById("preview-gate-toggle");
    const errorEl = document.getElementById("preview-gate-error");
    const submitBtn = document.getElementById("preview-gate-submit");

    if (!gate || !form || !input) return;

    const setError = (msg) => {
      if (errorEl) errorEl.textContent = msg || "";
    };

    const shakeCard = () => {
      if (!card || !window.gsap || prefersReducedMotion) return;
      window.gsap.fromTo(
        card,
        { x: -8 },
        {
          x: 0,
          duration: 0.42,
          ease: "elastic.out(1, 0.35)",
          clearProps: "transform"
        }
      );
    };

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        toggleBtn.textContent = isHidden ? "Hide" : "Show";
        toggleBtn.setAttribute("aria-pressed", String(isHidden));
        input.focus();
      });
    }

    // Attempt silent sessionStorage unlock on reload
    let saved = null;
    try {
      saved = window.sessionStorage.getItem(STORAGE_KEY);
    } catch {
      saved = null;
    }

    if (saved) {
      decryptPayload(saved)
        .then((html) => bootPreview(html, false))
        .catch(() => {
          try {
            window.sessionStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore
          }
          input.focus();
        });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const candidate = input.value;
      if (!candidate) {
        setError("Enter the preview password.");
        shakeCard();
        input.focus();
        return;
      }

      setError("");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Verifying…";
      }

      try {
        const html = await decryptPayload(candidate);
        try {
          window.sessionStorage.setItem(STORAGE_KEY, candidate);
        } catch {
          // ignore storage quota/privacy mode errors
        }
        bootPreview(html, true);
      } catch (err) {
        const msg =
          err && typeof err.message === "string" && err.message.includes("HTTPS")
            ? err.message
            : "Incorrect password. Try again.";
        setError(msg);
        shakeCard();
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Unlock Preview <span class="arrow-shift" aria-hidden="true">→</span>';
        }
        input.select();
        input.focus();
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
})();

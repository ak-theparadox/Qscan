document.addEventListener("DOMContentLoaded", () => {
  const isScannerPage = document.getElementById("preview") !== null;
  const isGeneratorPage = document.getElementById("qr-text") !== null;
  const isWhatsappPage = document.getElementById("phone") !== null;
  const isUpiPage = document.getElementById("upi") !== null;
  const isWifiPage = document.getElementById("ssid") !== null;

  /* ==================================================
     STUDIO LAYOUT ENHANCER (GENERATOR PAGES)
  ================================================== */
  let fgInput = null;
  let bgInput = null;
  let shareBtn = null;
  let standeeBtn = null;

  const generatorCard = document.querySelector(".generator-card");
  const downloadBtn = document.getElementById("download-btn");
  const outputBox = document.getElementById("qr-output");

  if (generatorCard && downloadBtn && outputBox) {
    const controlsDiv = document.querySelector(".generator-controls");
    const inputsCol = document.createElement("div");
    inputsCol.className = "studio-inputs";

    const previewCol = document.createElement("div");
    previewCol.className = "studio-preview-col";

    Array.from(generatorCard.children).forEach((child) => {
      if (child !== controlsDiv && child !== outputBox) {
        inputsCol.appendChild(child);
      }
    });

    const colorRow = document.createElement("div");
    colorRow.className = "custom-row";
    colorRow.innerHTML = `
      <label class="color-box">
        <span>QR Color</span>
        <input type="color" id="qr-fg" value="#000000" />
      </label>
      <label class="color-box">
        <span>Background</span>
        <input type="color" id="qr-bg" value="#ffffff" />
      </label>
    `;
    inputsCol.appendChild(colorRow);

    shareBtn = document.createElement("button");
    shareBtn.id = "share-btn";
    shareBtn.type = "button";
    shareBtn.textContent = "Share";
    shareBtn.disabled = true;
    controlsDiv.appendChild(shareBtn);

    if (isUpiPage) {
      standeeBtn = document.createElement("button");
      standeeBtn.id = "standee-btn";
      standeeBtn.type = "button";
      standeeBtn.textContent = "Print Card";
      standeeBtn.disabled = true;
      controlsDiv.appendChild(standeeBtn);
    }

    previewCol.appendChild(outputBox);
    previewCol.appendChild(controlsDiv);

    generatorCard.innerHTML = "";
    generatorCard.appendChild(inputsCol);
    generatorCard.appendChild(previewCol);

    fgInput = document.getElementById("qr-fg");
    bgInput = document.getElementById("qr-bg");
  }

  /* ==================================================
     COMMON HIGH-RES QR RENDERER
  ================================================== */
  function renderQR(text, setCanvas) {
    if (!text) {
      outputBox.innerHTML = `<p class="qr-placeholder">Enter details to generate QR</p>`;
      downloadBtn.disabled = true;
      if (shareBtn) shareBtn.disabled = true;
      if (standeeBtn) standeeBtn.disabled = true;
      return;
    }

    if (typeof QRCode === "undefined") {
      outputBox.innerHTML = `<p class="qr-placeholder">QR library failed to load. Check connection and refresh.</p>`;
      return;
    }

    const darkColor = fgInput ? fgInput.value : "#000000";
    const lightColor = bgInput ? bgInput.value : "#ffffff";

    QRCode.toCanvas(
      text,
      {
        width: 600,
        margin: 2,
        errorCorrectionLevel: "H",
        color: { dark: darkColor, light: lightColor }
      },
      (err, canvas) => {
        if (err) {
          outputBox.innerHTML = `<p class="qr-placeholder">Error generating QR</p>`;
          return;
        }
        outputBox.innerHTML = "";
        outputBox.style.background = lightColor;
        setCanvas(canvas);
        outputBox.appendChild(canvas);

        downloadBtn.disabled = false;
        if (shareBtn) shareBtn.disabled = false;
        if (standeeBtn) standeeBtn.disabled = false;
      }
    );
  }

  function attachExportHandlers(getCanvas, filenamePrefix, shareTitle) {
    downloadBtn.onclick = () => {
      const canvas = getCanvas();
      if (!canvas) return;
      const link = document.createElement("a");
      link.download = `${filenamePrefix}_qscan.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };

    if (shareBtn) {
      shareBtn.onclick = () => {
        const canvas = getCanvas();
        if (!canvas) return;
        canvas.toBlob(async (blob) => {
          const file = new File([blob], `${filenamePrefix}_qscan.png`, { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({ title: shareTitle, files: [file] });
            } catch (e) {}
          } else {
            downloadBtn.click();
          }
        }, "image/png");
      };
    }
  }

  /* ==================================================
     1. TEXT / URL GENERATOR
  ================================================== */
  if (isGeneratorPage) {
    const input = document.getElementById("qr-text");
    let qrCanvas = null;

    const update = () => {
      const text = input.value.trim();
      if (!text) qrCanvas = null;
      renderQR(text, (c) => (qrCanvas = c));
    };

    input.addEventListener("input", update);
    if (fgInput) fgInput.addEventListener("input", update);
    if (bgInput) bgInput.addEventListener("input", update);
    attachExportHandlers(() => qrCanvas, "qr_code", "QR Code");
  }

  /* ==================================================
     2. WHATSAPP GENERATOR (+91 AUTO-PREFIX)
  ================================================== */
  if (isWhatsappPage) {
    const phone = document.getElementById("phone");
    const message = document.getElementById("message");
    let qrCanvas = null;

    const update = () => {
      let digits = phone.value.replace(/\D/g, "");
      const msg = message.value.trim();

      if (!digits || digits.length < 10) {
        qrCanvas = null;
        outputBox.innerHTML = `<p class="qr-placeholder">Enter 10-digit mobile number</p>`;
        downloadBtn.disabled = true;
        if (shareBtn) shareBtn.disabled = true;
        return;
      }

      if (digits.length === 10) digits = `91${digits}`;
      let waUrl = `https://wa.me/${digits}`;
      if (msg) waUrl += `?text=${encodeURIComponent(msg)}`;

      renderQR(waUrl, (c) => (qrCanvas = c));
    };

    phone.addEventListener("input", update);
    message.addEventListener("input", update);
    if (fgInput) fgInput.addEventListener("input", update);
    if (bgInput) bgInput.addEventListener("input", update);
    attachExportHandlers(() => qrCanvas, "whatsapp_qr", "Chat on WhatsApp");
  }

  /* ==================================================
     3. NPCI MULTI-MODE UPI GENERATOR (LABNOL STYLE)
  ================================================== */
  if (isUpiPage) {
    const modeTabs = document.querySelectorAll(".upi-tab");
    const modePanels = {
      vpa: document.getElementById("mode-vpa"),
      bank: document.getElementById("mode-bank"),
      mobile: document.getElementById("mode-mobile"),
      aadhaar: document.getElementById("mode-aadhaar")
    };

    const upiInput = document.getElementById("upi");
    const bankAccInput = document.getElementById("bank-acc");
    const bankIfscInput = document.getElementById("bank-ifsc");
    const mobileInput = document.getElementById("upi-mobile");
    const aadhaarInput = document.getElementById("upi-aadhaar");

    const nameInput = document.getElementById("name");
    const amountInput = document.getElementById("amount");
    const noteInput = document.getElementById("note");

    const uriWrap = document.getElementById("upi-uri-wrap");
    const uriText = document.getElementById("upi-uri-text");
    const copyUriBtn = document.getElementById("upi-copy-btn");

    const previewCol = document.querySelector(".studio-preview-col");
    const appsNote = document.querySelector(".upi-apps-note");
    if (previewCol && uriWrap) previewCol.appendChild(uriWrap);
    if (previewCol && appsNote) previewCol.appendChild(appsNote);

    let activeMode = "vpa";
    let qrCanvas = null;
    let currentUpiUrl = "";
    let currentDisplayId = "";

    function resolvePayeeAddress() {
      if (activeMode === "vpa") {
        const vpa = (upiInput?.value || "").trim();
        if (!vpa || !vpa.includes("@")) {
          return { error: "Enter valid UPI ID (e.g. name@okicici)" };
        }
        return { pa: vpa, display: `UPI ID: ${vpa}` };
      }

      if (activeMode === "bank") {
        const acc = (bankAccInput?.value || "").replace(/\D/g, "");
        const ifsc = (bankIfscInput?.value || "").trim().toUpperCase();
        if (acc.length < 6 || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
          return { error: "Enter valid account number & 11-char IFSC" };
        }
        return {
          pa: `${acc}@${ifsc}.ifsc.npci`,
          display: `A/C: ${acc} • IFSC: ${ifsc}`
        };
      }

      if (activeMode === "mobile") {
        const mobile = (mobileInput?.value || "").replace(/\D/g, "");
        if (mobile.length !== 10) {
          return { error: "Enter 10-digit mobile number" };
        }
        return {
          pa: `${mobile}@upi`,
          display: `Mobile: +91 ${mobile}`
        };
      }

      if (activeMode === "aadhaar") {
        const aadhaar = (aadhaarInput?.value || "").replace(/\D/g, "");
        if (aadhaar.length !== 12) {
          return { error: "Enter 12-digit Aadhaar number" };
        }
        return {
          pa: `${aadhaar}@aadhaar.npci`,
          display: `Aadhaar: [Aadhaar Redacted]`
        };
      }

      return { error: "Enter payment details" };
    }

    function getContrastRatio(hex1, hex2) {
      const toLum = (hex) => {
        const clean = hex.replace("#", "");
        const r = parseInt(clean.substr(0, 2), 16) / 255;
        const g = parseInt(clean.substr(2, 2), 16) / 255;
        const b = parseInt(clean.substr(4, 2), 16) / 255;
        const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      };
      const l1 = toLum(hex1);
      const l2 = toLum(hex2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    function debounce(fn, delay = 180) {
      let timer;
      return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
      };
    }

    function update() {
      const resolved = resolvePayeeAddress();

      if (resolved.error) {
        qrCanvas = null;
        currentUpiUrl = "";
        currentDisplayId = "";
        outputBox.innerHTML = `<p class="qr-placeholder">${resolved.error}</p>`;
        downloadBtn.disabled = true;
        if (shareBtn) shareBtn.disabled = true;
        if (standeeBtn) standeeBtn.disabled = true;
        if (uriWrap) uriWrap.classList.add("hidden");
        return;
      }

      const pn = (nameInput?.value || "").trim();
      const am = (amountInput?.value || "").trim();
      const tn = (noteInput?.value || "").trim();

      const params = new URLSearchParams();
      params.set("pa", resolved.pa);
      params.set("pn", pn || "Merchant");
      params.set("cu", "INR");
      if (am && Number(am) > 0) params.set("am", Number(am).toFixed(2));
      if (tn) params.set("tn", tn);

      currentUpiUrl = `upi://pay?${params.toString()}`;
      currentDisplayId = resolved.display;

      if (uriWrap && uriText) {
        uriText.textContent = currentUpiUrl;
        uriWrap.classList.remove("hidden");
      }

      let hintText = `Live • ${resolved.display}`;
      hintText += am && Number(am) > 0 ? ` • Fixed ₹${Number(am).toFixed(2)}` : " • Open amount";

      const fg = fgInput?.value || "#000000";
      const bg = bgInput?.value || "#ffffff";
      const ratio = getContrastRatio(fg, bg);
      const lowContrast = ratio < 3.5;

      if (ratio < 1.2) {
        hintText += " • ⚠️ Colors match — won't scan!";
      } else if (lowContrast) {
        hintText += " • ⚠️ Low contrast — may fail on phones";
      }

      renderQR(currentUpiUrl, (c) => {
        qrCanvas = c;

        const existingHint = outputBox.querySelector(".qr-live-hint");
        if (existingHint) existingHint.remove();

        const hintEl = document.createElement("div");
        hintEl.className = "qr-live-hint";
        hintEl.textContent = hintText;
        hintEl.style.cssText =
          "margin-top:10px;font-size:0.76rem;font-weight:600;color:" +
          (lowContrast ? "#dc2626" : "#475569") +
          ";background:" +
          (lowContrast ? "#fef2f2" : "#f1f5f9") +
          ";border:1px solid " +
          (lowContrast ? "#fecaca" : "#e2e8f0") +
          ";padding:5px 10px;border-radius:999px;max-width:100%;word-break:break-word;";
        outputBox.appendChild(hintEl);
      });
    }

    const debouncedUpdate = debounce(update, 180);

    modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        activeMode = tab.dataset.mode;
        modeTabs.forEach((t) => t.classList.toggle("active", t === tab));
        Object.keys(modePanels).forEach((key) => {
          if (modePanels[key]) {
            modePanels[key].classList.toggle("hidden", key !== activeMode);
          }
        });
        update();
      });
    });

    if (copyUriBtn) {
      copyUriBtn.onclick = async () => {
        if (!currentUpiUrl) return;
        try {
          await navigator.clipboard.writeText(currentUpiUrl);
          copyUriBtn.textContent = "Copied!";
          setTimeout(() => (copyUriBtn.textContent = "Copy Link"), 1800);
        } catch (e) {}
      };
    }

    [upiInput, bankAccInput, bankIfscInput, mobileInput, aadhaarInput, nameInput, amountInput, noteInput]
      .filter(Boolean)
      .forEach((el) => el.addEventListener("input", debouncedUpdate));

    if (fgInput) fgInput.addEventListener("input", debouncedUpdate);
    if (bgInput) bgInput.addEventListener("input", debouncedUpdate);

    attachExportHandlers(() => qrCanvas, "upi_payment", "Pay via UPI");

    if (standeeBtn) {
      standeeBtn.onclick = () => {
        if (!qrCanvas) return;

        const card = document.createElement("canvas");
        card.width = 900;
        card.height = 1280;
        const ctx = card.getContext("2d");

        function roundRect(x, y, w, h, r) {
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.lineTo(x + w - r, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.lineTo(x + w, y + h - r);
          ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          ctx.lineTo(x + r, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - r);
          ctx.lineTo(x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();
        }

        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, card.width, card.height);

        ctx.fillStyle = "#ffffff";
        roundRect(40, 40, card.width - 80, card.height - 80, 36);
        ctx.fill();
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#2563eb";
        roundRect(40, 40, card.width - 80, 18, 9);
        ctx.fill();

        ctx.fillStyle = "#64748b";
        ctx.font = "600 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SCAN & PAY WITH ANY UPI APP", card.width / 2, 130);

        const merchant = (nameInput?.value || "").trim() || "Merchant Payment";
        ctx.fillStyle = "#0f172a";
        ctx.font = "700 48px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(merchant, card.width / 2, 205);

        const amountVal = amountInput?.value.trim();
        let qrTopY = 265;
        if (amountVal && Number(amountVal) > 0) {
          const amtText = `₹${Number(amountVal).toFixed(2)}`;
          ctx.font = "700 36px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          const pillW = Math.max(240, ctx.measureText(amtText).width + 72);
          const pillX = (card.width - pillW) / 2;

          ctx.fillStyle = "#ecfdf5";
          roundRect(pillX, 232, pillW, 64, 32);
          ctx.fill();
          ctx.strokeStyle = "#a7f3d0";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#047857";
          ctx.fillText(amtText, card.width / 2, 277);
          qrTopY = 330;
        }

        const qrBoxSize = 540;
        const qrBoxX = (card.width - qrBoxSize) / 2;
        ctx.fillStyle = "#ffffff";
        roundRect(qrBoxX, qrTopY, qrBoxSize, qrBoxSize, 28);
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const qrPadding = 32;
        ctx.drawImage(
          qrCanvas,
          qrBoxX + qrPadding,
          qrTopY + qrPadding,
          qrBoxSize - qrPadding * 2,
          qrBoxSize - qrPadding * 2
        );

        const idY = qrTopY + qrBoxSize + 68;
        ctx.fillStyle = "#1e293b";
        ctx.font = "600 28px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(currentDisplayId, card.width / 2, idY);

        const noteVal = (noteInput?.value || "").trim();
        if (noteVal) {
          ctx.fillStyle = "#64748b";
          ctx.font = "500 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          ctx.fillText(noteVal, card.width / 2, idY + 42);
        }

        const appsY = 1045;
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(140, appsY - 46);
        ctx.lineTo(card.width - 140, appsY - 46);
        ctx.stroke();

        const apps = ["GPay", "PhonePe", "Paytm", "BHIM", "Amazon Pay"];
        ctx.font = "600 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const gap = 14;
        const chipWidths = apps.map((a) => ctx.measureText(a).width + 32);
        const totalW = chipWidths.reduce((sum, w) => sum + w, 0) + gap * (apps.length - 1);
        let curX = (card.width - totalW) / 2;

        apps.forEach((app, i) => {
          const w = chipWidths[i];
          ctx.fillStyle = "#f1f5f9";
          roundRect(curX, appsY - 22, w, 46, 23);
          ctx.fill();
          ctx.fillStyle = "#334155";
          ctx.fillText(app, curX + w / 2, appsY + 8);
          curX += w + gap;
        });

        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText("Created with qscan.in", card.width / 2, 1175);

        const link = document.createElement("a");
        link.download = "upi_card_qscan.png";
        link.href = card.toDataURL("image/png");
        link.click();
      };
    }
  }

  /* ==================================================
     4. WIFI GENERATOR
  ================================================== */
  if (isWifiPage) {
    const ssid = document.getElementById("ssid");
    const password = document.getElementById("password");
    const security = document.getElementById("security");
    let qrCanvas = null;

    const escapeWifi = (str) => str.replace(/([\\;,:"])/g, "\\$1");

    const update = () => {
      const s = ssid.value.trim();
      const p = password.value;
      const t = security.value;

      if (!s) {
        qrCanvas = null;
        outputBox.innerHTML = `<p class="qr-placeholder">Enter WiFi Network Name</p>`;
        downloadBtn.disabled = true;
        if (shareBtn) shareBtn.disabled = true;
        return;
      }

      let wifiString = `WIFI:T:${t};S:${escapeWifi(s)};`;
      if (t !== "nopass") wifiString += `P:${escapeWifi(p)};`;
      wifiString += ";";

      renderQR(wifiString, (c) => (qrCanvas = c));
    };

    ssid.addEventListener("input", update);
    password.addEventListener("input", update);
    security.addEventListener("change", update);
    if ), 16) / 255;
        const b = parseInt(clean.substr(4, 2), 16) / 255;
        const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      };
      const l1 = toLum(hex1);
      const l2 = toLum(hex2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    // Helper: lightweight debounce to keep typing smooth on mobile
    function debounce(fn, delay = 180) {
      let timer;
      return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
      };
    }

    function update() {
      const resolved = resolvePayeeAddress();

      if (resolved.error) {
        qrCanvas = null;
        currentUpiUrl = "";
        currentDisplayId = "";
        outputBox.innerHTML = `<p class="qr-placeholder">${resolved.error}</p>`;
        downloadBtn.disabled = true;
        if (shareBtn) shareBtn.disabled = true;
        if (standeeBtn) standeeBtn.disabled = true;
        if (uriWrap) uriWrap.classList.add("hidden");
        return;
      }

      const pn = (nameInput?.value || "").trim();
      const am = (amountInput?.value || "").trim();
      const tn = (noteInput?.value || "").trim();

      const params = new URLSearchParams();
      params.set("pa", resolved.pa);
      params.set("pn", pn || "Merchant");
      params.set("cu", "INR");
      if (am && Number(am) > 0) params.set("am", Number(am).toFixed(2));
      if (tn) params.set("tn", tn);

      currentUpiUrl = `upi://pay?${params.toString()}`;
      currentDisplayId = resolved.display;

      if (uriWrap && uriText) {
        uriText.textContent = currentUpiUrl;
        uriWrap.classList.remove("hidden");
      }

      // Live hint + contrast safety check
      let hintText = `Live • ${resolved.display}`;
      hintText += am && Number(am) > 0 ? ` • Fixed ₹${Number(am).toFixed(2)}` : " • Open amount";

      const fg = fgInput?.value || "#000000";
      const bg = bgInput?.value || "#ffffff";
      const ratio = getContrastRatio(fg, bg);
      const lowContrast = ratio < 3.5;

      if (ratio < 1.2) {
        hintText += " • ⚠️ Colors match — won't scan!";
      } else if (lowContrast) {
        hintText += " • ⚠️ Low contrast — may fail on phones";
      }

      renderQR(currentUpiUrl, (c) => {
        qrCanvas = c;

        const existingHint = outputBox.querySelector(".qr-live-hint");
        if (existingHint) existingHint.remove();

        const hintEl = document.createElement("div");
        hintEl.className = "qr-live-hint";
        hintEl.textContent = hintText;
        hintEl.style.cssText =
          "margin-top:10px;font-size:0.76rem;font-weight:600;color:" +
          (lowContrast ? "#dc2626" : "#475569") +
          ";background:" +
          (lowContrast ? "#fef2f2" : "#f1f5f9") +
          ";border:1px solid " +
          (lowContrast ? "#fecaca" : "#e2e8f0") +
          ";padding:5px 10px;border-radius:999px;max-width:100%;word-break:break-word;";
        outputBox.appendChild(hintEl);
      });
    }

    const debouncedUpdate = debounce(update, 180);

    modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        activeMode = tab.dataset.mode;
        modeTabs.forEach((t) => t.classList.toggle("active", t === tab));
        Object.keys(modePanels).forEach((key) => {
          if (modePanels[key]) {
            modePanels[key].classList.toggle("hidden", key !== activeMode);
          }
        });
        update();
      });
    });

    if (copyUriBtn) {
      copyUriBtn.onclick = async () => {
        if (!currentUpiUrl) return;
        try {
          await navigator.clipboard.writeText(currentUpiUrl);
          copyUriBtn.textContent = "Copied!";
          setTimeout(() => (copyUriBtn.textContent = "Copy Link"), 1800);
        } catch (e) {}
      };
    }

    [upiInput, bankAccInput, bankIfscInput, mobileInput, aadhaarInput, nameInput, amountInput, noteInput]
      .filter(Boolean)
      .forEach((el) => el.addEventListener("input", debouncedUpdate));

    if (fgInput) fgInput.addEventListener("input", debouncedUpdate);
    if (bgInput) bgInput.addEventListener("input", debouncedUpdate);

    attachExportHandlers(() => qrCanvas, "upi_payment", "Pay via UPI");

    // Clean, Print-Friendly UPI Payment Card
    if (standeeBtn) {
      standeeBtn.onclick = () => {
        if (!qrCanvas) return;

        const card = document.createElement("canvas");
        card.width = 900;
        card.height = 1280;
        const ctx = card.getContext("2d");

        function roundRect(x, y, w, h, r) {
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.lineTo(x + w - r, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.lineTo(x + w, y + h - r);
          ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          ctx.lineTo(x + r, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - r);
          ctx.lineTo(x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();
        }

        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, card.width, card.height);

        ctx.fillStyle = "#ffffff";
        roundRect(40, 40, card.width - 80, card.height - 80, 36);
        ctx.fill();
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#2563eb";
        roundRect(40, 40, card.width - 80, 18, 9);
        ctx.fill();

        ctx.fillStyle = "#64748b";
        ctx.font = "600 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SCAN & PAY WITH ANY UPI APP", card.width / 2, 130);

        const merchant = (nameInput?.value || "").trim() || "Merchant Payment";
        ctx.fillStyle = "#0f172a";
        ctx.font = "700 48px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(merchant, card.width / 2, 205);

        const amountVal = amountInput?.value.trim();
        let qrTopY = 265;
        if (amountVal && Number(amountVal) > 0) {
          const amtText = `₹${Number(amountVal).toFixed(2)}`;
          ctx.font = "700 36px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          const pillW = Math.max(240, ctx.measureText(amtText).width + 72);
          const pillX = (card.width - pillW) / 2;

          ctx.fillStyle = "#ecfdf5";
          roundRect(pillX, 232, pillW, 64, 32);
          ctx.fill();
          ctx.strokeStyle = "#a7f3d0";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#047857";
          ctx.fillText(amtText, card.width / 2, 277);
          qrTopY = 330;
        }

        const qrBoxSize = 540;
        const qrBoxX = (card.width - qrBoxSize) / 2;
        ctx.fillStyle = "#ffffff";
        roundRect(qrBoxX, qrTopY, qrBoxSize, qrBoxSize, 28);
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const qrPadding = 32;
        ctx.drawImage(
          qrCanvas,
          qrBoxX + qrPadding,
          qrTopY + qrPadding,
          qrBoxSize - qrPadding * 2,
          qrBoxSize - qrPadding * 2
        );

        const idY = qrTopY + qrBoxSize + 68;
        ctx.fillStyle = "#1e293b";
        ctx.font = "600 28px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(currentDisplayId, card.width / 2, idY);

        const noteVal = (noteInput?.value || "").trim();
        if (noteVal) {
          ctx.fillStyle = "#64748b";
          ctx.font = "500 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          ctx.fillText(noteVal, card.width / 2, idY + 42);
        }

        const appsY = 1045;
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(140, appsY - 46);
        ctx.lineTo(card.width - 140, appsY - 46);
        ctx.stroke();

        const apps = ["GPay", "PhonePe", "Paytm", "BHIM", "Amazon Pay"];
        ctx.font = "600 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const gap = 14;
        const chipWidths = apps.map((a) => ctx.measureText(a).width + 32);
        const totalW = chipWidths.reduce((sum, w) => sum + w, 0) + gap * (apps.length - 1);
        let curX = (card.width - totalW) / 2;

        apps.forEach((app, i) => {
          const w = chipWidths[i];
          ctx.fillStyle = "#f1f5f9";
          roundRect(curX, appsY - 22, w, 46, 23);
          ctx.fill();
          ctx.fillStyle = "#334155";
          ctx.fillText(app, curX + w / 2, appsY + 8);
          curX += w + gap;
        });

        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText("Created with qscan.in", card.width / 2, 1175);

        const link = document.createElement("a");
        link.download = "upi_card_qscan.png";
        link.href = card.toDataURL("image/png");
        link.click();
      };
    }
  }

  /* ==================================================
     4. WIFI GENERATOR
  ================================================== */
  if (isWifiPage) {
    const ssid = document.getElementById("ssid");
    const password = document.getElementById("password");
    const security = document.getElementById("security");
    let qrCanvas = null;

    const escapeWifi = (str) => str.replace(/([\\;,:"])/g, "\\$1");

    const update = () => {
      const s = ssid.value.trim();
      const p = password.value;
      const t = security.value;

      if (!s) {
        qrCanvas = null;
        outputBox.innerHTML = `<p class="qr-placeholder">Enter WiFi Network Name</p>`;
        downloadBtn.disabled = true;
        if (shareBtn) shareBtn.disabled = true;
        return;
      }

      let wifiString = `WIFI:T:${t};S:${escapeWifi(s)};`;
      if (t !== "nopass") wifiString += `P:${escapeWifi(p)};`;
    = true;
        if (shareBtn) shareBtn.disabled = true;
        if (standeeBtn) standeeBtn.disabled = true;
        if (uriWrap) uriWrap.classList.add("hidden");
        return;
      }

      const pn = (nameInput?.value || "").trim();
      const am = (amountInput?.value || "").trim();
      const tn = (noteInput?.value || "").trim();

      const params = new URLSearchParams();
      params.set("pa", resolved.pa);
      params.set("pn", pn || "Merchant");
      params.set("cu", "INR");
      if (am && Number(am) > 0) params.set("am", Number(am).toFixed(2));
      if (tn) params.set("tn", tn);

      currentUpiUrl = `upi://pay?${params.toString()}`;
      currentDisplayId = resolved.display;

      if (uriWrap && uriText) {
        uriText.textContent = currentUpiUrl;
        uriWrap.classList.remove("hidden");
      }

      renderQR(currentUpiUrl, (c) => (qrCanvas = c));
    }

    modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        activeMode = tab.dataset.mode;
        modeTabs.forEach((t) => t.classList.toggle("active", t === tab));
        Object.keys(modePanels).forEach((key) => {
          if (modePanels[key]) {
            modePanels[key].classList.toggle("hidden", key !== activeMode);
          }
        });
        update();
      });
    });

    if (copyUriBtn) {
      copyUriBtn.onclick = async () => {
        if (!currentUpiUrl) return;
        try {
          await navigator.clipboard.writeText(currentUpiUrl);
          copyUriBtn.textContent = "Copied!";
          setTimeout(() => (copyUriBtn.textContent = "Copy Link"), 1800);
        } catch (e) {}
      };
    }

    [upiInput, bankAccInput, bankIfscInput, mobileInput, aadhaarInput, nameInput, amountInput, noteInput]
      .filter(Boolean)
      .forEach((el) => el.addEventListener("input", update));

    if (fgInput) fgInput.addEventListener("input", update);
    if (bgInput) bgInput.addEventListener("input", update);

    attachExportHandlers(() => qrCanvas, "upi_payment", "Pay via UPI");

    if (standeeBtn) {
      standeeBtn.onclick = () => {
        if (!qrCanvas) return;

        const card = document.createElement("canvas");
        card.width = 900;
        card.height = 1280;
        const ctx = card.getContext("2d");

        function roundRect(x, y, w, h, r) {
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.lineTo(x + w - r, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.lineTo(x + w, y + h - r);
          ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          ctx.lineTo(x + r, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - r);
          ctx.lineTo(x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();
        }

        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, card.width, card.height);

        ctx.fillStyle = "#ffffff";
        roundRect(40, 40, card.width - 80, card.height - 80, 36);
        ctx.fill();
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#2563eb";
        roundRect(40, 40, card.width - 80, 18, 9);
        ctx.fill();

        ctx.fillStyle = "#64748b";
        ctx.font = "600 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SCAN & PAY WITH ANY UPI APP", card.width / 2, 130);

        const merchant = (nameInput?.value || "").trim() || "Merchant Payment";
        ctx.fillStyle = "#0f172a";
        ctx.font = "700 48px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(merchant, card.width / 2, 205);

        const amountVal = amountInput?.value.trim();
        let qrTopY = 265;
        if (amountVal && Number(amountVal) > 0) {
          const amtText = `₹${Number(amountVal).toFixed(2)}`;
          ctx.font = "700 36px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          const pillW = Math.max(240, ctx.measureText(amtText).width + 72);
          const pillX = (card.width - pillW) / 2;

          ctx.fillStyle = "#ecfdf5";
          roundRect(pillX, 232, pillW, 64, 32);
          ctx.fill();
          ctx.strokeStyle = "#a7f3d0";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#047857";
          ctx.fillText(amtText, card.width / 2, 277);
          qrTopY = 330;
        }

        const qrBoxSize = 540;
        const qrBoxX = (card.width - qrBoxSize) / 2;
        ctx.fillStyle = "#ffffff";
        roundRect(qrBoxX, qrTopY, qrBoxSize, qrBoxSize, 28);
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const qrPadding = 32;
        ctx.drawImage(
          qrCanvas,
          qrBoxX + qrPadding,
          qrTopY + qrPadding,
          qrBoxSize - qrPadding * 2,
          qrBoxSize - qrPadding * 2
        );

        const idY = qrTopY + qrBoxSize + 68;
        ctx.fillStyle = "#1e293b";
        ctx.font = "600 28px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(currentDisplayId, card.width / 2, idY);

        const noteVal = (noteInput?.value || "").trim();
        if (noteVal) {
          ctx.fillStyle = "#64748b";
          ctx.font = "500 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          ctx.fillText(noteVal, card.width / 2, idY + 42);
        }

        const appsY = 1045;
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(140, appsY - 46);
        ctx.lineTo(card.width - 140, appsY - 46);
        ctx.stroke();

        const apps = ["GPay", "PhonePe", "Paytm", "BHIM", "Amazon Pay"];
        ctx.font = "600 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const gap = 14;
        const chipWidths = apps.map((a) => ctx.measureText(a).width + 32);
        const totalW = chipWidths.reduce((sum, w) => sum + w, 0) + gap * (apps.length - 1);
        let curX = (card.width - totalW) / 2;

        apps.forEach((app, i) => {
          const w = chipWidths[i];
          ctx.fillStyle = "#f1f5f9";
          roundRect(curX, appsY - 22, w, 46, 23);
          ctx.fill();
          ctx.fillStyle = "#334155";
          ctx.fillText(app, curX + w / 2, appsY + 8);
          curX += w + gap;
        });

        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText("Created with qscan.in", card.width / 2, 1175);

        const link = document.createElement("a");
        link.download = "upi_card_qscan.png";
        link.href = card.toDataURL("image/png");
        link.click();
      };
    }
  }

  /* ==================================================
     4. WIFI GENERATOR
  ================================================== */
  if (isWifiPage) {
    const ssid = document.getElementById("ssid");
    const password = document.getElementById("password");
    const security = document.getElementById("security");
    let qrCanvas = null;

    const escapeWifi = (str) => str.replace(/([\\;,:"])/g, "\\$1");

    const update = () => {
      const s = ssid.value.trim();
      const p = password.value;
      const t = security.value;

      if (!s) {
        qrCanvas = null;
        outputBox.innerHTML = `<p class="qr-placeholder">Enter WiFi Network Name</p>`;
        downloadBtn.disabled = true;
        if (shareBtn) shareBtn.disabled = true;
        return;
      }

      let wifiString = `WIFI:T:${t};S:${escapeWifi(s)};`;
      if (t !== "nopass") wifiString += `P:${escapeWifi(p)};`;
      wifiString += ";";

      renderQR(wifiString, (c) => (qrCanvas = c));
    };

    ssid.addEventListener("input", update);
    password.addEventListener("input", update);
    security.addEventListener("change", update);
    if (fgInput) fgInput.addEventListener("input", update);
    if (bgInput) bgInput.addEventListener("input", update);
    attachExportHandlers(() => qrCanvas, "wifi_qr", "Connect to WiFi");
  }

    /* ==================================================
     5. SCANNER (CAMERA + RELIABLE FRONT/BACK FLIP + PASTE)
  ================================================== */
  if (isScannerPage) {
    const previewId = "preview";
    const flipBtn = document.getElementById("flip-btn");
    const uploadBtn = document.getElementById("upload-btn");
    const fileInput = document.getElementById("file-input");
    const torchBtn = document.getElementById("torch-btn");
    const popup = document.getElementById("result-popup");
    const closePopupBtn = document.getElementById("close-popup");
    const resultText = document.getElementById("result-text");
    const copyBtn = document.getElementById("copy-btn");

    let qrScanner = null;
    let cameras = [];
    let currentCamIndex = 0;
    let currentFacingMode = "environment"; // "environment" = back, "user" = front
    let isSwitching = false;
    let torchOn = false;

    function isURL(text) {
      return /^https?:\/\//i.test(text);
    }

    function showPopup(text) {
      if (!popup || !resultText) return;
      if (navigator.vibrate) navigator.vibrate(100);

      resultText.innerHTML = "";
      if (isURL(text)) {
        const link = document.createElement("a");
        link.href = text;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = text;
        resultText.appendChild(link);
      } else {
        resultText.textContent = text;
      }

      if (copyBtn) {
        copyBtn.disabled = false;
        copyBtn.innerHTML = "📋 Copy";
        copyBtn.style.background = "";
      }
      popup.classList.remove("hidden");
    }

    if (closePopupBtn) {
      closePopupBtn.onclick = () => popup.classList.add("hidden");
    }

    if (copyBtn) {
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(resultText.textContent);
          copyBtn.innerHTML = "✓ Copied";
          copyBtn.style.background = "#28c76f";
          setTimeout(() => {
            copyBtn.innerHTML = "📋 Copy";
            copyBtn.style.background = "";
          }, 2000);
        } catch (err) {}
      };
    }

    async function applyCameraFocus() {
      if (!qrScanner) return;
      try {
        const track = qrScanner.getRunningTrack();
        const caps = track?.getCapabilities ? track.getCapabilities() : {};
        if (caps.focusMode && caps.focusMode.includes("continuous")) {
          await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
        }
      } catch (e) {}
    }

    async function stopScannerSafely() {
      if (!qrScanner) return;
      try {
        if (qrScanner.isScanning) {
          await qrScanner.stop();
        }
        await qrScanner.clear();
      } catch (e) {
        console.warn("Qscan: Stop cleanup warning:", e);
      }
    }

    async function startScanner(useDeviceId = false) {
      try {
        if (typeof Html5Qrcode === "undefined") {
          console.error("Qscan: Html5Qrcode library missing.");
          return;
        }

        if (!qrScanner) {
          qrScanner = new Html5Qrcode(previewId);
        }

        const config = {
          fps: 15,
          qrbox: { width: 250, height: 250 }
        };

        if (useDeviceId && cameras.length > 0) {
          await qrScanner.start(
            { deviceId: { exact: cameras[currentCamIndex].id } },
            config,
            (decodedText) => showPopup(decodedText),
            () => {}
          );
        } else {
          await qrScanner.start(
            { facingMode: currentFacingMode },
            config,
            (decodedText) => showPopup(decodedText),
            () => {}
          );
        }

        // Mirror preview only when using front selfie camera
        const videoEl = document.querySelector("#preview video");
        if (videoEl) {
          videoEl.style.transform = currentFacingMode === "user" ? "scaleX(-1)" : "none";
        }

        await applyCameraFocus();
      } catch (err) {
        // Fallback to enumerated deviceId if facingMode constraint is rejected
        if (!useDeviceId) {
          try {
            if (!cameras.length) cameras = await Html5Qrcode.getCameras();
            if (cameras.length) {
              await startScanner(true);
            }
          } catch (fallbackErr) {
            console.warn("Camera unavailable:", fallbackErr);
          }
        }
      }
    }

    startScanner();

    if (torchBtn) {
      torchBtn.onclick = async () => {
        if (!qrScanner || !qrScanner.isScanning) return;
        try {
          const track = qrScanner.getRunningTrack();
          const caps = track?.getCapabilities ? track.getCapabilities() : {};
          if (!caps.torch) {
            torchBtn.textContent = "⚠️ No Flash";
            setTimeout(() => (torchBtn.textContent = "🔦"), 1500);
            return;
          }
          torchOn = !torchOn;
          await track.applyConstraints({ advanced: [{ torch: torchOn }] });
          torchBtn.textContent = torchOn ? "💡 On" : "🔦";
        } catch (err) {
          torchOn = false;
        }
      };
    }

    if (flipBtn) {
      flipBtn.onclick = async () => {
        if (isSwitching) return;
        isSwitching = true;
        flipBtn.disabled = true;
        const originalLabel = flipBtn.textContent;
        flipBtn.textContent = "Switching...";

        try {
          torchOn = false;
          if (torchBtn) torchBtn.textContent = "🔦";

          await stopScannerSafely();
          // Brief delay so mobile OS releases the camera hardware lock
          await new Promise((r) => setTimeout(r, 250));

          if (!cameras.length) {
            try {
              cameras = await Html5Qrcode.getCameras();
            } catch (e) {}
          }

          const hasFront = cameras.some((c) => /front|user|selfie/i.test(c.label || ""));
          const hasBack = cameras.some((c) => /back|rear|environment/i.test(c.label || ""));

          if (hasFront && hasBack) {
            currentFacingMode = currentFacingMode === "environment" ? "user" : "environment";
            await startScanner(false);
          } else if (cameras.length > 1) {
            currentCamIndex = (currentCamIndex + 1) % cameras.length;
            await startScanner(true);
          } else {
            // Single camera device fallback
            currentFacingMode = currentFacingMode === "environment" ? "user" : "environment";
            await startScanner(false);
          }
        } finally {
          flipBtn.textContent = originalLabel;
          flipBtn.disabled = false;
          isSwitching = false;
        }
      };
    }

    async function decodeImageFile(file) {
      if (!file || typeof Html5Qrcode === "undefined") return;
      const tempId = "qscan-temp-scanner";
      const tempEl = document.createElement("div");
      tempEl.id = tempId;
      tempEl.style.display = "none";
      document.body.appendChild(tempEl);

      const html5Temp = new Html5Qrcode(tempId);
      try {
        const result = await html5Temp.scanFile(file, false);
        showPopup(result);
      } catch (err) {
        showPopup("No QR or Barcode detected in image");
      } finally {
        try { await html5Temp.clear(); } catch (e) {}
        tempEl.remove();
      }
    }

    if (uploadBtn && fileInput) {
      uploadBtn.onclick = () => fileInput.click();
      fileInput.onchange = async (e) => {
        await decodeImageFile(e.target.files[0]);
        fileInput.value = "";
      };
    }

    window.addEventListener("paste", async (e) => {
      const item = Array.from(e.clipboardData?.items || []).find((i) =>
        i.type.startsWith("image/")
      );
      if (item) {
        await decodeImageFile(item.getAsFile());
      }
    });
  }
  });

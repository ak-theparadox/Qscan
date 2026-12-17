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
     3. NPCI UPI GENERATOR + PRINT STANDEE
  ================================================== */
  if (isUpiPage) {
    const upi = document.getElementById("upi");
    const name = document.getElementById("name");
    const amount = document.getElementById("amount");
    const note = document.getElementById("note");
    let qrCanvas = null;

    const update = () => {
      const pa = upi.value.trim();
      const pn = name.value.trim();
      const am = amount.value.trim();
      const tn = note.value.trim();

      if (!pa || !pa.includes("@")) {
        qrCanvas = null;
        outputBox.innerHTML = `<p class="qr-placeholder">Enter valid UPI ID (e.g. name@okicici)</p>`;
        downloadBtn.disabled = true;
        if (shareBtn) shareBtn.disabled = true;
        if (standeeBtn) standeeBtn.disabled = true;
        return;
      }

      const params = new URLSearchParams();
      params.set("pa", pa);
      params.set("pn", pn || "Merchant");
      params.set("cu", "INR");
      if (am && Number(am) > 0) params.set("am", Number(am).toFixed(2));
      if (tn) params.set("tn", tn);

      renderQR(`upi://pay?${params.toString()}`, (c) => (qrCanvas = c));
    };

    [upi, name, amount, note].forEach((el) => el.addEventListener("input", update));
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

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, card.width, card.height);

        ctx.fillStyle = "#0b0f19";
        ctx.fillRect(0, 0, card.width, 210);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 54px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SCAN & PAY VIA UPI", card.width / 2, 105);

        ctx.fillStyle = "#4d9fff";
        ctx.font = "600 30px sans-serif";
        ctx.fillText("GPay  •  PhonePe  •  Paytm  •  BHIM", card.width / 2, 165);

        const merchant = name.value.trim() || "Accepted Here";
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 48px sans-serif";
        ctx.fillText(merchant, card.width / 2, 300);

        ctx.drawImage(qrCanvas, 175, 350, 550, 550);

        ctx.fillStyle = "#334155";
        ctx.font = "600 34px monospace";
        ctx.fillText(`UPI ID: ${upi.value.trim()}`, card.width / 2, 975);

        if (amount.value.trim() && Number(amount.value) > 0) {
          ctx.fillStyle = "#16a34a";
          ctx.font = "bold 46px sans-serif";
          ctx.fillText(`Amount: ₹${Number(amount.value).toFixed(2)}`, card.width / 2, 1055);
        }

        ctx.fillStyle = "#94a3b8";
        ctx.font = "26px sans-serif";
        ctx.fillText("Powered by Qscan.in — 100% Free & Private", card.width / 2, 1210);

        const link = document.createElement("a");
        link.download = `upi_standee_${upi.value.trim()}.png`;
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

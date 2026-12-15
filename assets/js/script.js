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
     5. SCANNER (CAMERA + GALLERY + CTRL+V PASTE)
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
    let currentCam = 0;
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

    async function startScanner(cameraIndex = null) {
      try {
        if (typeof Html5Qrcode === "undefined") {
          console.error("Qscan: Html5Qrcode library missing.");
          return;
        }
        if (!cameras.length) cameras = await Html5Qrcode.getCameras();
        if (!cameras.length) return;

        if (cameraIndex !== null) {
          currentCam = cameraIndex;
        } else {
          const backIdx = cameras.findIndex((cam) =>
            /back|rear|environment/i.test(cam.label || "")
          );
          currentCam = backIdx !== -1 ? backIdx : cameras.length - 1;
        }

        if (!qrScanner) qrScanner = new Html5Qrcode(previewId);

        await qrScanner.start(
          { deviceId: { exact: cameras[currentCam].id } },
          { fps: 15, qrbox: { width: 250, height: 250 } },
          (decodedText) => showPopup(decodedText),
          () => {}
        );
        await applyCameraFocus();
      } catch (err) {
        console.warn("Camera unavailable or permission denied:", err);
      }
    }

    startScanner();

    if (torchBtn) {
      torchBtn.onclick = async () => {
        if (!qrScanner) return;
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
        if (!qrScanner || cameras.length < 2) return;
        torchOn = false;
        if (torchBtn) torchBtn.textContent = "🔦";
        await qrScanner.stop();
        currentCam = (currentCam + 1) % cameras.length;
        await startScanner(currentCam);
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
5, 350, 550, 550);

        // UPI ID & Optional Fixed Amount
        ctx.fillStyle = "#334155";
        ctx.font = "600 34px monospace";
        ctx.fillText(`UPI ID: ${upi.value.trim()}`, card.width / 2, 975);

        if (amount.value.trim() && Number(amount.value) > 0) {
          ctx.fillStyle = "#16a34a";
          ctx.font = "bold 46px sans-serif";
          ctx.fillText(`Amount: ₹${Number(amount.value).toFixed(2)}`, card.width / 2, 1055);
        }

        // Footer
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
     4. WIFI QR GENERATOR (ESCAPED SPECIAL CHARS)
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
     5. SCANNER (CAMERA + GALLERY + CTRL+V PASTE)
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
    let currentCam = 0;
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

    async function startScanner(cameraIndex = null) {
      try {
        if (typeof Html5Qrcode === "undefined") return;
        if (!cameras.length) cameras = await Html5Qrcode.getCameras();
        if (!cameras.length) return;

        if (cameraIndex !== null) {
          currentCam = cameraIndex;
        } else {
          const backIdx = cameras.findIndex((cam) =>
            /back|rear|environment/i.test(cam.label || "")
          );
          currentCam = backIdx !== -1 ? backIdx : cameras.length - 1;
        }

        if (!qrScanner) qrScanner = new Html5Qrcode(previewId);

        await qrScanner.start(
          { deviceId: { exact: cameras[currentCam].id } },
          { fps: 15, qrbox: { width: 250, height: 250 } },
          (decodedText) => showPopup(decodedText),
          () => {}
        );
        await applyCameraFocus();
      } catch (err) {
        console.warn("Camera permission denied or unavailable:", err);
      }
    }

    startScanner();

    if (torchBtn) {
      torchBtn.onclick = async () => {
        if (!qrScanner) return;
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
        if (!qrScanner || cameras.length < 2) return;
        torchOn = false;
        if (torchBtn) torchBtn.textContent = "🔦";
        await qrScanner.stop();
        currentCam = (currentCam + 1) % cameras.length;
        await startScanner(currentCam);
      };
    }

    async function decodeImageFile(file) {
      if (!file) return;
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

    // Photopea-style Ctrl+V Screenshot Paste Support on Desktop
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
================================================ */

    if (flipBtn) {

      flipBtn.onclick = async () => {

        if (
          !qrScanner ||
          !cameras.length
        ) {
          return;
        }


        try {

          /* Turn torch off */

          if (torchOn) {

            try {

              const track =
                qrScanner.getRunningTrack();

              if (
                track &&
                track.applyConstraints
              ) {

                await track.applyConstraints({

                  advanced: [
                    {
                      torch: false
                    }
                  ]

                });

              }

            } catch (err) {

              console.log(
                "Qscan: Could not turn torch off:",
                err
              );

            }

          }


          torchOn = false;


          if (torchBtn) {

            torchBtn.innerHTML =
              "🔦 Torch";

          }


          /* Stop current camera */

          await qrScanner.stop();


          /* Next camera */

          currentCam =
            (currentCam + 1) %
            cameras.length;


          /* Start next camera */

          await qrScanner.start(

            {
              deviceId: {
                exact:
                  cameras[currentCam].id
              }
            },

            {
              fps: 15,

              qrbox: {
                width: 260,
                height: 260
              },

              aspectRatio: 1.777778
            },

            decodedText => {

              showPopup(decodedText);

            },

            errorMessage => {
              /* Ignore normal scan errors */
            }

          );


          /* Autofocus again */

          await applyCameraFocus();


          console.log(
            "Qscan: Camera switched"
          );

        } catch (err) {

          console.error(
            "Qscan: Camera switch failed:",
            err
          );

        }

      };

    }


    /* ==================================================
       UPLOAD QR IMAGE
    ================================================== */

    if (
      uploadBtn &&
      fileInput
    ) {

      uploadBtn.onclick = () => {

        fileInput.click();

      };


      fileInput.onchange =
        async event => {

          const file =
            event.target.files[0];

          if (!file) return;


          /*
           * Create temporary scanner
           * dynamically.
           */

          const tempId =
            "qscan-temp-scanner";


          const tempElement =
            document.createElement("div");


          tempElement.id =
            tempId;

          tempElement.style.display =
            "none";


          document.body.appendChild(
            tempElement
          );


          const html5Temp =
            new Html5Qrcode(tempId);


          try {

            const result =
              await html5Temp.scanFile(
                file,
                false
              );

            showPopup(result);

          } catch (err) {

            console.log(
              "Qscan: Image scan failed:",
              err
            );

            showPopup(
              "Invalid QR / Barcode"
            );

          }


          try {

            await html5Temp.clear();

          } catch (err) {

            console.log(
              "Qscan: Temporary scanner cleanup:",
              err
            );

          }


          tempElement.remove();


          /* Allow same file again */

          fileInput.value = "";

        };

    }

  }


  /* ==================================================
     TEXT QR GENERATOR
  ================================================== */

  if (isGeneratorPage) {

    const input =
      document.getElementById("qr-text");

    const downloadBtn =
      document.getElementById("download-btn");

    const outputBox =
      document.getElementById("qr-output");

    let qrCanvas = null;


    function generateTextQR() {

      const text =
        input.value.trim();


      if (!text) {

        outputBox.innerHTML =
          `<p class="qr-placeholder">
            Your QR will appear here
          </p>`;

        downloadBtn.disabled = true;

        qrCanvas = null;

        return;
      }


      renderQR(
        text,
        outputBox,
        downloadBtn,
        canvas => {

          qrCanvas =
            canvas;

        }
      );

    }


    input.addEventListener(
      "input",
      generateTextQR
    );


    downloadBtn.onclick = () => {

      if (!qrCanvas) return;


      const link =
        document.createElement("a");


      link.download =
        "qscan_qr.png";


      link.href =
        qrCanvas.toDataURL(
          "image/png"
        );


      link.click();

    };

  }


  /* ==================================================
     WHATSAPP QR GENERATOR
  ================================================== */

  if (isWhatsappPage) {

    const phone =
      document.getElementById("phone");

    const message =
      document.getElementById("message");

    const downloadBtn =
      document.getElementById("download-btn");

    const outputBox =
      document.getElementById("qr-output");

    let qrCanvas = null;


    function generateWhatsAppQR() {

      let number =
        phone.value.trim();

      const msg =
        message.value.trim();


      if (!number) {

        outputBox.innerHTML =
          `<p class="qr-placeholder">
            Enter phone number
          </p>`;

        downloadBtn.disabled = true;

        qrCanvas = null;

        return;
      }


      number =
        number.replace(
          /\D/g,
          ""
        );


      if (number.length < 10) {

        outputBox.innerHTML =
          `<p class="qr-placeholder">
            Invalid number
          </p>`;

        downloadBtn.disabled = true;

        qrCanvas = null;

        return;
      }


      let waUrl =
        `https://wa.me/${number}`;


      if (msg) {

        waUrl +=
          `?text=${encodeURIComponent(msg)}`;

      }


      renderQR(
        waUrl,
        outputBox,
        downloadBtn,
        canvas => {

          qrCanvas =
            canvas;

        }
      );

    }


    phone.addEventListener(
      "input",
      generateWhatsAppQR
    );

    message.addEventListener(
      "input",
      generateWhatsAppQR
    );


    downloadBtn.onclick = () => {

      if (!qrCanvas) return;


      const link =
        document.createElement("a");


      link.download =
        "whatsapp_qr.png";


      link.href =
        qrCanvas.toDataURL(
          "image/png"
        );


      link.click();

    };

  }


  /* ==================================================
     UPI QR GENERATOR
  ================================================== */

  if (isUpiPage) {

    const upi =
      document.getElementById("upi");

    const name =
      document.getElementById("name");

    const amount =
      document.getElementById("amount");

    const note =
      document.getElementById("note");

    const downloadBtn =
      document.getElementById("download-btn");

    const outputBox =
      document.getElementById("qr-output");

    let qrCanvas = null;


    function generateUpiQR() {

      const pa =
        upi.value.trim();

      const pn =
        name.value.trim();

      const am =
        amount.value.trim();

      const tn =
        note.value.trim();


      if (!pa) {

        outputBox.innerHTML =
          `<p class="qr-placeholder">
            Enter UPI ID
          </p>`;

        downloadBtn.disabled = true;

        qrCanvas = null;

        return;
      }


      let upiUrl =
        `upi://pay?pa=${encodeURIComponent(pa)}`;


      if (pn) {

        upiUrl +=
          `&pn=${encodeURIComponent(pn)}`;

      }


      if (am) {

        upiUrl +=
          `&am=${encodeURIComponent(am)}`;

      }


      if (tn) {

        upiUrl +=
          `&tn=${encodeURIComponent(tn)}`;

      }


      renderQR(
        upiUrl,
        outputBox,
        downloadBtn,
        canvas => {

          qrCanvas =
            canvas;

        }
      );

    }


    upi.addEventListener(
      "input",
      generateUpiQR
    );

    name.addEventListener(
      "input",
      generateUpiQR
    );

    amount.addEventListener(
      "input",
      generateUpiQR
    );

    note.addEventListener(
      "input",
      generateUpiQR
    );


    downloadBtn.onclick = () => {

      if (!qrCanvas) return;


      const link =
        document.createElement("a");


      link.download =
        "upi_qr.png";


      link.href =
        qrCanvas.toDataURL(
          "image/png"
        );


      link.click();

    };

  }


  /* ==================================================
     WIFI QR GENERATOR
  ================================================== */

  if (isWifiPage) {

    const ssid =
      document.getElementById("ssid");

    const password =
      document.getElementById("password");

    const security =
      document.getElementById("security");

    const downloadBtn =
      document.getElementById("download-btn");

    const outputBox =
      document.getElementById("qr-output");

    let qrCanvas = null;


    function generateWifiQR() {

      const s =
        ssid.value.trim();

      const p =
        password.value.trim();

      const t =
        security.value;


      if (!s) {

        outputBox.innerHTML =
          `<p class="qr-placeholder">
            Enter WiFi name
          </p>`;

        downloadBtn.disabled = true;

        qrCanvas = null;

        return;
      }


      let wifiString =
        `WIFI:T:${t};S:${s};`;


      if (t !== "nopass") {

        wifiString +=
          `P:${p};`;

      }


      wifiString += ";";


      renderQR(
        wifiString,
        outputBox,
        downloadBtn,
        canvas => {

          qrCanvas =
            canvas;

        }
      );

    }


    /* Auto generate */

    ssid.addEventListener(
      "input",
      generateWifiQR
    );

    password.addEventListener(
      "input",
      generateWifiQR
    );

    security.addEventListener(
      "change",
      generateWifiQR
    );


    /* Download */

    downloadBtn.onclick = () => {

      if (!qrCanvas) return;


      const link =
        document.createElement("a");


      link.download =
        "wifi_qr.png";


      link.href =
        qrCanvas.toDataURL(
          "image/png"
        );


      link.click();

    };

  }

});

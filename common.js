const config = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302",
    },
  ],
};

function createPeerConnection(onStateChange) {
  const peerConnection = new RTCPeerConnection(config);

  peerConnection.oniceconnectionstatechange = () => {
    if (onStateChange) {
      onStateChange(
        `Estado ICE: ${peerConnection.iceConnectionState} | Coleta: ${peerConnection.iceGatheringState}`,
      );
    }
  };

  peerConnection.onconnectionstatechange = () => {
    if (onStateChange) {
      onStateChange(`Conexao: ${peerConnection.connectionState}`);
    }
  };

  return peerConnection;
}

function waitForIceGatheringComplete(peerConnection) {
  return new Promise((resolve) => {
    if (peerConnection.iceGatheringState === "complete") {
      resolve();
      return;
    }

    const onStateChange = () => {
      if (peerConnection.iceGatheringState === "complete") {
        peerConnection.removeEventListener(
          "icegatheringstatechange",
          onStateChange,
        );
        resolve();
      }
    };

    peerConnection.addEventListener("icegatheringstatechange", onStateChange);
  });
}

function attachDataChannelEvents(dataChannel, callbacks = {}) {
  const {
    onOpen = () => {},
    onClose = () => {},
    onMessage = () => {},
    onError = () => {},
  } = callbacks;

  dataChannel.onopen = onOpen;
  dataChannel.onclose = onClose;
  dataChannel.onmessage = (event) => onMessage(event.data);
  dataChannel.onerror = onError;
}

async function copyToClipboard(text) {
  await navigator.clipboard.writeText(text);
}

function appendMessage(listElement, message, type) {
  const item = document.createElement("li");
  item.className = `message message--${type}`;
  item.textContent = message;
  listElement.appendChild(item);
  listElement.scrollTop = listElement.scrollHeight;
}

function normalizeSdp(rawText) {
  return rawText
    .trim()
    .replace(/\r?\n/g, "\r\n")
    .replace(/\r\n{2,}/g, "\r\n");
}

function sanitizeCandidateLine(line) {
  const parts = line.trim().split(/\s+/);
  if (parts.length < 8) {
    return null;
  }

  const rebuilt = parts.slice(0, 8);
  for (let i = 8; i < parts.length - 1; i += 2) {
    const key = parts[i];
    const value = parts[i + 1];
    if (!value) {
      break;
    }
    if (key === "raddr" || key === "rport" || key === "tcptype") {
      rebuilt.push(key, value);
    }
  }

  return rebuilt.join(" ");
}

function sanitizeSdp(rawSdp) {
  const allowedPrefixes = [
    "v=",
    "o=",
    "s=",
    "t=",
    "a=",
    "m=",
    "c=",
    "b=",
  ];

  const lines = rawSdp
    .replace(/\u200B|\u200C|\u200D|\uFEFF/g, "")
    .split(/\r\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^['"`]+|['"`]+$/g, ""));

  const sanitized = [];
  for (const line of lines) {
    if (
      line === "a=max-message-size:262144" ||
      line.startsWith("a=max-message-size:") ||
      line === "a=extmap-allow-mixed"
    ) {
      continue;
    }

    if (line.startsWith("a=candidate:")) {
      const candidate = sanitizeCandidateLine(line);
      if (candidate) {
        sanitized.push(candidate);
      }
      continue;
    }

    if (line.startsWith("a=")) {
      const safeAAttributes = [
        "a=group:",
        "a=msid-semantic:",
        "a=ice-ufrag:",
        "a=ice-pwd:",
        "a=ice-options:",
        "a=fingerprint:",
        "a=setup:",
        "a=mid:",
        "a=sctp-port:",
        "a=sctpmap:",
        "a=end-of-candidates",
      ];
      if (!safeAAttributes.some((prefix) => line.startsWith(prefix))) {
        continue;
      }
    }

    if (allowedPrefixes.some((prefix) => line.startsWith(prefix))) {
      sanitized.push(line);
    }
  }

  return sanitized.join("\r\n");
}

function parseSessionDescription(rawInput, expectedType) {
  const text = rawInput.trim();
  if (!text) {
    throw new Error("SDP vazio.");
  }

  if (text.startsWith("{")) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("JSON invalido. Cole um SDP em texto puro.");
    }

    if (!parsed || typeof parsed.sdp !== "string") {
      throw new Error("JSON sem campo 'sdp'.");
    }

    const normalizedFromJson = normalizeSdp(parsed.sdp);
    if (!normalizedFromJson.includes("m=application")) {
      throw new Error("SDP sem linha m=application valida.");
    }

    return {
      type: expectedType,
      sdp: normalizedFromJson,
    };
  }

  if (!text.includes("v=0") || !text.includes("m=application")) {
    throw new Error("Conteudo nao parece um SDP de DataChannel.");
  }

  const normalizedText = normalizeSdp(text);
  if (!normalizedText.includes("m=application")) {
    throw new Error("SDP sem linha m=application valida.");
  }

  return {
    type: expectedType,
    sdp: normalizedText,
  };
}

async function setRemoteDescriptionWithFallback(
  peerConnection,
  rawInput,
  expectedType,
) {
  const description = parseSessionDescription(rawInput, expectedType);

  try {
    await peerConnection.setRemoteDescription(description);
    return { usedFallback: false };
  } catch (primaryError) {
    const fallbackDescription = {
      type: expectedType,
      sdp: sanitizeSdp(description.sdp),
    };

    if (!fallbackDescription.sdp || !fallbackDescription.sdp.includes("m=application")) {
      throw primaryError;
    }

    try {
      await peerConnection.setRemoteDescription(fallbackDescription);
      return { usedFallback: true };
    } catch {
      throw primaryError;
    }
  }
}

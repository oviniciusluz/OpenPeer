let peerConnection = null;
let dataChannel = null;

const statusEl = document.getElementById("status");
const offerSdpEl = document.getElementById("offer-sdp");
const answerSdpEl = document.getElementById("answer-sdp");
const createOfferBtn = document.getElementById("create-offer");
const copyOfferBtn = document.getElementById("copy-offer");
const applyAnswerBtn = document.getElementById("apply-answer");

const chatFormEl = document.getElementById("chat-form");
const chatInputEl = document.getElementById("chat-input");
const messagesEl = document.getElementById("messages");

function setStatus(text) {
  statusEl.textContent = text;
}

function setChatEnabled(enabled) {
  chatInputEl.disabled = !enabled;
  chatFormEl.querySelector("button").disabled = !enabled;
}

function setupLocalDataChannel(channel) {
  attachDataChannelEvents(channel, {
    onOpen: () => {
      setStatus("Canal de chat aberto. Pode enviar mensagens.");
      setChatEnabled(true);
    },
    onClose: () => {
      setStatus("Canal de chat fechado.");
      setChatEnabled(false);
    },
    onMessage: (message) =>
      appendMessage(messagesEl, `Remote: ${message}`, "remote"),
    onError: () => setStatus("Erro no canal de dados."),
  });
}

async function handleCreateOffer() {
  try {
    setStatus("Criando oferta WebRTC...");
    setChatEnabled(false);

    peerConnection = createPeerConnection(setStatus);
    dataChannel = peerConnection.createDataChannel("chat");
    setupLocalDataChannel(dataChannel);

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    await waitForIceGatheringComplete(peerConnection);

    offerSdpEl.value = JSON.stringify(peerConnection.localDescription);
    setStatus("Oferta pronta. Copie e envie para quem vai responder.");
  } catch (error) {
    console.error(error);
    setStatus("Falha ao criar oferta.");
  }
}

async function handleApplyAnswer() {
  try {
    if (!peerConnection) {
      setStatus("Crie a oferta antes de aplicar a resposta.");
      return;
    }

    const answerRawInput = answerSdpEl.value.trim();
    if (!answerRawInput) {
      setStatus("Cole o SDP de resposta.");
      return;
    }

    const remoteAnswer = JSON.parse(answerRawInput);

    await peerConnection.setRemoteDescription(remoteAnswer);

    setStatus("Resposta aplicada. Aguardando conexão...");
  } catch (error) {
    console.error(error);
    const reason = error?.message ? ` Motivo: ${error.message}` : "";
    setStatus(`Falha ao aplicar resposta.${reason}`);
  }
}

async function handleCopyOffer() {
  try {
    const text = offerSdpEl.value.trim();
    if (!text) {
      setStatus("Crie a oferta antes de copiar.");
      return;
    }
    await copyToClipboard(text);
    setStatus("Oferta copiada para a area de transferencia.");
  } catch (error) {
    console.error(error);
    setStatus("Nao foi possivel copiar automaticamente.");
  }
}

function handleSendMessage(event) {
  event.preventDefault();

  const message = chatInputEl.value.trim();
  if (!message || !dataChannel || dataChannel.readyState !== "open") {
    return;
  }

  dataChannel.send(message);
  appendMessage(messagesEl, `Voce: ${message}`, "local");
  chatInputEl.value = "";
}

createOfferBtn.addEventListener("click", handleCreateOffer);
copyOfferBtn.addEventListener("click", handleCopyOffer);
applyAnswerBtn.addEventListener("click", handleApplyAnswer);
chatFormEl.addEventListener("submit", handleSendMessage);

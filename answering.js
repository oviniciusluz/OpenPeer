let peerConnection = null;
let dataChannel = null;

const statusEl = document.getElementById("status");
const offerSdpEl = document.getElementById("offer-sdp");
const answerSdpEl = document.getElementById("answer-sdp");
const createAnswerBtn = document.getElementById("create-answer");
const copyAnswerBtn = document.getElementById("copy-answer");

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

function setupDataChannel(channel) {
  dataChannel = channel;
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

async function handleCreateAnswer() {
  try {
    const offerRawInput = offerSdpEl.value;

    if (!offerRawInput) {
      setStatus("Cole primeiro o SDP de oferta.");
      return;
    }

    setStatus("Criando resposta WebRTC...");
    setChatEnabled(false);

    peerConnection = createPeerConnection(setStatus);
    peerConnection.ondatachannel = (event) => {
      setupDataChannel(event.channel);
    };

    const remoteOffer = JSON.parse(offerRawInput);
    await peerConnection.setRemoteDescription(remoteOffer);

    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    await waitForIceGatheringComplete(peerConnection);

    answerSdpEl.value = JSON.stringify(peerConnection.localDescription);

    setStatus("Resposta criada com sucesso!");
  } catch (error) {
    console.error(error);
    const reason = error?.message ? ` Motivo: ${error.message}` : "";
    setStatus(`Falha ao criar resposta.${reason}`);
  }
}

async function handleCopyAnswer() {
  try {
    const text = answerSdpEl.value.trim();
    if (!text) {
      setStatus("Gere a resposta antes de copiar.");
      return;
    }
    await copyToClipboard(text);
    setStatus("Resposta copiada para a area de transferencia.");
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

createAnswerBtn.addEventListener("click", handleCreateAnswer);
copyAnswerBtn.addEventListener("click", handleCopyAnswer);
chatFormEl.addEventListener("submit", handleSendMessage);

async function sendMessage() {
  const input = document.getElementById("user-input");
  const message = input.value;

  if (!message) return;

  const chatBox = document.getElementById("chat-box");

  // tampilkan user message
  chatBox.innerHTML += `<p class="user">${message}</p>`;

  input.value = "";

  // kirim ke backend
  const response = await fetch("http://localhost:3000/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message }),
  });

  const data = await response.json();

  // tampilkan bot reply
  chatBox.innerHTML += `<p class="bot">Mengetik...</p>`;
  chatBox.innerHTML += `<p class="bot">${data.reply}</p>`;
}

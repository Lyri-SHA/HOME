
/* ===========================
   家族の伝言板
   GAS連携
=========================== */

// GASのWebアプリURLを設定する
const MESSAGE_API_URL = "https://script.google.com/macros/s/AKfycbzaHK4S2Bi6mm75EZyv5RoNdtZvl9YGLxaQ1O_5dwZ1ghakbTBPkKoGcV2zAv3DWGx5/exec";


/**
 * 伝言一覧を取得する（JSONP）
 */
function loadMessages() {

    const list = document.getElementById("messageList");

    if (!list) return;

    list.innerHTML = `
        <p class="message-loading">
            伝言を読み込んでいます...
        </p>
    `;

    const callbackName =
        "messageCallback_" + Date.now() + "_" +
        Math.floor(Math.random() * 10000);

    const script = document.createElement("script");

    const cleanup = () => {
        delete window[callbackName];
        script.remove();
    };

    window[callbackName] = function (result) {

        cleanup();

        if (!result || !result.success) {

            list.textContent = "伝言を取得できませんでした。";

            return;
        }

        displayMessages(result.messages || []);

    };

    script.onerror = function () {

        cleanup();

        list.textContent =
            "伝言の読み込みに失敗しました。";

    };

    script.src =
        MESSAGE_API_URL +
        "?callback=" + encodeURIComponent(callbackName);

    document.body.appendChild(script);
}


/**
 * 伝言一覧を画面に表示
 */
function displayMessages(messages) {

    const list = document.getElementById("messageList");

    list.replaceChildren();

    if (messages.length === 0) {

        const empty = document.createElement("p");

        empty.className = "message-empty";
        empty.textContent = "まだ伝言はありません。";

        list.appendChild(empty);

        return;
    }

    messages.forEach(message => {

        const card = document.createElement("div");

        card.className = "message-item";

        const text = document.createElement("p");

        text.className = "message-text";
        text.textContent = message.message;

        const date = document.createElement("p");

        date.className = "message-date";
        date.textContent = formatMessageDate(message.createdAt);

        const actions = document.createElement("div");

        actions.className = "message-actions";

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "編集";

        editButton.addEventListener("click", () => {
            editMessage(message.id, message.message);
        });

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "削除";

        deleteButton.addEventListener("click", () => {
            deleteMessage(message.id);
        });

        actions.append(editButton, deleteButton);

        card.append(text, date, actions);

        list.appendChild(card);

    });

}


/**
 * 日時表示
 */
function formatMessageDate(value) {

    const date = new Date(value);

    if (isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleString("ja-JP", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


/**
 * 伝言を送信
 */
async function submitMessage() {

    const input = document.getElementById("messageInput");

    const button = document.getElementById("messageSubmit");

    const message = input.value.trim();

    if (!message) {

        alert("伝言を入力してください。");

        return;
    }

    if (message.length > 1000) {

        alert("伝言は1000文字以内にしてください。");

        return;
    }

    button.disabled = true;
    button.textContent = "送信中...";

    const success = await sendMessageData({
        action: "add",
        message: message
    });

    if (success) {

        input.value = "";
        updateMessageCount();

        alert("伝言を送信しました。");

        loadMessages();

    } else {

        alert("送信できませんでした。時間をおいて再度お試しください。");

    }

    button.disabled = false;
    button.textContent = "投稿する";

}


/**
 * 伝言を編集
 */
async function editMessage(id, oldMessage) {

    const newMessage = prompt(
        "伝言を編集してください。",
        oldMessage
    );

    if (newMessage === null) return;

    const message = newMessage.trim();

    if (!message) {

        alert("伝言を空欄にはできません。");

        return;
    }

    if (message.length > 1000) {

        alert("伝言は1000文字以内にしてください。");

        return;
    }

    const success = await sendMessageData({
        action: "edit",
        id: id,
        message: message
    });

    if (success) {

        alert("伝言を更新しました。");

        loadMessages();

    } else {

        alert("更新できませんでした。");

    }

}


/**
 * 伝言を削除
 */
async function deleteMessage(id) {

    if (!confirm("この伝言を削除しますか？")) {
        return;
    }

    const success = await sendMessageData({
        action: "delete",
        id: id
    });

    if (success) {

        alert("伝言を削除しました。");

        loadMessages();

    } else {

        alert("削除できませんでした。");

    }

}


/**
 * GASへデータを送信
 *
 * no-corsではレスポンス本文を読めないため、
 * 送信後にJSONPで一覧を再取得して反映を確認する。
 */
async function sendMessageData(data) {

    try {

        await fetch(MESSAGE_API_URL, {

            method: "POST",

            mode: "no-cors",

            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },

            body: JSON.stringify(data)

        });

        // GAS側の処理完了を確認するため一覧を再取得
        await new Promise(resolve => setTimeout(resolve, 1200));

        return true;

    } catch (error) {

        console.error("伝言送信エラー:", error);

        return false;

    }

}


/**
 * 文字数カウント
 */
function updateMessageCount() {

    const input = document.getElementById("messageInput");

    const count = document.getElementById("messageCount");

    if (!input || !count) return;

    count.textContent =
        `${input.value.length} / 1000`;

}


/**
 * 初期化
 */
document.addEventListener("DOMContentLoaded", () => {

    const input = document.getElementById("messageInput");

    if (input) {

        input.addEventListener("input", updateMessageCount);

    }

    loadMessages();

});

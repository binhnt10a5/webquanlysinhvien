import { BASE_URL, getToken, expireSession } from "./api";
export type Contact = { id: number; name: string; role: string; detail: string };
export type Conversation = { peerId: number; name: string; role: string; preview: string; sentAt: string; unread: number; mine: boolean };
export type Snapshot = { me: number; unread: number; conversations: Conversation[] };
export type Message = { id: number; senderId: number; recipientId: number; senderName: string; recipientName: string; content: string; sentAt: string; readAt: string | null };
export type History = { messages: Message[]; hasMore: boolean };
export type ChatChange = { kind: string; peerId: number | null; messageId: number | null };
async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${BASE_URL}/support-chat${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
  });
  if (response.status === 401) { expireSession(); throw new Error("Phiên đăng nhập hết hạn"); }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) throw new Error(payload?.message || `Không thể kết nối hộp thư (${response.status})`);
  return payload.data as T;
}
export const supportChat = {
  inbox: () => request<Snapshot>(""),
  unread: () => request<number>("/unread-count"),
  contacts: () => request<Contact[]>("/contacts"),
  history: (peer: number, before?: number) => request<History>(`/messages/${peer}${before ? `?before=${before}` : ""}`),
  send: (peer: number, content: string) => request<Message>(`/messages/${peer}`, { content }),
  read: (peer: number, through: number) => request<null>(`/messages/${peer}/read`, { through }),
};
export const CHAT_UPDATE = "edulms:support-chat-update";
export const CHAT_CONNECTION = "edulms:support-chat-connection";
let chatConnected = false;
export const isChatConnected = () => chatConnected;
export function setChatConnected(connected: boolean) { chatConnected = connected; window.dispatchEvent(new CustomEvent(CHAT_CONNECTION, {detail: connected})); }
export function signalChatUpdate() { window.dispatchEvent(new Event(CHAT_UPDATE)); }
// Fetch-based SSE keeps bearer token in header (native EventSource cannot do this).
export async function streamChat(signal: AbortSignal, onChange: (c: ChatChange) => void, onConnection: (connected: boolean) => void) {
  while (!signal.aborted) {
    try {
      const token = getToken(); if (!token) return;
      const response = await fetch(`${BASE_URL}/support-chat/events`, { headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" }, cache: "no-store", signal });
      if (response.status === 401) { expireSession(); return; }
      if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) throw new Error("SSE unavailable");
      onConnection(true);
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = "";
      try {
        while (!signal.aborted) {
          const { done, value } = await reader.read(); if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let match: RegExpExecArray | null;
          while ((match = /\r?\n\r?\n/.exec(buffer))) {
            const event = buffer.slice(0, match.index); buffer = buffer.slice(match.index + match[0].length);
            const data = event.split(/\r?\n/).filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart()).join("\n");
            if (data) { try { onChange(JSON.parse(data)); } catch { /* malformed event */ } }
          }
        }
      } finally { reader.releaseLock(); }
    } catch { if (signal.aborted) return; }
    if (signal.aborted) return;
    onConnection(false);
    await new Promise<void>(resolve => setTimeout(resolve, 1500));
  }
}

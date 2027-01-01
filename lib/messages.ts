export interface ChatMessage {
    role: "user" | "assistant";
    content: string;
}

export const MAX_QUESTION_LENGTH = 4000;
const MAX_HISTORY = 20;

/** Returns the recent conversation, or an error message to show the user. */
export function parseMessages(body: unknown): { messages: ChatMessage[] } | { error: string } {
    const messages = (body as { messages?: unknown } | null)?.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
        return { error: "Send at least one message." };
    }

    const valid = messages.every(message =>
        (message?.role === "user" || message?.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim() !== ""
    );
    if (!valid || messages[messages.length - 1].role !== "user") {
        return { error: "Please type a question." };
    }
    if (messages.some(({ role, content }) => role === "user" && content.length > MAX_QUESTION_LENGTH)) {
        return { error: `Please keep questions under ${MAX_QUESTION_LENGTH} characters.` };
    }

    // Long chats keep only their latest messages, starting with a question
    const recent: ChatMessage[] = messages.slice(-MAX_HISTORY);
    return { messages: recent.slice(recent.findIndex(message => message.role === "user")) };
}

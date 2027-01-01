import { expect, it } from "vitest";
import { MAX_QUESTION_LENGTH, parseMessages } from "@/lib/messages";

const user = (content: string) => ({ role: "user", content });
const assistant = (content: string) => ({ role: "assistant", content });

it.each([
    ["no body", null],
    ["no messages", { messages: [] }],
    ["a non-list", { messages: "hi" }],
    ["a blank question", { messages: [user("  ")] }],
    ["an unknown role", { messages: [{ role: "system", content: "x" }] }],
    ["a missing message", { messages: [null] }],
    ["an answer last", { messages: [user("q"), assistant("a")] }],
    ["a very long question", { messages: [user("x".repeat(MAX_QUESTION_LENGTH + 1))] }],
])("rejects %s", (_name, body) => {
    expect(parseMessages(body)).toHaveProperty("error");
});

it("accepts a normal conversation, including long answers", () => {
    const messages = [user("q"), assistant("a".repeat(9000)), user("q2")];
    expect(parseMessages({ messages })).toEqual({ messages });
});

it("keeps only recent messages and starts with a question", () => {
    const messages = Array.from({ length: 41 }, (_, i) => (i % 2 ? assistant(`a${i}`) : user(`q${i}`)));
    const result = parseMessages({ messages }) as { messages: { role: string; content: string }[] };
    expect(result.messages[0]).toEqual(user("q22"));
    expect(result.messages.at(-1)).toEqual(user("q40"));
});

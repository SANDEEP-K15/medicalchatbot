import { ApiError } from "@google/genai";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
    for (const name of ["ENDPOINT", "NAMESPACE", "COLLECTION", "APPLICATION_TOKEN"]) {
        process.env[`ASTRA_DB_${name}`] = "test";
    }
    process.env.GEMINI_API_KEY = "test";
    return { embed: vi.fn(), generate: vi.fn(), find: vi.fn() };
});

vi.mock("@/lib/gemini", () => ({
    CHAT_MODEL: "chat",
    EMBEDDING_MODEL: "embed",
    embedQuestion: mocks.embed,
    genAI: { models: { generateContent: mocks.generate } },
}));
vi.mock("@datastax/astra-db-ts", () => ({
    DataAPIClient: class {
        db = () => ({ collection: async () => ({ find: mocks.find }) });
    },
}));

import { POST } from "@/app/api/chat/route";

const ask = (body: unknown = { messages: [{ role: "user", content: "What is a fever?" }] }) =>
    POST(new Request("http://localhost/api/chat", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.embed.mockResolvedValue([0.1]);
    mocks.find.mockReturnValue({ toArray: async () => [{ text: "Fever is above 38 C" }] });
    mocks.generate.mockResolvedValue({ text: "An answer" });
});

it("answers using the medical context", async () => {
    const response = await ask();
    expect(await response.json()).toEqual({ message: "An answer", success: true });
    const request = mocks.generate.mock.calls[0][0];
    expect(request.config.systemInstruction).toContain("Fever is above 38 C");
    expect(request.contents).toEqual([{ role: "user", parts: [{ text: "What is a fever?" }] }]);
    expect(mocks.find.mock.calls[0][0]).toEqual({ embedding_model: "embed" });
});

it("still answers when search fails", async () => {
    mocks.embed.mockRejectedValue(new Error("down"));
    expect((await ask()).status).toBe(200);
});

it("rejects bad input without calling Gemini", async () => {
    expect((await ask({ messages: [] })).status).toBe(400);
    expect(mocks.generate).not.toHaveBeenCalled();
});

it.each([[429, 429], [503, 502], [404, 502]])("turns a Gemini %i error into %i", async (from, to) => {
    mocks.generate.mockRejectedValue(new ApiError({ status: from, message: "secret detail" }));
    const response = await ask();
    expect(response.status).toBe(to);
    expect((await response.json()).error).not.toContain("secret detail");
});

it("reports an empty answer as an error", async () => {
    mocks.generate.mockResolvedValue({ text: undefined });
    expect((await ask()).status).toBe(500);
});

import { ApiError } from "@google/genai";

/** Turns a failure into a safe message for the user. Details stay in the server log. */
export function describeError(error: unknown): { message: string; status: number } {
    if (error instanceof ApiError) {
        if (error.status === 429) {
            return { message: "MEDIC is getting too many questions right now. Please try again in a minute.", status: 429 };
        }
        return { message: "The AI service is unavailable right now. Please try again later.", status: 502 };
    }
    return { message: "Something went wrong. Please try again.", status: 500 };
}

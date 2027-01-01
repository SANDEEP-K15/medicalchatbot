import { config } from "dotenv";

// Same files Next.js reads, so the app and the seed script share one setup
config({ path: [".env.local", ".env"] });

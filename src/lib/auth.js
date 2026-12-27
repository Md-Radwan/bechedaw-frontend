import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";

const baseURL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
const dbName = process.env.MONGODB_DB_NAME || "bechedaw";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is missing. Copy web/.env.example to web/.env and fill it in.");
}

const client = new MongoClient(process.env.MONGODB_URI);
const db = client.db(dbName);

function assertPasswordPolicy(password, path) {
  if (typeof password !== "string") return;
  if (password.length < 6) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must be at least 6 characters long.",
    });
  }
  if (password.length > 128) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must be at most 128 characters long.",
    });
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must include at least one uppercase and one lowercase letter.",
    });
  }
  if (path === "/sign-up/email" && !/[0-9]/.test(password)) {
    // Keep the hard requirement aligned with the assignment (upper + lower + 6 chars);
    // a digit is only recommended in the UI.
  }
}

export const auth = betterAuth({
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client }),
  trustedOrigins: [baseURL],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: true,
      },
      sellerStatus: {
        type: "string",
        required: false,
        input: false,
      },
      phone: {
        type: "string",
        required: false,
        input: false,
      },
      address: {
        type: "string",
        required: false,
        input: false,
      },
      businessName: {
        type: "string",
        required: false,
        input: false,
      },
      businessDescription: {
        type: "string",
        required: false,
        input: false,
      },
      isBanned: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },
  socialProviders:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            // Social sign-ups always start as buyers; they can apply to sell later.
            mapProfileToUser: () => ({ role: "user" }),
          },
        }
      : {},
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const body = ctx.body || {};
        assertPasswordPolicy(body.password, ctx.path);
        if (body.role !== undefined && !["user", "seller"].includes(body.role)) {
          throw new APIError("BAD_REQUEST", {
            message: "Please choose whether you want to buy or sell on Bechedaw.",
          });
        }
        return;
      }
      if (ctx.path === "/change-password" && ctx.body?.newPassword) {
        assertPasswordPolicy(ctx.body.newPassword, ctx.path);
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        // Roles/privileges are assigned here, never trusted from client input.
        before: async (user) => {
          const requested = user.role;
          const role = requested === "seller" ? "seller" : "user";
          return {
            data: {
              ...user,
              role,
              sellerStatus: role === "seller" ? "pending" : null,
              isBanned: false,
              email: typeof user.email === "string" ? user.email.toLowerCase() : user.email,
            },
          };
        },
      },
    },
    session: {
      create: {
        // Banned accounts cannot obtain new sessions.
        before: async (session) => {
          const { ObjectId } = await import("mongodb");
          let userId = session.userId;
          try {
            userId = new ObjectId(String(session.userId));
          } catch {
            /* keep original */
          }
          const user = await db.collection("user").findOne({ _id: userId });
          if (user?.isBanned) {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been suspended. Please contact Bechedaw support.",
            });
          }
          return { data: session };
        },
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh once per day
  },
  plugins: [
    jwt({
      jwt: {
        expirationTime: "7d",
        issuer: baseURL,
        audience: baseURL,
      },
    }),
  ],
});

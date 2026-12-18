import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import Stripe from "stripe";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import { promisify } from "util";
import { createHash, createHmac, randomInt, timingSafeEqual } from "crypto";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { getFirestore as getAdminFirestore, Timestamp } from "firebase-admin/firestore";
const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);

dotenv.config();

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const HMR_PORT = process.env.HMR_PORT ? Number(process.env.HMR_PORT) : 24679;
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "gen-lang-client-0939365739";
const FIRESTORE_DATABASE_ID = process.env.FIRESTORE_DATABASE_ID || "ai-studio-9d9ce03b-03b7-4615-82c5-8c06c8b94fc5";
const ADMIN_EMAIL = "krishnakadayat112@gmail.com";
const PASSWORD_RESET_TTL_MS = 10 * 60 * 1000;
const PASSWORD_RESET_COOLDOWN_MS = 60 * 1000;
const PASSWORD_RESET_WINDOW_MS = 60 * 60 * 1000;
const PASSWORD_RESET_MAX_REQUESTS = 3;
const PASSWORD_RESET_MAX_ATTEMPTS = 5;

function getPasswordResetSecret(): string {
  const secret = process.env.PASSWORD_RESET_HMAC_SECRET;
  if (!secret || secret.length < 32) {
    throw new ApiError(503, "Student password reset is not configured. Set PASSWORD_RESET_HMAC_SECRET to a secret of at least 32 characters.");
  }
  return secret;
}

function getFirebaseAdminServices() {
  const serviceAccountJson = process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT;
  const appName = "student-password-reset";
  const firebaseApp = getApps().find((candidate) => candidate.name === appName) || initializeApp({
    credential: serviceAccountJson ? cert(JSON.parse(serviceAccountJson)) : applicationDefault(),
    projectId: FIREBASE_PROJECT_ID,
  }, appName);
  return {
    auth: getAdminAuth(firebaseApp),
    firestore: getAdminFirestore(firebaseApp, FIRESTORE_DATABASE_ID),
  };
}

function getPasswordResetEmailConfig(): { apiKey: string; from: string } {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) {
    throw new ApiError(503, "Student password reset is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.");
  }
  return { apiKey, from };
}

function passwordResetEmailKey(email: string, secret: string): string {
  return createHmac("sha256", secret).update(email).digest("hex");
}

function passwordResetCodeHash(email: string, uid: string, code: string, secret: string): string {
  return createHmac("sha256", secret).update(`${email}\0${uid}\0${code}`).digest("hex");
}

async function sendPasswordResetCode(email: string, code: string): Promise<void> {
  const { apiKey, from } = getPasswordResetEmailConfig();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your Krishna Academy password reset code",
      text: `Your password reset code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
      html: `<p>Your Krishna Academy password reset code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. If you did not request this, you can ignore this email.</p>`,
    }),
  });
  if (!response.ok) {
    const details = await response.text();
    console.error("Resend password reset email failed:", response.status, details.slice(0, 500));
    throw new ApiError(502, "Could not send the verification code. Please try again later.");
  }
}

function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new ApiError(503, "Course checkout is not configured. Set STRIPE_SECRET_KEY on the server.");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

async function verifyFirebaseToken(token: string): Promise<{ uid: string; email: string; emailVerified: boolean }> {
  let apiKey = process.env.FIREBASE_API_KEY;
  if (!apiKey) {
    try {
      const configPath = path.join(process.cwd(), "firebase-applet-config.json");
      const config = JSON.parse(fs.readFileSync(configPath, "utf8")) as { apiKey?: string };
      apiKey = config.apiKey;
    } catch (error) {
      console.error("Could not load Firebase Web API key from applet configuration:", error);
    }
  }
  if (!apiKey) {
    throw new ApiError(503, "Student authentication is not configured. Set FIREBASE_API_KEY or provide firebase-applet-config.json.");
  }

  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: token }),
  });
  if (!response.ok) {
    if (response.status === 400 || response.status === 401) {
      throw new ApiError(401, "Your session is invalid or expired. Please sign in again.");
    }
    throw new ApiError(502, "Could not verify the student session with Firebase.");
  }

  const result = await response.json() as { users?: Array<{ localId: string; email?: string; emailVerified?: boolean }> };
  const account = result.users?.[0];
  if (!account?.localId || !account.email) {
    throw new ApiError(401, "A valid student account is required.");
  }
  return { uid: account.localId, email: account.email, emailVerified: Boolean(account.emailVerified) };
}

function getBearerToken(req: express.Request): string {
  const authorization = req.header("Authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new ApiError(401, "Sign in to continue.");
  return match[1];
}

async function verifyAdminRequest(req: express.Request): Promise<void> {
  const account = await verifyFirebaseToken(getBearerToken(req));
  if (!account.emailVerified || account.email.toLowerCase() !== ADMIN_EMAIL) {
    throw new ApiError(403, "Verified administrator access is required.");
  }
}

function respondWithApiError(res: express.Response, error: unknown, fallback: string): void {
  if (error instanceof ApiError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  console.error(fallback, error);
  res.status(500).json({ error: fallback });
}

app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    res.status(503).send("Stripe webhook is not configured.");
    return;
  }

  let event: Stripe.Event;
  try {
    const signature = req.header("stripe-signature");
    if (!signature) throw new Error("Missing Stripe signature.");
    event = getStripe().webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (error) {
    res.status(400).send(`Invalid Stripe webhook: ${error instanceof Error ? error.message : "signature verification failed"}`);
    return;
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    const uid = session.metadata?.firebaseUid;
    const courseId = session.metadata?.courseId;
    if (session.payment_status !== "paid" || !uid || !courseId) {
      res.status(400).send("Paid checkout session is missing required enrollment data.");
      return;
    }
    try {
      await recordEnrollment(uid, courseId, session.id);
    } catch (error) {
      console.error("Could not save paid course enrollment:", error);
      res.status(500).send("Could not save course enrollment.");
      return;
    }
  }
  res.json({ received: true });
});

app.use(express.json());

app.post("/api/auth/student-password-reset/request", async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    if (!isValidEmail(rawEmail)) {
      res.status(400).json({ error: "Enter a valid email address." });
      return;
    }

    getPasswordResetEmailConfig();
    const email = rawEmail.toLowerCase();
    const secret = getPasswordResetSecret();
    const { auth, firestore } = getFirebaseAdminServices();
    let account = null;
    try {
      const user = await auth.getUserByEmail(email);
      if (
        user.email?.toLowerCase() !== ADMIN_EMAIL &&
        !user.disabled &&
        user.providerData.some((provider) => provider.providerId === "password")
      ) {
        account = user;
      }
    } catch (error) {
      if ((error as { code?: string }).code !== "auth/user-not-found") {
        throw error;
      }
    }

    const now = Date.now();
    const emailKey = passwordResetEmailKey(email, secret);
    const challengeRef = firestore.collection("studentPasswordResetChallenges").doc(emailKey);
    const code = account ? String(randomInt(100000, 1000000)) : null;
    const codeHash = account && code
      ? passwordResetCodeHash(email, account.uid, code, secret)
      : null;

    const canSend = await firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(challengeRef);
      const previous = snapshot.data();
      const lastRequestedAt = previous?.lastRequestedAt?.toMillis?.() || 0;
      if (now - lastRequestedAt < PASSWORD_RESET_COOLDOWN_MS) {
        return false;
      }

      const previousWindowStart = previous?.requestWindowStartedAt?.toMillis?.() || 0;
      const windowStartedAt = now - previousWindowStart < PASSWORD_RESET_WINDOW_MS
        ? previousWindowStart
        : now;
      const requestCount = windowStartedAt === previousWindowStart
        ? Number(previous?.requestCount || 0)
        : 0;
      if (requestCount >= PASSWORD_RESET_MAX_REQUESTS) {
        return false;
      }

      transaction.set(challengeRef, {
        uid: account?.uid || null,
        codeHash,
        expiresAt: Timestamp.fromMillis(now + PASSWORD_RESET_TTL_MS),
        attempts: 0,
        lastRequestedAt: Timestamp.fromMillis(now),
        requestWindowStartedAt: Timestamp.fromMillis(windowStartedAt),
        requestCount: requestCount + 1,
      });
      return true;
    });

    if (canSend && account && code) {
      try {
        await sendPasswordResetCode(email, code);
      } catch (error) {
        try {
          await challengeRef.update({
            uid: null,
            codeHash: null,
            expiresAt: Timestamp.fromMillis(Date.now()),
          });
        } catch (cleanupError) {
          console.error("Could not invalidate an unsent student password reset code:", cleanupError);
        }
        throw error;
      }
    }

    res.status(202).json({
      message: "If a student account exists for that email, a verification code has been sent.",
    });
  } catch (error) {
    respondWithApiError(res, error, "Could not start the student password reset.");
  }
});

app.post("/api/auth/student-password-reset/verify", async (req, res) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!isValidEmail(email) || !/^\d{6}$/.test(code) || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: "Enter a valid email, six-digit code, and password with at least 6 characters." });
      return;
    }

    const secret = getPasswordResetSecret();
    const { auth, firestore } = getFirebaseAdminServices();
    const emailKey = passwordResetEmailKey(email, secret);
    const challengeRef = firestore.collection("studentPasswordResetChallenges").doc(emailKey);
    const now = Date.now();

    const result = await firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(challengeRef);
      const challenge = snapshot.data();
      const expiresAt = challenge?.expiresAt?.toMillis?.() || 0;
      const uid = challenge?.uid;
      const storedHash = challenge?.codeHash;
      const attempts = Number(challenge?.attempts || 0);

      if (!uid || !storedHash || expiresAt <= now || attempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
        if (snapshot.exists) transaction.delete(challengeRef);
        return { valid: false, uid: "" };
      }

      const expectedHash = passwordResetCodeHash(email, uid, code, secret);
      const storedHashBuffer = Buffer.from(storedHash, "hex");
      const expectedHashBuffer = Buffer.from(expectedHash, "hex");
      if (
        storedHashBuffer.length !== expectedHashBuffer.length ||
        !/^[a-f0-9]{64}$/i.test(storedHash) ||
        !timingSafeEqual(storedHashBuffer, expectedHashBuffer)
      ) {
        if (attempts + 1 >= PASSWORD_RESET_MAX_ATTEMPTS) {
          transaction.delete(challengeRef);
        } else {
          transaction.update(challengeRef, { attempts: attempts + 1 });
        }
        return { valid: false, uid: "" };
      }

      transaction.delete(challengeRef);
      return { valid: true, uid };
    });

    if (!result.valid) {
      res.status(400).json({ error: "The code is invalid or expired. Request a new code and try again." });
      return;
    }

    await auth.updateUser(result.uid, { password });
    res.json({ message: "Your password has been reset. You can now sign in." });
  } catch (error) {
    respondWithApiError(res, error, "Could not reset the student password.");
  }
});

// Initialize server-side Gemini API client lazy-loaded
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Gemini features will be inactive.");
      throw new Error("GEMINI_API_KEY is required for smart AI features.");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// Public GitHub profile and recent activity for username krishnakadayat1
app.get("/api/github", async (_req, res) => {
  const username = "krishnakadayat1";

  try {
    const headers = {
      "User-Agent": "portfolio-platform-app",
      "Accept": "application/vnd.github+json"
    };
    const [profileRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, { headers }),
      fetch(`https://api.github.com/users/${username}/events?per_page=100`, { headers })
    ]);

    if (!profileRes.ok || !eventsRes.ok) {
      const failedResponse = !profileRes.ok ? profileRes : eventsRes;
      throw new Error(`GitHub API request failed with status ${failedResponse.status}`);
    }

    const profile = await profileRes.json() as {
      login: string;
      name: string | null;
      avatar_url: string;
      bio: string | null;
      public_repos: number;
      followers: number;
      following: number;
      html_url: string;
    };
    const events = await eventsRes.json() as Array<{
      type: string;
      created_at: string;
      payload?: { commits?: unknown[] };
    }>;

    const now = new Date();
    const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const dailyCommits = Array.from({ length: 7 }, (_, index) => {
      const start = startOfToday - (6 - index) * 24 * 60 * 60 * 1000;
      const end = start + 24 * 60 * 60 * 1000;
      return events.reduce((count, event) => {
        const eventTime = Date.parse(event.created_at);
        if (event.type !== "PushEvent" || eventTime < start || eventTime >= end) return count;
        return count + (event.payload?.commits?.length ?? 0);
      }, 0);
    });

    res.set("Cache-Control", "public, max-age=300");
    res.json({
      profile: {
        login: profile.login,
        name: profile.name || profile.login,
        avatar_url: profile.avatar_url,
        bio: profile.bio,
        public_repos: profile.public_repos,
        followers: profile.followers,
        following: profile.following,
        html_url: profile.html_url
      },
      activity: {
        commitsLast7Days: dailyCommits.reduce((total, count) => total + count, 0),
        dailyCommits,
        latestEventAt: events[0]?.created_at ?? null
      }
    });
  } catch (error) {
    console.error("GitHub activity request failed:", error);
    res.status(502).json({ error: "GitHub activity is temporarily unavailable." });
  }
});

// Gemini endpoint: Generates project descriptions or blog posts content
app.post("/api/gemini/generate", async (req, res) => {
  const { type, prompt, context } = req.body;
  if (!prompt) {
    res.status(400).json({ error: "Prompt is required." });
    return;
  }

  try {
    const ai = getGeminiClient();
    
    let fullPrompt = "";
    if (type === "blog") {
      fullPrompt = `You are a professional technical content writer and architect named Krishna Kadayat.
Generate an engaging, educational markdown-formatted blog body targeting web developers.
Title or Theme: ${prompt}
Context: ${context || "Web development, React, full-stack architectures"}
Guidelines: 
- Structure it cleanly with headings (##, ###).
- Provide high-quality explanations and real, runnable-looking code examples in TypeScript or JavaScript.
- Write with a human, enthusiastic, and educational tone. Just print the markdown block; do not include secondary conversational explanations.`;
    } else {
      fullPrompt = `You are an expert developer building an elegant portfolio.
Write a concise, professional, action-oriented, 2-3 sentence project description.
Project Title: ${prompt}
Technologies: ${context || "React, TypeScript"}
Highlight: Focus on technical challenge resolved, clean UI performance, and user value.`;
    }

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: fullPrompt
    });

    res.json({ text: result.text || "" });
  } catch (error: any) {
    console.error("Gemini Generation Error:", error);
    res.status(500).json({ 
      error: error.message || "Failed to generate contents using Gemini AI.",
      text: "*(AI Offline fallback)* Building elegant interactive codebases requires solid routing, proper backend middleware, and clean interfaces." 
    });
  }
});

// Gemini endpoint: Summarizes a list of messages or provides dashboard coaching tips
app.post("/api/gemini/summarize", async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "Messages array is required." });
    return;
  }

  try {
    const ai = getGeminiClient();
    const formattedMsgs = messages.map(m => `From: ${m.name} (${m.email})\nSubject: ${m.subject}\nContent: ${m.message}`).join("\n---\n");
    
    const prompt = `You are Krishna Kadayat's intelligent digital portfolio analyst assistant.
Analyze these message inquiries from visitors and clients. Provide:
1. A brief 2-3 sentence synthesized report summarizing the overall intent and types of clients reaching out.
2. The Top 3 actionable suggestions for responding or immediate next steps (e.g. which project to highlight or schedule followups).

Messages:
${formattedMsgs || "(No messages yet)"}`;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt
    });

    res.json({ analysis: result.text || "" });
  } catch (error: any) {
    console.error("Gemini Summarize Error:", error);
    res.status(500).json({ 
      error: error.message || "Failed to perform AI analysis.",
      analysis: "Keep writing high-quality developer posts! Your visitors are predominantly interested in React 19 updates, Firestore database scaling, and real-time dashboard systems." 
    });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          port: HMR_PORT,
        },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running beautifully on http://0.0.0.0:${PORT}`);
  });
}

// --- Simple JSON-backed Projects CRUD API (file: data/projects.json) ---
const DATA_DIR = path.join(process.cwd(), "data");
const PROJECTS_FILE = path.join(DATA_DIR, "projects.json");
const ENROLLMENTS_FILE = path.join(DATA_DIR, "enrollments.json");

async function ensureDataFile(): Promise<void> {
  try {
    await readFile(PROJECTS_FILE, "utf8");
  } catch (err) {
    // create data directory and seed empty array
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      await writeFile(PROJECTS_FILE, JSON.stringify([]), "utf8");
    } catch (e) {
      console.error("Failed creating data store:", e);
    }
  }
}

async function readProjects(): Promise<any[]> {
  await ensureDataFile();
  const raw = await readFile(PROJECTS_FILE, "utf8");
  try {
    return JSON.parse(raw || "[]");
  } catch (e) {
    return [];
  }
}

async function writeProjects(items: any[]): Promise<void> {
  await writeFile(PROJECTS_FILE, JSON.stringify(items, null, 2), "utf8");
}

app.get("/api/projects", async (req, res) => {
  try {
    const items = await readProjects();
    res.json(items.reverse());
  } catch (err) {
    console.error("Failed reading projects store:", err);
    res.status(500).json({ error: "Failed reading projects" });
  }
});

app.post("/api/projects", async (req, res) => {
  try {
    const payload = req.body;
    const items = await readProjects();
    const id = String(Date.now());
    const createdAt = new Date();
    const newItem = { id, ...payload, createdAt };
    items.push(newItem);
    await writeProjects(items);
    res.status(201).json(newItem);
  } catch (err) {
    console.error("Failed creating project:", err);
    res.status(500).json({ error: "Failed creating project" });
  }
});

app.put("/api/projects/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body;
    const items = await readProjects();
    const idx = items.findIndex(p => String(p.id) === String(id));
    if (idx === -1) return res.status(404).json({ error: "Not found" });
    items[idx] = { ...items[idx], ...payload };
    await writeProjects(items);
    res.json(items[idx]);
  } catch (err) {
    console.error("Failed updating project:", err);
    res.status(500).json({ error: "Failed updating project" });
  }
});

app.delete("/api/projects/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const items = await readProjects();
    const filtered = items.filter(p => String(p.id) !== String(id));
    await writeProjects(filtered);
    res.status(204).end();
  } catch (err) {
    console.error("Failed deleting project:", err);
    res.status(500).json({ error: "Failed deleting project" });
  }
});

// --- Course CMS API (MySQL/Prisma with a local JSON fallback) ---
const COURSES_FILE = path.join(DATA_DIR, "courses.json");
const COURSE_NOTES_DIR = path.join(DATA_DIR, "course-notes");

function getCourseNotesPath(courseId: string): string {
  const fileName = createHash("sha256").update(courseId).digest("hex");
  return path.join(COURSE_NOTES_DIR, `${fileName}.pdf`);
}

async function ensureCoursesFile(): Promise<void> {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  try {
    await readFile(COURSES_FILE, "utf8");
  } catch {
    await writeFile(COURSES_FILE, "[]", "utf8");
  }
}

async function readCourses(): Promise<any[]> {
  await ensureCoursesFile();
  return JSON.parse(await readFile(COURSES_FILE, "utf8"));
}

async function writeCourses(items: any[]): Promise<void> {
  await ensureCoursesFile();
  await writeFile(COURSES_FILE, JSON.stringify(items, null, 2), "utf8");
}

interface EnrollmentRecord {
  uid: string;
  courseId: string;
  sessionId: string;
  enrolledAt: string;
}

async function readEnrollments(): Promise<EnrollmentRecord[]> {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  try {
    await readFile(ENROLLMENTS_FILE, "utf8");
  } catch {
    await writeFile(ENROLLMENTS_FILE, "[]", "utf8");
  }
  return JSON.parse(await readFile(ENROLLMENTS_FILE, "utf8")) as EnrollmentRecord[];
}

async function recordEnrollment(uid: string, courseId: string, sessionId: string): Promise<void> {
  const enrollments = await readEnrollments();
  if (enrollments.some((item) => item.uid === uid && item.courseId === courseId)) return;
  enrollments.push({ uid, courseId, sessionId, enrolledAt: new Date().toISOString() });
  await writeFile(ENROLLMENTS_FILE, JSON.stringify(enrollments, null, 2), "utf8");
}

function validateCourse(payload: any, partial = false) {
  const errors: string[] = [];
  if (!partial || payload.title !== undefined) {
    if (typeof payload.title !== "string" || payload.title.trim().length < 3) errors.push("Title must be at least 3 characters.");
  }
  if (!partial || payload.description !== undefined) {
    if (typeof payload.description !== "string" || payload.description.trim().length < 20) errors.push("Description must be at least 20 characters.");
  }
  if (!partial || payload.price !== undefined) {
    const price = Number(payload.price);
    if (!Number.isFinite(price) || price < 0) errors.push("Price must be zero or greater.");
  }
  if (!partial || payload.durationHours !== undefined) {
    const duration = Number(payload.durationHours);
    if (!Number.isFinite(duration) || duration < 0) errors.push("Duration must be zero or greater.");
  }
  if (!partial || payload.level !== undefined) {
    if (!["Beginner", "Intermediate", "Advanced"].includes(payload.level)) errors.push("Level is invalid.");
  }
  if (errors.length) {
    const err = new Error(errors.join(" "));
  }
  return errors;
}

app.get("/api/courses", async (_req, res) => {
  try {
    const items = await readCourses();
    res.json(items.reverse());
  } catch (error) {
    console.error("Failed reading course store:", error);
    res.status(500).json({ error: "Could not load courses." });
  }
});

app.post("/api/courses", async (req, res) => {
  const errors = validateCourse(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });

  try {
    const items = await readCourses();
    const title = String(req.body.title).trim();
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (items.some((item) => item.slug === slug)) {
      return res.status(409).json({ error: "A course with this title already exists." });
    }
    const course = {
      id: `course-${Date.now()}`,
      title,
      slug,
      description: String(req.body.description).trim(),
      coverImage: String(req.body.coverImage || ""),
      price: Number(req.body.price),
      currency: String(req.body.currency || "usd").toLowerCase(),
      category: String(req.body.category || "General").trim(),
      level: req.body.level,
      durationHours: Number(req.body.durationHours || 0),
      featured: Boolean(req.body.featured),
      published: Boolean(req.body.published),
      stripePriceId: String(req.body.stripePriceId || ""),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    items.push(course);
    await writeCourses(items);
    res.status(201).json(course);
  } catch (error) {
    console.error("Failed creating course:", error);
    res.status(500).json({ error: "Could not create the course." });
  }
});

app.put("/api/courses/:id", async (req, res) => {
  const errors = validateCourse(req.body, true);
  if (errors.length) return res.status(400).json({ error: errors.join(" ") });

  try {
    const items = await readCourses();
    const index = items.findIndex((item) => String(item.id) === String(req.params.id));
    if (index === -1) return res.status(404).json({ error: "Course not found." });
    const updated = { ...items[index], ...req.body, updatedAt: new Date().toISOString() };
    if (typeof updated.price === "string") updated.price = Number(updated.price);
    if (typeof updated.durationHours === "string") updated.durationHours = Number(updated.durationHours);
    items[index] = updated;
    await writeCourses(items);
    res.json(updated);
  } catch (error) {
    console.error("Failed updating course:", error);
    res.status(500).json({ error: "Could not update the course." });
  }
});

app.delete("/api/courses/:id", async (req, res) => {
  try {
    const items = await readCourses();
    const filtered = items.filter((item) => String(item.id) !== String(req.params.id));
    if (filtered.length === items.length) return res.status(404).json({ error: "Course not found." });
    await writeCourses(filtered);
    res.status(204).end();
  } catch (error) {
    console.error("Failed deleting course:", error);
    res.status(500).json({ error: "Could not delete the course." });
  }
});

app.post(
  "/api/courses/:id/notes",
  (req, res, next) => {
    verifyAdminRequest(req)
      .then(() => next())
      .catch((error) => respondWithApiError(res, error, "Could not authorize the course note upload."));
  },
  express.raw({ type: "application/pdf", limit: "20mb" }),
  async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: "Select a PDF course note to upload." });
      }
      if (!req.body.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
        return res.status(400).json({ error: "The uploaded file is not a valid PDF." });
      }

      const items = await readCourses();
      const course = items.find((item) => String(item.id) === String(req.params.id));
      if (!course) return res.status(404).json({ error: "Course not found." });

      await fs.promises.mkdir(COURSE_NOTES_DIR, { recursive: true });
      await fs.promises.writeFile(getCourseNotesPath(String(course.id)), req.body);
      course.notesAvailable = true;
      course.updatedAt = new Date().toISOString();
      await writeCourses(items);
      res.json({ notesAvailable: true });
    } catch (error) {
      respondWithApiError(res, error, "Could not upload the course note.");
    }
  },
);

app.get("/api/courses/:id/notes", async (req, res) => {
  try {
    const account = await verifyFirebaseToken(getBearerToken(req));
    const items = await readCourses();
    const course = items.find((item) => String(item.id) === String(req.params.id));
    if (!course || !course.notesAvailable) {
      return res.status(404).json({ error: "Course notes were not found." });
    }

    const isAdmin = account.emailVerified && account.email.toLowerCase() === ADMIN_EMAIL;
    if (!isAdmin) {
      const enrollments = await readEnrollments();
      const isEnrolled = enrollments.some(
        (item) => item.uid === account.uid && item.courseId === String(course.id),
      );
      if (!isEnrolled) {
        return res.status(403).json({ error: "Enroll in this course to access its notes." });
      }
    }

    const notes = await fs.promises.readFile(getCourseNotesPath(String(course.id)));
    res
      .type("application/pdf")
      .attachment(`${course.slug || "course"}-notes.pdf`)
      .send(notes);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
      return res.status(404).json({ error: "Course notes were not found." });
    }
    respondWithApiError(res, error, "Could not load the course note.");
  }
});

app.get("/api/student/enrollments", async (req, res) => {
  try {
    const account = await verifyFirebaseToken(getBearerToken(req));
    const [enrollments, courses] = await Promise.all([readEnrollments(), readCourses()]);
    const studentCourses = enrollments
      .filter((item) => item.uid === account.uid)
      .map((item) => {
        const course = courses.find((candidate) => String(candidate.id) === item.courseId);
        return course ? { course, enrolledAt: item.enrolledAt } : null;
      })
      .filter((item): item is { course: any; enrolledAt: string } => item !== null);
    res.json(studentCourses);
  } catch (error) {
    respondWithApiError(res, error, "Could not load student enrollments.");
  }
});

app.post("/api/student/enrollments", async (req, res) => {
  try {
    const account = await verifyFirebaseToken(getBearerToken(req));
    const courseId = typeof req.body.courseId === "string" ? req.body.courseId : "";
    if (!courseId) throw new ApiError(400, "A course ID is required.");

    const courses = await readCourses();
    const course = courses.find((item) => String(item.id) === courseId && item.published);
    if (!course) throw new ApiError(404, "This published course could not be found.");
    if (Number(course.price) !== 0) throw new ApiError(400, "Paid courses must be purchased through secure checkout.");

    await recordEnrollment(account.uid, courseId, `free:${account.uid}:${courseId}`);
    res.status(201).json({ enrolled: true });
  } catch (error) {
    respondWithApiError(res, error, "Could not enroll in the free course.");
  }
});

app.post("/api/checkout/session", async (req, res) => {
  try {
    const account = await verifyFirebaseToken(getBearerToken(req));
    const courseId = typeof req.body.courseId === "string" ? req.body.courseId : "";
    if (!courseId) throw new ApiError(400, "A course ID is required.");

    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      throw new ApiError(503, "Course checkout is not fully configured. Set STRIPE_WEBHOOK_SECRET on the server.");
    }

    const courses = await readCourses();
    const course = courses.find((item) => String(item.id) === courseId && item.published);
    if (!course) throw new ApiError(404, "This published course could not be found.");
    if (Number(course.price) <= 0) throw new ApiError(400, "Free courses do not require checkout.");
    if (!course.stripePriceId) {
      throw new ApiError(400, "Checkout is not available for this course yet. Ask the course administrator to configure its Stripe Price ID.");
    }

    const stripe = getStripe();
    const appUrl = (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: course.stripePriceId, quantity: 1 }],
      customer_email: account.email,
      success_url: `${appUrl}/#/account?checkout=success`,
      cancel_url: `${appUrl}/#/courses?checkout=cancelled`,
      metadata: { firebaseUid: account.uid, courseId },
    });
    if (!session.url) throw new ApiError(502, "Stripe did not return a checkout link.");
    res.json({ url: session.url });
  } catch (error) {
    respondWithApiError(res, error, "Could not start course checkout.");
  }
});

startServer();


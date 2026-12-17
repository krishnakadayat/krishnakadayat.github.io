

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.


## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in 
3. Run the app:
   `npm run dev`

## Student password reset codes

The student sign-in page can reset passwords with a one-time email code. Configure
these server-side environment variables before using the flow:

- `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for Resend; the sender address must be verified.
- `FIREBASE_ADMIN_SERVICE_ACCOUNT` with the Firebase service-account JSON, or application
  default credentials on the server. The service account needs Firebase Authentication
  user-management access and access to the configured Firestore database.
- `PASSWORD_RESET_HMAC_SECRET` with a random secret of at least 32 characters.
- `FIREBASE_PROJECT_ID` and `FIRESTORE_DATABASE_ID` if the defaults for this project
  do not apply.

Keep all server credentials in local environment files or deployment secrets, never in
the browser bundle or source control. Reset codes expire after 10 minutes, can be
attempted up to five times, and are limited to three sends per email per hour.

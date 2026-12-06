# Coverage Ledger

## Cross-system inventory

- API route groups: `/ping`, `/health`, `/api/auth/*`, `/api/pro/*`, `/api/photo/*`, `/api/contact/*`, `/api/email/*`, `/api/media/*`, `/api/whatsapp/*`, `/api/settings/*`, `/sitemap.xml`, `/robots.txt`.
- Frontend API calls: auth status/me/logout/refresh/avatar; pro/photo content; contact create; settings; media list/upload/delete; email test; WhatsApp status/connect/pairing/disconnect/test.
- Environment variables: `NODE_ENV`, `PORT`, `MONGODB_URI`, `REDIS_URL`, `SERVER_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES`, `JWT_REFRESH_EXPIRES`, `JWT_ISSUER`, `JWT_AUDIENCE`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `ADMIN_EMAIL`, `ADMIN_EMAILS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_TO`, `YOUR_WHATSAPP_JID`, `PRO_CLIENT_URL`, `PHOTO_CLIENT_URL`, `ADMIN_CLIENT_URL`, and frontend `VITE_API_URL`, `VITE_PRO_URL`, `VITE_PHOTO_URL`.
- External services: MongoDB, Redis, Google OAuth, Cloudinary, Resend, Baileys/WhatsApp, Google Fonts, YouTube/Vimeo embeds, Vercel, and Render.
- Third-party scripts/packages: reviewed through package manifests, lockfile audit, React/Vite, TanStack Query, Axios, Three.js/R3F, GSAP/Lenis, Framer Motion, PDF.js, Mongoose, Passport, JWT, Helmet, CORS, Express, Redis, Cloudinary, Baileys, Resend, and Zod.

| file | reviewed | findings |
|---|---|---|
| `.github/dependabot.yml` | Y |  |
| `.github/instructions/postman-collections-post-response.instructions.md` | Y |  |
| `.github/instructions/postman-collections-pre-request.instructions.md` | Y |  |
| `.github/instructions/postman-folder-post-response.instructions.md` | Y |  |
| `.github/instructions/postman-folder-pre-request.instructions.md` | Y |  |
| `.github/instructions/postman-http-request-post-response.instructions.md` | Y |  |
| `.github/instructions/postman-http-request-pre-request.instructions.md` | Y |  |
| `.github/workflows/ci.yml` | Y |  |
| `.gitignore` | Y |  |
| `README.md` | Y |  |
| `admin-panel/index.html` | Y |  |
| `admin-panel/package.json` | Y |  |
| `admin-panel/src/App.jsx` | Y |  |
| `admin-panel/src/api.js` | Y |  |
| `admin-panel/src/components/ConfirmDialog.jsx` | Y |  |
| `admin-panel/src/components/ContentEditor.jsx` | Y |  |
| `admin-panel/src/components/DropUpload.jsx` | Y |  |
| `admin-panel/src/components/EmailDeliveryTest.jsx` | Y |  |
| `admin-panel/src/components/WhatsAppConnection.jsx` | Y |  |
| `admin-panel/src/main.jsx` | Y |  |
| `admin-panel/src/pages/Contacts.jsx` | Y |  |
| `admin-panel/src/pages/Dashboard.jsx` | Y |  |
| `admin-panel/src/pages/Login.jsx` | Y |  |
| `admin-panel/src/pages/MediaLibrary.jsx` | Y |  |
| `admin-panel/src/pages/Settings.jsx` | Y |  |
| `admin-panel/src/styles.css` | Y |  |
| `admin-panel/vite.config.js` | Y |  |
| `eslint.config.js` | Y |  |
| `package-lock.json` | Y |  |
| `package.json` | Y |  |
| `photo-portfolio/index.html` | Y |  |
| `photo-portfolio/package.json` | Y |  |
| `photo-portfolio/src/App.jsx` | Y |  |
| `photo-portfolio/src/api.js` | Y |  |
| `photo-portfolio/src/components/ContactForm.jsx` | Y |  |
| `photo-portfolio/src/components/Portfolio.jsx` | Y |  |
| `photo-portfolio/src/components/Preloader.jsx` | Y |  |
| `photo-portfolio/src/hooks/useIs3DCapable.js` | Y |  |
| `photo-portfolio/src/main.jsx` | Y |  |
| `photo-portfolio/src/scene/Darkroom.jsx` | Y |  |
| `photo-portfolio/src/scene/LightFieldFallback.jsx` | Y |  |
| `photo-portfolio/src/styles.css` | Y |  |
| `photo-portfolio/vite.config.js` | Y |  |
| `pro-portfolio/index.html` | Y |  |
| `pro-portfolio/package.json` | Y |  |
| `pro-portfolio/src/App.jsx` | Y |  |
| `pro-portfolio/src/api.js` | Y |  |
| `pro-portfolio/src/components/ContactForm.jsx` | Y |  |
| `pro-portfolio/src/components/Portfolio.jsx` | Y |  |
| `pro-portfolio/src/hooks/useIs3DCapable.js` | Y |  |
| `pro-portfolio/src/main.jsx` | Y |  |
| `pro-portfolio/src/scene/BuildPlane.jsx` | Y |  |
| `pro-portfolio/src/scene/BuildPlaneFallback.jsx` | Y |  |
| `pro-portfolio/src/styles.css` | Y |  |
| `pro-portfolio/vite.config.js` | Y |  |
| `render.yaml` | Y |  |
| `server/.env.example` | Y |  |
| `server/.node-version` | Y |  |
| `server/package.json` | Y |  |
| `server/server.js` | Y |  |
| `server/src/app.js` | Y |  |
| `server/src/config/passport.js` | Y |  |
| `server/src/config/tokens.js` | Y |  |
| `server/src/jobs/keepAlive.js` | Y |  |
| `server/src/middleware/auth.js` | Y |  |
| `server/src/middleware/authLockout.js` | Y |  |
| `server/src/middleware/rateLimits.js` | Y |  |
| `server/src/middleware/upload.js` | Y |  |
| `server/src/models/Admin.js` | Y |  |
| `server/src/models/AuthSession.js` | Y |  |
| `server/src/models/Contact.js` | Y |  |
| `server/src/models/Media.js` | Y |  |
| `server/src/models/PhotoContent.js` | Y |  |
| `server/src/models/ProContent.js` | Y |  |
| `server/src/models/SiteSettings.js` | Y |  |
| `server/src/models/TokenRevocation.js` | Y |  |
| `server/src/models/WhatsAppAuth.js` | Y |  |
| `server/src/routes/auth.js` | Y |  |
| `server/src/routes/contact.js` | Y |  |
| `server/src/routes/content.js` | Y |  |
| `server/src/routes/email.js` | Y |  |
| `server/src/routes/media.js` | Y |  |
| `server/src/routes/meta.js` | Y |  |
| `server/src/routes/settings.js` | Y |  |
| `server/src/routes/whatsapp.js` | Y |  |
| `server/src/services/cloudinary.js` | Y |  |
| `server/src/services/content.js` | Y |  |
| `server/src/services/deleteMediaAssets.js` | Y |  |
| `server/src/services/email.js` | Y |  |
| `server/src/services/contactWhatsApp.js` | Y |  |
| `server/src/services/mediaReferences.js` | Y |  |
| `server/src/services/oauthState.js` | Y |  |
| `server/src/services/whatsapp.js` | Y |  |
| `server/src/utils/whatsappPhoneNumber.js` | Y |  |
| `server/test/app.test.js` | Y |  |
| `server/test/authCookies.test.js` | Y |  |
| `server/test/contactNotifications.test.js` | Y |  |
| `server/test/deleteMediaAssets.test.js` | Y |  |
| `server/test/email.test.js` | Y |  |
| `server/test/mediaReferences.test.js` | Y |  |
| `server/test/mediaUpload.test.js` | Y |  |
| `server/test/oauthState.test.js` | Y |  |
| `server/test/photoReels.test.js` | Y |  |
| `server/test/whatsappPhoneNumber.test.js` | Y |  |
| `shared/CustomCursor.jsx` | Y |  |
| `shared/MediaViewer.jsx` | Y |  |
| `shared/PdfViewer.jsx` | Y |  |
| `shared/SiteContactDetails.jsx` | Y |  |
| `shared/cloudinaryBackgroundRemoval.js` | Y |  |
| `shared/custom-cursor.css` | Y |  |
| `shared/deviceRendering.js` | Y |  |
| `shared/media-viewer.css` | Y |  |
| `tsconfig.base.json` | Y |  |
| `turbo.json` | Y |  |
| `vercel.json` | Y |  |

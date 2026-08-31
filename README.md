# Registration Behavior Data Collection Portal

A **Next.js 14** + **TypeScript** + **TailwindCSS** web application that collects
real-world **registration behavior data** for MSc Computer Science research.

> This system does **not** perform fraud detection. It only collects behavioral,
> device, and contextual data from consenting users during account registration,
> for later offline research/ML analysis.

---

## 1. Tech Stack

- **Next.js 14** (App Router) + **TypeScript**
- **TailwindCSS** for styling
- **Upstash Redis** as storage (serverless, works on Vercel)
- **Recharts** for admin dashboard charts
- **Zod** for request validation

---

## 2. Setup (3 Steps)

### Step 1: Install dependencies
```bash
npm install
```

### Step 2: Create Upstash Redis (free, 2 minutes)
1. Go to https://upstash.com → Create free account
2. Click **Create Database** → Choose any region
3. Copy the **REST URL** and **REST Token**
4. Create `.env` file:
```bash
UPSTASH_REDIS_REST_URL="https://xxx.upstash.io"
UPSTASH_REDIS_REST_TOKEN="AXxx..."
ADMIN_ACCESS_TOKEN="any-long-random-string"
```

### Step 3: Run the app
```bash
npm run dev
```

- Registration form: `http://localhost:3000/`
- Admin panel: `http://localhost:3000/admin`

---

## 3. Deploy to Vercel

```bash
npm i -g vercel
vercel login
vercel
```

Then add environment variables in Vercel Dashboard:
- `UPSTASH_REDIS_REST_URL` → from Upstash
- `UPSTASH_REDIS_REST_TOKEN` → from Upstash
- `ADMIN_ACCESS_TOKEN` → your secret token

---

## 4. What Gets Captured (53 Features)

### Behavioral (22 features — client-side)
| Feature | Description |
|---|---|
| `typingSpeed` | Characters per minute |
| `dwellTime` | Avg ms a key is held down |
| `flightTime` | Avg ms between key release and next press |
| `hesitationTime` | Time from form focus to first keystroke |
| `backspaceCount` | Number of backspace presses |
| `pasteEvents` | Number of paste actions |
| `correctionRatio` | backspace / total keypresses |
| `copyPasteRatio` | paste / (backspace + paste + baseline) |
| `mouseDistance` | Total cursor travel in pixels |
| `mouseVelocity` | Average mouse speed |
| `mouseAcceleration` | Average mouse acceleration |
| `abnormalClickRate` | Clicks per second of form time |
| `formCompletionTime` | Total time from start to submit |
| `idleTime` | Time with no input activity |
| `tabSwitchCount` | Number of tab switches |
| `focusChangeCount` | Number of focus changes |

### Device (21 features — client-side)
| Feature | Description |
|---|---|
| `browser`, `browserVersion` | Browser name and version |
| `operatingSystem` | OS name and version |
| `screenResolution` | Screen width x height |
| `timezone`, `language` | User locale |
| `hardwareConcurrency` | CPU cores |
| `deviceMemory` | RAM in GB |
| `canvasFingerprint` | Canvas rendering hash |
| `webglFingerprint` | WebGL renderer hash |
| `webdriverDetected` | Is automation framework present |
| `headlessBrowser` | Is browser running headless |
| `browserPluginsCount` | Number of installed plugins |
| `cookiesEnabled` | Are cookies enabled |
| `localStorageEnabled` | Is localStorage available |
| `incognitoDetected` | Is private browsing detected |

### Network (4 features — server-side)
| Feature | Description |
|---|---|
| `ipAddress` | Client IP address |
| `country`, `region`, `city` | Geolocation |

---

## 5. Admin Panel

`/admin` is token-gated. Shows:
- Total Participants / Registrations
- Browser & OS distribution charts
- Average typing speed & completion time
- **Export Dataset CSV** — all 53 features in one CSV file

---

## 6. Research & Ethics Notes

- Registration requires **research consent checkbox**
- No passwords are collected or stored
- CSV export includes `full_name` and `email` — remove or hash these before distributing if your IRB requires de-identification
- IP geolocation uses free ip-api.com API (fails soft if unavailable)
- This system intentionally does **not** score, flag, or block any registration

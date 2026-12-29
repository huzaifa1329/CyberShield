# CyberShield

### Web-Based Vulnerability Detection and Cybersecurity Risk Assessment System

CyberShield is a web-based cybersecurity assessment platform developed to help users evaluate website security, identify potential vulnerabilities, assess security risks, and explore publicly available digital-footprint information through a centralized dashboard.

The platform integrates website security scanning, vulnerability classification, CVSS-based risk assessment, MITRE ATT&CK contextual mapping, OSINT discovery, scan history, PDF reporting, and administrative security monitoring.

**Academic Project:** University Semester Project

---

## Live Application

| Component | URL |
|---|---|
| Frontend Application | https://cyber-shield-one-beta.vercel.app |
| Backend API | https://cyber-shield-e9hu.vercel.app |
| API Health Check | https://cyber-shield-e9hu.vercel.app/api/v1/health |
| GitHub Repository | https://github.com/huzaifa1329/CyberShield |

---

## Key Features

### 1. User Authentication and Access Control
- User registration and login.
- Secure password hashing using Argon2.
- Server-side session-based authentication.
- HTTP-only session cookies.
- Protected user and administrator routes.
- Role-based access control.
- Password reset through email.

### 2. Website Security Assessment
- TLS/SSL configuration checks.
- DNS information and security-related checks.
- Limited TCP port scanning using Nmap.
- OWASP-related vulnerability and security checks.
- Vulnerability severity classification.
- CVSS 3.1-based risk assessment.
- MITRE ATT&CK contextual mapping for supported findings.

### 3. Scan Management and Reporting
- User dashboard.
- Website scan history.
- Detailed scan findings.
- Risk assessment overview.
- Stored scan results.
- PDF security assessment report generation.

### 4. OSINT and Digital Footprint Discovery
- Public DNS and domain information discovery.
- Certificate Transparency-based subdomain discovery.
- RDAP domain registration information.
- Publicly discoverable website links.
- Social profile candidates.
- Digital footprint report generation and storage.

OSINT results depend on publicly available information and source accessibility. Discovery is not exhaustive and does not guarantee identification of every asset, account, or subdomain associated with a target.

### 5. Administrator Dashboard
- Platform overview.
- User management.
- User account enable/disable controls.
- Security event review.
- Suspicious activity monitoring.
- Administrative audit logging.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend user interface |
| Vite | Frontend development and build tooling |
| Tailwind CSS | UI styling |
| React Router | Frontend routing |
| Axios | API communication |
| Framer Motion | UI animations |
| Recharts | Dashboard charts |
| Node.js | Backend runtime |
| Express 5 | REST API and middleware |
| MongoDB Atlas | Cloud database |
| Mongoose | Database models and data access |
| Zod | Environment and input validation |
| Argon2 | Password hashing |
| Express Rate Limit | Request rate limiting |
| Helmet | HTTP security headers |
| Nmap | Limited TCP network scanning |
| PDFKit | PDF report generation |
| Nodemailer | Password reset email delivery |

---

## System Architecture

CyberShield follows a client-server architecture.

1. The React frontend provides authentication, dashboards, website scanning, OSINT discovery, scan history, and administrative views.
2. The frontend communicates with the Express backend through REST API endpoints.
3. Backend middleware handles authentication, authorization, request validation, rate limiting, and security controls.
4. Dedicated scanner modules perform supported website, DNS, TLS, and network checks.
5. CVSS assessment and MITRE ATT&CK contextual mapping enrich supported security findings.
6. MongoDB stores user accounts, sessions, scan results, OSINT results, and administrative records.
7. The backend returns assessment results to the frontend and generates PDF reports when requested.

---

## API Overview

The backend exposes REST API route groups under `/api/v1`.

| Route Group | Purpose |
|---|---|
| `/api/v1/health` | API health check |
| `/api/v1/auth` | Authentication and account management |
| `/api/v1/scans` | Website security scanning |
| `/api/v1/osint` | OSINT and digital-footprint discovery |
| `/api/v1/reports` | Security report generation |
| `/api/v1/admin` | Administrative operations |

---

## Project Structure

```text
CyberShield/
│
├── client/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── routes/
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scanners/
│   │   ├── services/
│   │   └── validators/
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## Local Installation and Setup

### Prerequisites

- Node.js and npm.
- MongoDB Atlas account or compatible MongoDB instance.
- Nmap installed and accessible through the system PATH, or configured using `NMAP_PATH`.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/huzaifa1329/CyberShield.git
cd CyberShield
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

### 3. Install backend dependencies

Open another terminal from the project root:

```bash
cd server
npm install
```

### 4. Configure backend environment variables

Create a `.env` file inside the `server` directory using `server/.env.example` as a template.

```env
NODE_ENV=development
PORT=5000

CLIENT_URL=http://localhost:5173

MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER.mongodb.net/test

SESSION_SECRET=replace_this_with_a_random_secret_at_least_32_characters

NMAP_PATH=nmap

SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true

SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password

SMTP_FROM_NAME=CyberShield Security
```

Replace the placeholder values with your own configuration.

- `MONGODB_URI`: MongoDB connection string.
- `SESSION_SECRET`: A strong random secret of at least 32 characters.
- `CLIENT_URL`: Frontend origin allowed to communicate with the backend.
- `NMAP_PATH`: Nmap executable path.
- SMTP variables: Email configuration for password reset functionality.

SMTP credentials are required when using email-based password reset functionality.

### 5. Configure frontend environment variables

Create `client/.env` using `client/.env.example`.

```env
VITE_API_URL=http://localhost:5000/api/v1
```

### 6. Start the backend

From the `server` directory:

```bash
npm run dev
```

The backend runs on port `5000` by default.

Health endpoint:

```text
http://localhost:5000/api/v1/health
```

### 7. Start the frontend

From the `client` directory:

```bash
npm run dev
```

Vite will display the local frontend URL in the terminal, normally:

```text
http://localhost:5173
```

---

## Production Deployment

CyberShield is deployed using separate Vercel projects for the frontend and backend.

### Frontend Configuration

Set the following Vercel environment variable:

```env
VITE_API_URL=https://cyber-shield-e9hu.vercel.app/api/v1
```

### Backend Configuration

Configure the backend environment variables in Vercel, including:

```env
NODE_ENV=production
CLIENT_URL=https://cyber-shield-one-beta.vercel.app
MONGODB_URI=your_mongodb_connection_string
SESSION_SECRET=your_secure_random_secret
```

Configure SMTP and other required variables according to the backend environment configuration.

**Deployment Note:** Serverless hosting environments may restrict executable binaries, outbound network connections, request duration, and network scanning capabilities. Nmap-dependent functionality should be verified in the actual deployment environment.

---

## Production Build

To generate the frontend production build, run:

```bash
cd client
npm run build
```

The production build is generated in:

```text
client/dist
```

To preview the production build locally:

```bash
npm run preview
```

---

## Security Considerations

- Passwords are hashed using Argon2.
- Authentication uses server-side sessions and HTTP-only cookies.
- Protected endpoints enforce authentication and role-based access.
- Request validation is performed using Zod where implemented.
- Rate limiting helps reduce excessive requests.
- Helmet provides HTTP security headers.
- Target validation and SSRF-related protections restrict unsafe scanning targets.
- Security events and administrative actions can be recorded for review.

---

## Limitations

- Assessment results depend on target accessibility and scanner coverage.
- Nmap functionality requires a compatible runtime and executable.
- OSINT discovery depends on publicly available information sources.
- CVSS and MITRE ATT&CK enrichment is limited to supported findings.
- Findings do not guarantee that a target is secure or insecure.
- Deployment environments may restrict network scanning, executable binaries, request duration, or outbound connections.

---

## Responsible Use

CyberShield is intended for educational, defensive, and authorized security assessment purposes.

Users must obtain appropriate permission before scanning websites, domains, or networks. The project must not be used for unauthorized testing, disruption, or malicious activities.

---

## Academic Project Team

**CyberShield — Web-Based Vulnerability Detection and Cybersecurity Risk Assessment System**

- Muhammad Huzaifa Khan
- Mubeen Khalid

**Project Type:** University Semester Project



# CyberShield

### Web-Based Vulnerability Detection and Cybersecurity Risk Assessment System

CyberShield is a web-based cybersecurity assessment platform designed to help users evaluate the security posture of websites and review potential vulnerabilities through a centralized dashboard.

The platform combines website security scanning, vulnerability classification, risk assessment, scan history, PDF reporting, and public digital-footprint discovery in a single web application.

> **Academic Project:** University Semester Project

## Features

### User Authentication and Access Control
- User registration and login
- Secure password hashing using Argon2
- Server-side session-based authentication
- Protected user and administrator routes
- Role-based access control
- Password reset functionality through email

### Website Security Assessment
- TLS/SSL configuration checks
- DNS information and security-related checks
- Limited TCP port scanning using Nmap
- OWASP-related vulnerability and security finding checks
- Vulnerability severity classification
- CVSS-based risk assessment
- MITRE ATT&CK contextual mapping for supported findings

### Scan Management
- User dashboard
- Scan history and stored results
- Detailed scan findings
- Risk assessment overview
- PDF security assessment report generation

### OSINT and Digital Footprint Discovery
- Public DNS and domain-related information discovery
- Certificate transparency-based subdomain discovery
- RDAP domain registration information
- Publicly discoverable website links and social profile candidates
- Digital footprint report generation and storage

OSINT results depend on publicly available information and source accessibility. Discovery is not exhaustive and does not guarantee identification of every asset, account, or subdomain associated with a target.

### Administrator Dashboard
- Platform overview
- User management
- User account enable/disable controls
- Security event review
- Suspicious activity monitoring
- Administrative audit logging

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| Vite | Frontend development and build tooling |
| Tailwind CSS | UI styling |
| React Router | Frontend routing |
| Axios | API communication |
| Node.js | Backend runtime |
| Express | REST API and middleware |
| MongoDB Atlas | Cloud database |
| Mongoose | Database models and data access |
| Zod | Environment and input validation |
| Argon2 | Password hashing |
| Express Rate Limit | Request rate limiting |
| Helmet | HTTP security headers |
| Nmap | Limited TCP network scanning |
| PDFKit | PDF report generation |
| Nodemailer | Password reset email delivery |

## System Architecture

CyberShield follows a client-server architecture.

1. The React frontend provides registration, login, dashboards, scan forms, scan details, OSINT discovery, and administrative views.
2. The frontend communicates with the Express backend through REST API endpoints.
3. Backend middleware handles authentication, authorization, request validation, rate limiting, and security controls.
4. Scanner modules perform supported website and network checks.
5. Scan and OSINT results are stored in MongoDB through Mongoose models.
6. The backend returns assessment results to the frontend and generates PDF reports when requested.

## Security Considerations

- Passwords are hashed using Argon2.
- Authentication uses server-side sessions and secure cookie configuration.
- Protected endpoints enforce authentication and role-based access.
- Request validation is performed using Zod where implemented.
- Rate limiting helps reduce excessive requests.
- Target validation and SSRF-related protections restrict unsafe scanning targets.
- Security events and administrative actions can be recorded for review.

CyberShield is an academic security assessment tool and should only be used against systems the operator owns or has explicit permission to assess.

## Project Structure

```text
CyberShield/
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

## Local Setup

### Prerequisites
- Node.js and npm
- MongoDB Atlas account or compatible MongoDB instance
- Nmap installed and available on the system PATH, or configured through `NMAP_PATH`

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

```bash
cd ../server
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `server` directory using `server/.env.example` as a template.

Configure the MongoDB connection string, session secret, frontend origin, and optional SMTP credentials.

Create `client/.env` using `client/.env.example` as a template if a custom API URL is required.

### 5. Run the backend

From the `server` directory:

```bash
npm run dev
```

The API uses port 5000 by default.

Health endpoint:

```text
http://localhost:5000/api/v1/health
```

### 6. Run the frontend

From the `client` directory:

```bash
npm run dev
```

Vite will display the local frontend URL in the terminal.

## Production Build

From the `client` directory:

```bash
npm run build
```

This generates the production frontend build in the `client/dist` directory.

## Limitations

- Results depend on target accessibility, scanner coverage, and public information sources.
- Nmap functionality requires a compatible runtime and executable.
- OSINT discovery is based on available public sources and is not exhaustive.
- Findings are intended to support security review and do not constitute a guarantee that a target is secure or insecure.
- Deployment environments may restrict network scanning, executable binaries, request duration, or outbound connections.

## Responsible Use

CyberShield is intended for educational, defensive, and authorized security assessment purposes.

Users must obtain appropriate permission before scanning websites, domains, or networks. The project should not be used to perform unauthorized testing or disrupt systems.

## Academic Project

**CyberShield — Web-Based Vulnerability Detection and Cybersecurity Risk Assessment System**

University Semester Project

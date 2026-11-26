# EcoSphere Project Audit & Knowledge Base

Welcome to the **EcoSphere Engineering Audit Directory**. This folder maintains an immutable, version-controlled record of all architectural decisions, codebase audits, bug post-mortems, testing checklists, and phase-by-phase implementation logs for the EcoSphere full-stack platform.

---

## Directory Index

| Document | Format | Description | Target Audience |
| :--- | :--- | :--- | :--- |
| [**`PHASE_5_CODEBASE_AUDIT_AND_KNOWLEDGE_TRANSFER.md`**](./PHASE_5_CODEBASE_AUDIT_AND_KNOWLEDGE_TRANSFER.md) | Markdown | Complete 14-Part Comprehensive Architectural Audit, File-by-File Guide, Crypto Breakdown, and Viva Guide. | 2nd-Year CSE Student, Evaluators, Recruiters |
| [**`AUDIT_ACTIVITY_LOG.md`**](./AUDIT_ACTIVITY_LOG.md) | Markdown | Chronological engineering changelog recording every command, bugfix, configuration, and milestone completed. | Developers, Auditors |
| [**`../docs/FSD_Project_Phase_5_Codebase_Audit_and_Knowledge_Transfer.docx`**](../docs/FSD_Project_Phase_5_Codebase_Audit_and_Knowledge_Transfer.docx) | Word (.docx) | Formatted Microsoft Word deliverable with executive styling, callout cards, and formal verification sign-off. | Faculty Evaluation, Formal Submissions |

---

## Project Status At A Glance

* **Project Name:** EcoSphere — Full-Stack Carbon Intelligence Platform
* **Academic Institution:** BMS College of Engineering (BMSCE), Basavanagudi, Bengaluru
* **Current Phase Completed:** **Phase 10 (All 10 Phases Complete)** — Production CI/CD & Deployment Readiness
* **Deployment Targets:** Vercel (`vercel.json`) + Render (`render.yaml`) + GitHub Actions (`.github/workflows/ci.yml`)
* **Database Host:** Supabase Cloud PostgreSQL 17.11 (`aws-0-ap-south-1.pooler.supabase.com:5432/postgres`)
* **Local Servers:**
  * **Frontend Client:** `http://localhost:5173/` (Vite 8 + React 19)
  * **Backend API:** `http://localhost:5000/api/health` (Node.js 24 + Express 4)
* **Working Tree State:** Clean, fully verified, zero errors.

---

## 3-Minute Quick Reference for Viva / Faculty Evaluation

If asked to explain your project to a professor or external examiner:

1. **What makes EcoSphere unique?**
   * Unlike generic Western carbon calculators, EcoSphere is calibrated for urban India. It uses the **Central Electricity Authority (CEA) Baseline Database v19 Southern Regional Grid factor (0.716 kg CO2/kWh)** and the **India GHG Program (2023)** transport standards (BMTC bus at 0.038 kg/km, Namma Metro at 0.018 kg/km).
2. **How does authentication work?**
   * Passwords are encrypted with **bcrypt (10 rounds)**. Sessions are managed via stateless **HMAC-SHA256 JWT tokens** transmitted through **HttpOnly, SameSite=Lax cookies** to ensure 100% protection against Cross-Site Scripting (XSS) token harvesting.
3. **What is the database design?**
   * Relational PostgreSQL hosted on Supabase, managed via **Drizzle ORM** with 8 normalized tables: `users`, `emission_factors`, `onboarding_responses`, `activities`, `goals`, `badges`, `user_badges`, and `demo_activities`.


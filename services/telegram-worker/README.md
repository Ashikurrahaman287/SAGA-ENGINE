# Local Worker Foundation

The worker will run locally on the administrator's Windows host using Docker, with Python as its implementation language. It is expected to communicate with Supabase through a secure protocol approved by the project architecture; no protocol is implemented here.

## Configuration

Use `.env.worker.example` only as a variable inventory. Copy it to `.env.worker` for local non-committed configuration. `.env.worker` and `.env.worker.*` are ignored by the root `.gitignore`.

The template intentionally contains no static shared worker token, Supabase service-role key, Telegram API credentials, Telegram sessions, Ed25519 signing private key, or X25519 HPKE private key.

Worker identity and Ed25519 signing remain blocked by ADR-008. Worker challenge HPKE key handling remains blocked by ADR-007. Telethon integration, worker authentication, sessions, Docker execution, and polling are not part of this task.
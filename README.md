# CaptainHub Personal

A single-user video editor for localhost. Open the editor directly and use your own OpenAI API key for AI captions. The Docker setup includes PostgreSQL, Redis, RabbitMQ, and the caption and export workers.

## 1. Install the prerequisites

On Windows, install [Git for Windows](https://git-scm.com/install/windows) and [Docker Desktop](https://www.docker.com/products/docker-desktop/). Start Docker Desktop with Linux containers and wait for the engine to come up. Open PowerShell and check:

```powershell
git --version
docker version
docker compose version
```

Docker installs the application dependencies with `npm ci`, generates the PostgreSQL Prisma client, and builds the editor and renderer. The image also includes Node.js, FFmpeg, Chromium, and Python. A separate Windows Node.js installation and a host-side `npm install` are unnecessary for Docker.

## 2. Clone the personal repository

```powershell
git clone https://github.com/lovaraju431902/captainhubforself.git
cd captainhubforself
Copy-Item .env.example .env
notepad .env
```

| Setting | What to enter |
| --- | --- |
| `OPENAI_API_KEY` | Your key from [OpenAI API keys](https://platform.openai.com/api-keys). Caption generation uses your OpenAI account. Manual editing works with this field blank. |
| `AI_TRANSCRIPTION_PROVIDER` | Keep `openai` for this setup. |
| `CLOUDINARY_URL` | Optional. Copy the API environment variable from the [Cloudinary Console](https://console.cloudinary.com/). Leave blank to use the bundled assets. |
| `POSTGRES_PASSWORD`, `RABBITMQ_PASSWORD`, `REDIS_PASSWORD` | Set these before the first run. Use URL-safe characters such as letters, numbers, underscores, and hyphens. |
| `STORAGE_DRIVER` | Keep `local`. Docker saves project media in the `media` volume. |
| `PUBLIC_PORT`, `BETTER_AUTH_URL` | Defaults are `3000` and `http://127.0.0.1:3000`. Change both if you use a different port. The URL variable sets the editor's localhost origin. |

Compose builds the PostgreSQL connection string for you. The included database runs in Docker, so this setup needs no separate PostgreSQL server, Supabase account, or `DATABASE_URL` entry. Keep `.env` out of Git.

## 3. Build and run

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps -a
```

The first build downloads runtime dependencies and builds the app. The `migrate` service applies Prisma migrations to PostgreSQL on startup. Its expected state after finishing is `Exited (0)`. The API, caption worker, and render worker should stay up.

Open [CaptainHub Studio](http://127.0.0.1:3000/studio). Use that exact origin with the default configuration. Google sign-in and Razorpay are disabled in this edition.

## 4. Seed the optional Cloudinary library

After adding `CLOUDINARY_URL` to `.env`, run:

```powershell
docker compose run --rm --no-deps api node seed.mjs --dry-run
docker compose run --rm --no-deps api node seed.mjs
```

The dry run counts the bundled assets. The seed uploads public built-in template thumbnails, fonts, short MP4s, GIFs, and other indexed assets. It records each uploaded URL as it goes, so you can rerun it after an interruption. The editor uses the Cloudinary copy where available and falls back to the bundled asset. Rendering uses bundled copies.

## Where the data lives

| Data | Location |
| --- | --- |
| Projects, caption text, timeline edits, asset records, and job history | **PostgreSQL 16**, Docker service `postgres`, database `caption`. The Compose `postgres` volume is mounted at `/var/lib/postgresql/data`. |
| Uploaded source videos, video and audio clips, generated foreground masks, and MP4 exports | **Local Docker media volume**, shared by the API and workers at `/app/.studio/objects`. PostgreSQL stores the references. |
| Seeded thumbnails, fonts, and other built-in media | **Cloudinary**, when the seed runs. The local URL manifest is stored at `/app/.studio/objects/cloudinary-builtins.json`. Project uploads and exports stay in the local media volume. |
| Caption and export queues | **RabbitMQ**. Queue data uses the `rabbitmq` volume. Redis provides temporary caching. |

Docker Desktop manages the named volumes. They do not appear as folders inside your Git clone. A normal `docker compose down` preserves them. `docker compose down -v` removes the stack's volumes and deletes its local database and media.

The editor has a 24-hour project expiry after export. Download finished MP4s before the deadline if you want to keep a permanent copy.

## Everyday commands

```powershell
# Start the existing stack
docker compose up -d

# Inspect startup, migration, or worker errors
docker compose logs --tail=100 migrate api captions render

# Stop the stack and keep the data
docker compose down

# Pull and rebuild after updating the repo
git pull --ff-only
docker compose up -d --build
```

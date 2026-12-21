# CaptainHub Personal

This single-user edition runs with Docker Desktop on your computer. Open the editor directly. It has unlimited local credits and uses your own OpenAI account for AI captions. Docker binds the app to loopback, so keep this deployment local.

## First run in PowerShell

```powershell
Copy-Item .env.example .env
notepad .env
```

Set `OPENAI_API_KEY` from [OpenAI API keys](https://platform.openai.com/api-keys). For hosted built-in media, copy your API environment variable from the [Cloudinary Console](https://console.cloudinary.com/) into `CLOUDINARY_URL`. Keep these credentials in `.env`.

Start Docker Desktop, then run:

```powershell
docker compose up -d --build
docker compose ps
```

Open [the editor](http://127.0.0.1:3000/studio). The default URL uses `127.0.0.1`. If you change the port, update both `PUBLIC_PORT` and `BETTER_AUTH_URL` in `.env`.

## Seed Cloudinary assets

```powershell
docker compose run --rm --no-deps api node seed.mjs --dry-run
docker compose run --rm --no-deps api node seed.mjs
```

The seed uploads built-in template previews, thumbnails, fonts, short videos, GIFs and other indexed assets to your Cloudinary account. These are public delivery assets. Seed progress is saved after each upload, and rerunning skips files already seeded. Files without a seeded URL use the bundled local copy. Existing render workers use local copies for export. Uploaded project media and exports live in the local Docker volume.

```powershell
docker compose logs -f api captions render
docker compose down
```

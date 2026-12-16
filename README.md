# JDO Lead-opvolger

Prototype voor het vak Exploring AI (Business IT & Management, Inholland), gemaakt door Ahmet Temür.

JDO Academy heeft ongeveer 6.000 oude leads. Deze tool verdeelt ze in batches van 150, laat AI per interesse een openingsbericht schrijven, en deelt de WhatsApp-antwoorden van leads in (interesse, vraag, later, geen interesse, afgemeld) met een conceptantwoord. Een medewerker keurt alles goed.

## Techniek
- **Frontend:** HTML, CSS en JavaScript (`public/`)
- **Server:** Node.js met Express (`server.js`)
- **Database:** Supabase (PostgreSQL), tabellen in `schema.sql`
- **AI:** Google Gemini via een API-call vanaf de server
- **Hosting:** Render (`render.yaml`)

## Beveiliging
1. Prompt-injectie: berichten met instructies voor de AI gaan niet naar de AI en komen in het beveiligingslog.
2. Invoervalidatie: naam, telefoonnummer, dubbele nummers, max. 1.000 regels per import, max. 1.000 tekens per bericht.
3. Rate limiting: max. 10 AI-aanvragen per minuut en max. 10 inlogpogingen per 15 minuten.
4. Autorisatie: alleen medewerkers met het wachtwoord kunnen data zien. Row Level Security staat aan in Supabase zonder policies; alleen de server kan via beveiligde functies met een geheime code bij de data.
5. Privacy: de AI krijgt nooit telefoonnummers, alleen voornaam, interesse en bericht. Sleutels staan alleen op de server.

## Lokaal draaien
```
cp .env.example .env   # vul de waarden in
npm install
npm start
```

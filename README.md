# Chess Accounts

Eine eigenständige Website mit Registrierung und Login. Sie erstellt **keine Chess.com-Konten** und ist nicht mit Chess.com verbunden. Nach dem Login führt ein Link zur offiziellen Chess.com-Registrierung.

## Lokal starten

Voraussetzung: Node.js 20 oder neuer.

```bash
npm install
```

Erstelle eine Datei `.env` mit:

```env
SESSION_SECRET=hier_einen_langen_zufaelligen_geheimen_wert_eintragen
DB_DIR=./data
```

Dann:

```bash
npm start
```

Öffne http://localhost:3000

## Auf Render veröffentlichen

1. Lade alle Projektdateien in ein neues GitHub-Repository hoch.
2. Wähle auf Render **New → Blueprint** und verbinde das Repository.
3. Render liest `render.yaml` und richtet den Web Service ein.
4. Prüfe, dass `SESSION_SECRET` als generierter geheimer Wert gesetzt ist und `DB_DIR=/var/data` lautet.
5. Deploye. Der persistente Datenträger speichert Datenbank und Sessions auch nach einem Neustart.

Hinweis: Die Render-Konfiguration verwendet einen persistenten Datenträger (Starter-Plan). Ohne persistenten Datenträger können lokale SQLite-Daten bei Deploys/Neustarts verloren gehen. Alternativ kann später eine verwaltete PostgreSQL-Datenbank eingebaut werden.

## Sicherheit / Grenzen

- Passwörter werden mit bcrypt gehasht und nicht im Klartext gespeichert.
- Registrierung und Login sind rate-limitiert.
- Sessions werden serverseitig in SQLite gespeichert; Session-Cookies sind HttpOnly und in Produktion Secure.
- Verwende für echte Nutzer einen langen, geheimen `SESSION_SECRET`; veröffentliche ihn niemals in GitHub.
- Diese einfache Vorlage ist ein Startpunkt, kein unabhängig geprüfter Produktionsdienst. Vor öffentlichem Betrieb sollten Datenschutz, Backups, Monitoring, E-Mail-Verifizierung, Passwort-Reset und weitere Sicherheitsprüfungen ergänzt werden.
- Nutzername und Passwort dieser Website funktionieren **nicht automatisch** bei Chess.com. Chess.com-Konten müssen direkt bei Chess.com erstellt werden.

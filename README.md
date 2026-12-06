# crailslane.de

Statische Website der Crails Lane Capital UG (haftungsbeschränkt). Kein Framework, kein Build-Schritt.

- Inhalt liegt in `docs/` und wird über GitHub Pages ausgeliefert (Branch `main`, Ordner `/docs`).
- Domain: `docs/CNAME` = `crailslane.de`; `www` leitet GitHub automatisch auf die Apex-Domain um.
- Keine Cookies, kein Tracking, Schriften selbst gehostet (`docs/assets/fonts`, SIL OFL 1.1).
- Hintergrundanimation: `docs/assets/lanes.js` (Canvas, ohne Abhängigkeiten; pausiert in Hintergrund-Tabs, statisch bei „Bewegung reduzieren“, ohne JavaScript greift ein CSS-Fallback).

## Seiten

| Pfad | Datei |
|---|---|
| `/` | `docs/index.html` |
| `/en/` | `docs/en/index.html` |
| `/impressum/` | `docs/impressum/index.html` |
| `/datenschutz/` | `docs/datenschutz/index.html` |

## Lokal ansehen

```sh
cd docs && python3 -m http.server 8080
```

## DNS (checkdomain, Mail bleibt bei Microsoft 365)

| Host | Typ | Wert |
|---|---|---|
| (leer) | A | 185.199.108.153 |
| (leer) | A | 185.199.109.153 |
| (leer) | A | 185.199.110.153 |
| (leer) | A | 185.199.111.153 |
| www | CNAME | hewa55.github.io |
| _github-pages-challenge-hewa55 | TXT | Code aus GitHub › Settings › Pages |

MX, SPF, DKIM (selector1/selector2), autodiscover und MS-Verifizierung bleiben unverändert.

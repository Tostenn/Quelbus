# Documents sources

Fichiers d'origine lus par les scripts du dossier `scraper/` (lancés depuis `scraper/`).

| Fichier | Contenu | Utilisé par |
|---|---|---|
| `sotra-lignes-et-tarifs-2024-07.pdf` | Document SOTRA « Lignes et tarifs », édition de juillet 2024 : numéro, tarif, type et terminus de chaque ligne, à Abidjan et dans les villes de l'intérieur | `interior.py`, `fares.py` |
| `sotra-horaires.xlsx` | Premier et dernier départ par sens pour 10 lignes, avec la source de chaque horaire | `fares.py` |

```sh
cd scraper
python interior.py sources/sotra-lignes-et-tarifs-2024-07.pdf
python fares.py sources/sotra-lignes-et-tarifs-2024-07.pdf sources/sotra-horaires.xlsx
```

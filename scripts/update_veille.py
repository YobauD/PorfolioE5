#!/usr/bin/env python3
"""
Mise à jour automatique du fil de veille « chiffrement RSA ».

Lancé chaque jour par GitHub Actions (.github/workflows/veille.yml) :
1. lit des flux RSS Google News (français et anglais) ;
2. garde les articles qui parlent vraiment de RSA ou de cryptographie post-quantique ;
3. les classe par thème, fusionne avec les articles déjà connus, supprime les doublons ;
4. écrit data/veille.json, que la page veille.html affiche.

Uniquement la bibliothèque standard de Python : aucune dépendance à installer.
"""

import email.utils
import html
import json
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "data" / "veille.json"
MAX_PER_LANG = {"fr": 15, "en": 15}   # articles conservés par langue, pour garder du français
TIMEOUT = 20            # secondes par flux

FEEDS = [
    # (langue, requête Google News)
    ("fr", '"chiffrement RSA" OR "RSA-2048" OR "cryptographie post-quantique" OR "post-quantique" OR "menace quantique"'),
    ("en", '"RSA encryption" OR "RSA-2048" OR "post-quantum cryptography" OR "Shor\'s algorithm"'),
]

# Un article est retenu si son titre contient l'un de ces motifs...
KEEP = re.compile(
    r"\bRSA\b|RSA-?\d{3,4}|post-?quanti|quantum[- ]safe|quantum[- ]resist|"
    r"menace quantique|ordinateurs? quantiques?|quantum computers?|"
    r"\bPQC\b|ML-KEM|ML-DSA|algorithme de Shor|Shor'?s algorithm|"
    r"chiffrement|cryptograph|encryption|factori[sz]",
    re.IGNORECASE,
)
# ... et ne contient aucun de ceux-ci (RSA = aussi l'Afrique du Sud, une marque, un salon)
DROP = re.compile(
    r"rugby|cricket|springbok|football|soccer|south africa|afrique du sud|"
    r"RSA Conference|RSAC\b|insurance|assurance|revenu de solidarit|"
    # actualité des cryptomonnaies et de la bourse : hors sujet pour cette veille
    r"bitcoin|ethereum|hyperliquid|blockchain|cryptomonnaie|cryptocurrenc|\btoken|"
    r"prediction market|Seeking Alpha|StreetInsider|CryptoRank|Cryptonews|CryptoSlate|Crypto Briefing",
    re.IGNORECASE,
)

THEMES = [
    # L'ordre compte : le premier thème qui correspond est retenu
    ("normes", re.compile(r"NIST|ANSSI|ENISA|\bNSA\b|CISA|government|gouvernement|guidance|advisory|"
                          r"recommand|norme|standard|réglement|regulat|calendrier|deadline|deprecat|"
                          r"migration|transition|certification|ML-KEM|ML-DSA|FIPS", re.IGNORECASE)),
    ("quantique", re.compile(r"quanti|quantum|qubit|Shor", re.IGNORECASE)),
    ("attaques", re.compile(r"faille|vulnérab|vulnerab|attaque|attack|cass|crack|break|breach|"
                            r"CVE|exploit|fuite|leak", re.IGNORECASE)),
]


def google_news_url(query: str, lang: str) -> str:
    if lang == "fr":
        params = {"q": query, "hl": "fr", "gl": "FR", "ceid": "FR:fr"}
    else:
        params = {"q": query, "hl": "en-US", "gl": "US", "ceid": "US:en"}
    return "https://news.google.com/rss/search?" + urllib.parse.urlencode(params)


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (portfolio-veille-bot)"})
    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        return response.read()


def clean(text: str) -> str:
    text = html.unescape(re.sub(r"<[^>]+>", " ", text or ""))
    return re.sub(r"\s+", " ", text).strip()


def theme_of(title: str) -> str:
    for name, pattern in THEMES:
        if pattern.search(title):
            return name
    return "general"


def parse(xml_bytes: bytes, lang: str) -> list[dict]:
    items = []
    root = ET.fromstring(xml_bytes)
    for node in root.iter("item"):
        title = clean(node.findtext("title"))
        link = (node.findtext("link") or "").strip()
        source_node = node.find("source")
        source = clean(source_node.text) if source_node is not None and source_node.text else ""
        # Google News ajoute « - Nom du média » à la fin du titre : on le retire
        if source and title.endswith(" - " + source):
            title = title[: -len(" - " + source)].strip()
        pub = node.findtext("pubDate")
        try:
            date = email.utils.parsedate_to_datetime(pub).astimezone(timezone.utc)
        except (TypeError, ValueError):
            continue
        if not title or not link.startswith("http"):
            continue
        if not KEEP.search(title) or DROP.search(title + " " + source):
            continue
        items.append({
            "title": title,
            "link": link,
            "source": source or urllib.parse.urlparse(link).netloc,
            "date": date.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "lang": lang,
            "theme": theme_of(title),
        })
    return items


def key(item: dict) -> str:
    """Clé de dédoublonnage : le titre normalisé (un même article est souvent repris)."""
    return re.sub(r"[^a-z0-9]", "", item["title"].lower())[:90]


def main() -> int:
    previous = {"items": []}
    if OUTPUT.exists():
        try:
            previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            pass

    fresh, errors = [], []
    for lang, query in FEEDS:
        url = google_news_url(query, lang)
        try:
            fresh.extend(parse(fetch(url), lang))
        except Exception as exc:  # un flux en panne ne doit pas bloquer les autres
            errors.append(f"{lang}: {exc}")
            print(f"[avertissement] flux {lang} indisponible : {exc}", file=sys.stderr)

    if not fresh and errors:
        print("Aucun flux n'a répondu : le fichier existant est conservé.", file=sys.stderr)
        return 0

    merged = {}
    for item in fresh + previous.get("items", []):   # les nouveaux d'abord
        # les règles s'appliquent aussi aux articles déjà enregistrés
        if not KEEP.search(item["title"]) or DROP.search(item["title"] + " " + item.get("source", "")):
            continue
        item["theme"] = theme_of(item["title"])
        merged.setdefault(key(item), item)

    items = []
    for lang, limit in MAX_PER_LANG.items():
        same_lang = [i for i in merged.values() if i.get("lang") == lang]
        items += sorted(same_lang, key=lambda i: i["date"], reverse=True)[:limit]
    items.sort(key=lambda i: i["date"], reverse=True)

    # La date est réécrite à chaque passage, même sans nouvel article : la page affiche ainsi
    # la dernière vérification, et ce commit quotidien garde le dépôt actif (GitHub suspend
    # les tâches planifiées d'un dépôt public resté 60 jours sans activité).
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps({
        "topic": "Chiffrement RSA",
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sources": ["Google News (fr)", "Google News (en)"],
        "items": items,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(items)} articles enregistrés dans {OUTPUT.relative_to(ROOT)}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

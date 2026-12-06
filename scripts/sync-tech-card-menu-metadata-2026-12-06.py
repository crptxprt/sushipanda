#!/usr/bin/env python3
"""Sync confirmed portions and ingredient labels from the 6 Dec cards.

Recipes remain private in Supabase. This only updates the public menu snapshot.
"""

import json
from pathlib import Path

path = Path(__file__).resolve().parents[1] / 'site/menu.json'
menu = json.loads(path.read_text())
items = menu['items']
patches = {
    'sp-20261205-rainbow-roll': {'pieces': '8 kom.'},
    'sp-20261205-mango-ebi-crunch': {'pieces': '8 kom.'},
    'sp-20261205-miami-roll': {'pieces': '8 kom.'},
    '1f2639af': {
        'pieces': '157 g.',
        'ing_sr': 'Čuka salata, gomadare sos, limun, susam, krastavac',
        'ing_en': 'Chuka seaweed salad, gomadare sauce, lemon, sesame, cucumber',
    },
    '37fb6bad': {
        'pieces': '357 g.',
        'ing_sr': 'Dimljeni losos, avokado, čeri paradajz, edamame, spanać, zelena salata, tobiko, pirinčani papir, japanski majonez, ponzu sos, susam',
        'ing_en': 'Smoked salmon, avocado, cherry tomatoes, edamame, spinach, lettuce, tobiko, rice paper, Japanese mayonnaise, ponzu sauce, sesame',
    },
}
for key, patch in patches.items():
    assert key in items, key
    items[key].update(patch)
path.write_text(json.dumps(menu, ensure_ascii=False, separators=(',', ':')) + '\n')
print('Updated public metadata for', len(patches), 'dishes')

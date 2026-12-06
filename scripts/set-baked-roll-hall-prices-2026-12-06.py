#!/usr/bin/env python3
"""Publish confirmed hall prices for the four baked rolls in the public snapshot.

Wolt/Glovo prices are separate fields and must not be changed here.
The same patch must also be applied to public.docs in Supabase.
"""

import json
from pathlib import Path

menu = Path(__file__).resolve().parents[1] / 'site/menu.json'
data = json.loads(menu.read_text())
prices = {
    'sp-20261205-tori-cheese': 1200,
    'sp-20261205-aka-salmon': 1200,
    'sp-20261205-ebi-midori': 1200,
    'sp-20261205-ebi-yaki': 1300,
}
for key, price in prices.items():
    item = data['items'][key]
    assert item['cat'] == 'baked-sushi'
    item.update(price=price, available=True, pieces='8 kom.')
data['cats']['baked-sushi']['visible'] = True
menu.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
print('Updated four hall prices and opened baked-sushi category')

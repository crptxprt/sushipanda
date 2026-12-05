#!/usr/bin/env python3
"""Apply the owner's 5 Dec menu brief to the public fallback menu.

Excel column E is delivery pricing only. Existing hall prices are untouched.
New food without a confirmed hall price stays unavailable. Never use this
script to import the old private db-export into production.
"""

import argparse
import json
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
MENU = ROOT / 'site/menu.json'
RMAP = ROOT / 'site/rmap.json'
CITIES = ('Kragujevac', 'Kraljevo', 'Jagodina')

# Workbook row -> existing menu ID. Rows absent here are new food, handled below.
PRICE_ROWS = {
    5:'e7f5f155',6:'e77f4738',7:'cb4234bd',8:'8a06420d',9:'dafb9c26',
    10:'90ca85cd',11:'27890373',12:'452d650a',13:'b8650859',14:'ba037a87',
    16:'3ee1b4f8',17:'5930968b',18:'5e2af318',19:'5ac79054',20:'c0f6919d',
    21:'41b1d98f',22:'420df18a',23:'33f812fe',24:'14ee21a6',25:'593c44e2',
    28:'2dc81b77',29:'06d0d41f',30:'9769e140',31:'8472986a',32:'f2ab79dd',
    33:'39e2217b',34:'3fcb8bc3',35:'1dd994bd',36:'0b5397d3',37:'1c3cb695',
    38:'7d0fcd26',39:'0bcf7ca0',40:'7ff9da53',41:'14917e8c',42:'5d061c12',
    43:'3c9dbfda',44:'2b420e82',45:'3e8818ad',46:'569ed429',47:'d4f0782f',
    48:'12f0b5f2',49:'ccffd55e',50:'01fb7f0e',51:'6a1b7dde',52:'914c8e38',
    53:'eaa02939',54:'16366ff5',55:'655a0e45',56:'0bd6fcdd',57:'229910e5',
    58:'d87bf36d',59:'bee55218',60:'493cfeea',62:'50dd3d81',63:'bdeb2045',
    64:'1f2639af',68:'37fb6bad',69:'734ddd83',70:'8ee14c8c',71:'7c66ac59',
    72:'364dcb7c',73:'d5cfe29f',74:'9252bcb8',75:'e6735620',76:'28176a30',
    77:'7b66571f',78:'7ec25740',81:'f1a4f680',82:'bf7e5e9e',83:'11c1d5b9',
    85:'4e7947de',86:'a34d9f86',88:'fdab5018',89:'86ab34dd',90:'75f6158b',
    91:'24e68362',92:'94821fb3',93:'68d26175',94:'a57091fd',95:'144ab17c',
    96:'13849ffc',97:'1ffe6194',98:'212bd172',99:'bdb07a12',
}
GROUP_ROWS = {84:('0e286a50','7007b16d','sp-20261205-gyoza-shrimp'),
              87:('2b8f58db','f936ba65')}
REMOVED = {
    'b01af701', # Masago Sake
    'bac4ebe0', # Povrće Tempura
    '63ff321c', # Krusty Krab
    '95185ea0', # Prženi Pirinač sa Piletinom
    'ff8937f3', # Tori Teriyaki
    '788b2b29', # Suppai Sake
    'a617f1f3', # Pileća Salata
    '126f7fac','9e464757','9fe39939', # old Azura cocktails
}
PHOTO = lambda name: f'menu/{name}-2026.webp'


def add(items, key, cat, name, desc_sr, desc_en, ing_sr, ing_en,
        photo='', price=0, delivery=None, pieces='', available=False):
    assert key not in items, f'duplicate item {key}'
    next_sort = max((int(x.get('sort') or 0) for x in items.values() if x.get('cat') == cat), default=0) + 1
    item = dict(cat=cat, name_sr=name, name_en=name, desc_sr=desc_sr,
                desc_en=desc_en, ing_sr=ing_sr, ing_en=ing_en, pieces=pieces,
                price=price, badges=[], allergens=[], diet=[], img=PHOTO(photo) if photo else '',
                cut='', available=available, sort=next_sort)
    if delivery is not None:
        item['pw'] = {city: delivery for city in CITIES}
        item['pg'] = {city: delivery for city in CITIES}
    items[key] = item
    return item


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('workbook', type=Path)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    doc = json.loads(MENU.read_text())
    items, cats = doc['items'], doc['cats']
    source = openpyxl.load_workbook(args.workbook, data_only=True, read_only=True)['Cenovnik']
    delivery = {}
    for row, key in PRICE_ROWS.items():
        value = source.cell(row, 5).value
        assert key in items, (row, key)
        if value is not None:
            assert isinstance(value, (int, float)) and value > 0, (row, value)
            delivery[key] = int(value)
    for row, keys in GROUP_ROWS.items():
        value = source.cell(row, 5).value
        assert isinstance(value, (int, float)) and value > 0, row
        for key in keys:
            delivery[key] = int(value)

    # Existing products whose recipe or presentation changed. Clear stale cutouts.
    items['33f812fe'].update(name_sr='Tori', name_en='Tori',
        desc_sr='Sushi rolnica sa sočnom piletinom, krem sirom i avokadom, obložena hrskavim prženim lukom i prelivena aromatičnim unagi sosom.',
        desc_en='Sushi roll with juicy chicken, cream cheese and avocado, coated in crispy fried onion and finished with aromatic unagi sauce.',
        ing_sr='Piletina, krem sir, avokado, prženi luk, unagi sos, pirinač, nori',
        ing_en='Chicken, cream cheese, avocado, crispy onion, unagi sauce, rice, nori',
        img=PHOTO('tori-roll'), cut='')
    items['5ac79054'].update(name_sr='Filadelfia', name_en='Philadelphia',
        desc_sr='Sushi rolnica sa krem sirom i svežim krastavcem, obložena lososom i dekorisana krem sirom i zelenim tobikom.',
        desc_en='Sushi roll with cream cheese and fresh cucumber, wrapped in salmon and topped with cream cheese and green tobiko.',
        ing_sr='Krem sir, krastavac, losos, zeleni tobiko, pirinač, nori',
        ing_en='Cream cheese, cucumber, salmon, green tobiko, rice, nori',
        img=PHOTO('philadelphia-roll'), cut='')
    for key in REMOVED:
        assert key in items, key
        del items[key]

    # Existing hall prices remain unchanged. Spreadsheet column D is not approved for the restaurant.
    for key, value in delivery.items():
        if key in items:
            items[key]['pw'] = {city: value for city in CITIES}
            items[key]['pg'] = {city: value for city in CITIES}

    # The owner supplied Wolt prices for baked rolls in a screenshot. Hall prices are pending.
    baked = [
      ('tori-cheese','Tori Cheese',1400,
       'Zapečena sushi rolnica sa piletinom, krem sirom i svežim krastavcem, obložena susamom, sa zapečenim parmezanom i aromatičnim unagi sosom.',
       'Baked sushi roll with chicken, cream cheese and fresh cucumber, coated in sesame and topped with baked Parmesan and aromatic unagi sauce.',
       'Piletina, krem sir, krastavac, susam, parmezan, unagi sos, pirinač, nori',
       'Chicken, cream cheese, cucumber, sesame, Parmesan, unagi sauce, rice, nori'),
      ('ebi-midori','Ebi Midori',1400,
       'Zapečene maki rolnice sa gamborima, avokadom i krem sirom, prekrivene zlatno zapečenim parmezanom.',
       'Baked maki rolls with shrimp, avocado and cream cheese, topped with golden baked Parmesan.',
       'Gambori, avokado, krem sir, parmezan, pirinač, nori',
       'Shrimp, avocado, cream cheese, Parmesan, rice, nori'),
      ('ebi-yaki','Ebi Yaki',1500,
       'Zapečene sushi rolnice sa gamborima, dimljenim lososom, svežim krastavcem i krem sirom, prekrivene zlatno zapečenim parmezanom.',
       'Baked sushi rolls with shrimp, smoked salmon, fresh cucumber and cream cheese, topped with golden baked Parmesan.',
       'Gambori, dimljeni losos, krastavac, krem sir, parmezan, pirinač, nori',
       'Shrimp, smoked salmon, cucumber, cream cheese, Parmesan, rice, nori'),
      ('aka-salmon','Aka Salmon',1400,
       'Zapečena sushi rolnica sa lososom, krem sirom i svežim krastavcem, obložena crvenim tobikom i prelivena kremastim zapečenim parmezanom.',
       'Baked sushi roll with salmon, cream cheese and fresh cucumber, coated in red tobiko and topped with creamy baked Parmesan.',
       'Losos, krem sir, krastavac, crveni tobiko, parmezan, pirinač, nori',
       'Salmon, cream cheese, cucumber, red tobiko, Parmesan, rice, nori'),
    ]
    for slug, name, wolt, sr, en, ingredients_sr, ingredients_en in baked:
        item = add(items, f'sp-20261205-{slug}', 'baked-sushi', name, sr, en,
                   ingredients_sr, ingredients_en, photo=slug)
        item['pw'] = {city:wolt for city in CITIES} # Wolt screenshot; Glovo price unverified.

    food = [
      ('rainbow-roll','premium-rolls','Rainbow',15,'Šarena sushi rolnica sa krem sirom i krastavcem, prekrivena lososom, tunjevinom, gamborima i avokadom. Savršen spoj svežih ukusa i nežne teksture.','Colourful sushi roll with cream cheese and cucumber, topped with salmon, tuna, shrimp and avocado.','Krem sir, krastavac, losos, tuna, gambori, avokado, pirinač, nori','Cream cheese, cucumber, salmon, tuna, shrimp, avocado, rice, nori'),
      ('mango-ebi-crunch','premium-rolls','Mango Ebi Crunch',26,'Hrskavi tempura gambori, avokado i krem sir, prekriveni kriškama manga i aromatičnim unagi sosom.','Crispy tempura shrimp, avocado and cream cheese, topped with mango slices and aromatic unagi sauce.','Tempura gambori, avokado, krem sir, mango, unagi sos, pirinač, nori','Tempura shrimp, avocado, cream cheese, mango, unagi sauce, rice, nori'),
      ('miami-roll','premium-rolls','Miami Roll',27,'Sushi rolnica sa tempura gamborima, mesom krabe i dimljenim lososom.','Sushi roll with tempura shrimp, crab meat and smoked salmon.','Tempura gambori, meso krabe, dimljeni losos, pirinač, nori','Tempura shrimp, crab meat, smoked salmon, rice, nori'),
      ('miso-ramen','ramen','Miso Ramen',61,'Tradicionalni japanski ramen u bogatom i aromatičnom miso bujonu, sa rezancima, sočnom piletinom, mariniranim jajetom, pečurkama, svežim povrćem i nori algama.','Traditional Japanese ramen in a rich miso broth with noodles, juicy chicken, a marinated egg, mushrooms, fresh vegetables and nori.','Miso bujon, ramen rezanci, piletina, marinirano jaje, pečurke, povrće, nori','Miso broth, ramen noodles, chicken, marinated egg, mushrooms, vegetables, nori'),
      ('gyudon','hot-kitchen','Gyudon',79,'Prženi pirinač sa sočnom junetinom i povrćem, pripremljen u aromatičnom azijskom sosu.','Fried rice with juicy beef and vegetables in an aromatic Asian sauce.','Pirinač, junetina, povrće, azijski sos','Rice, beef, vegetables, Asian sauce'),
      ('beef-yaki-udon','hot-kitchen','Beef Yaki Udon',80,'Udon nudle sa sočnom junetinom i povrćem u aromatičnom azijskom sosu, posute susamom i mladim lukom.','Udon noodles with juicy beef and vegetables in an aromatic Asian sauce, finished with sesame and spring onion.','Udon nudle, junetina, povrće, azijski sos, susam, mladi luk','Udon noodles, beef, vegetables, Asian sauce, sesame, spring onion'),
      ('ebi-mango-salad','salats','Ebi Mango Salad',65,'Sveža i lagana salata sa sočnim gamborima, mangom, avokadom, krastavcem i edamameom, obogaćena aromatičnim prelivom od manga i đumbira, uz dodatak susama.','Fresh, light salad with juicy shrimp, mango, avocado, cucumber and edamame, with a mango and ginger dressing and sesame.','Gambori, mango, avokado, krastavac, edamame, mango-đumbir preliv, susam','Shrimp, mango, avocado, cucumber, edamame, mango-ginger dressing, sesame'),
      ('yuzu-avocado-salad','salats','Yuzu Avocado Salad',66,'Sveža salata sa kremastim avokadom, čeri paradajzom, krastavcem i miksom zelene salate, obogaćena aromatičnim ponzu prelivom sa medom i đumbirom, susamom i mladim lukom.','Fresh salad with creamy avocado, cherry tomatoes, cucumber and mixed greens, with a ponzu dressing, honey, ginger, sesame and spring onion.','Avokado, čeri paradajz, krastavac, zelena salata, ponzu, med, đumbir, susam, mladi luk','Avocado, cherry tomatoes, cucumber, mixed greens, ponzu, honey, ginger, sesame, spring onion'),
      ('kyuri-no-salad','salats','Kyuri no Salad',67,'Osvežavajuća japanska salata od hrskavih krastavaca, rotkvica i mladog luka, sa aromatičnim prelivom od soja sosa, belog luka, đumbira i susamovog ulja, posuta susamom.','Refreshing Japanese salad of crisp cucumbers, radishes and spring onion, with soy sauce, garlic, ginger and sesame oil dressing, topped with sesame.','Krastavac, rotkvica, mladi luk, soja sos, beli luk, đumbir, susamovo ulje, susam','Cucumber, radish, spring onion, soy sauce, garlic, ginger, sesame oil, sesame'),
      ('gyoza-shrimp','starters','Gyoze sa Gamborima',84,'Japanske gyoze sa sočnim punjenjem od gambora, hrskave spolja i mekane iznutra.','Japanese gyoza with juicy shrimp filling, crispy outside and tender inside.','Gyoza testo, gambori','Gyoza wrappers, shrimp'),
    ]
    for slug, cat, name, row, sr, en, ingredients_sr, ingredients_en in food:
        value = source.cell(row,5).value
        assert isinstance(value,(int,float)) and value>0, row
        add(items, f'sp-20261205-{slug}', cat, name, sr, en, ingredients_sr,
            ingredients_en, photo=slug, delivery=int(value))

    # PDF: restaurant prices for new bar items, tax included. No delivery prices supplied.
    cocktails = [
      ('mai-tai','Mai Tai',800,'Bacardi Carta Blanca, Carta Oro, Triple Sec, limeta, badem i ananas.','Bacardi Carta Blanca, Carta Oro, Triple Sec, lime, almond and pineapple.'),
      ('long-island','Long Island',840,'Malina, Absolut, Bacardi, Beefeater, Olmeca, Triple Sec, limun, Cinzano i kisela voda.','Raspberry, Absolut, Bacardi, Beefeater, Olmeca, Triple Sec, lemon, Cinzano and sparkling water.'),
      ('jack-frost','Jack Frost',650,'Olmeca Blanco, limeta, kokos i Blue Curaçao.','Olmeca Blanco, lime, coconut and Blue Curaçao.'),
      ('passion-aperol-sour','Passion Aperol Sour',720,'Absolut, Aperol, limun i marakuja.','Absolut, Aperol, lemon and passion fruit.'),
      ('strawberry-down','Strawberry Down',680,'Jagoda, Beefeater, slatka pavlaka, limun i kokos.','Strawberry, Beefeater gin, cream, lemon and coconut.'),
      ('jameson-pineapple','Jameson Pineapple',720,'Jameson, ananas, limun i šećerni sirup.','Jameson, pineapple, lemon and sugar syrup.'),
    ]
    mocktails = [
      ('tropical-passion','Tropical Passion',460,'Marakuja, ananas, pomorandža i limun.','Passion fruit, pineapple, orange and lemon.'),
      ('strawberry-tonic','Strawberry Tonic',430,'Jagoda, tonik i limun.','Strawberry, tonic and lemon.'),
    ]
    spirits = [('dostojna-sljiva','Dostojna Šljiva',320),('dostojna-viljamovka','Dostojna Viljamovka',310),
      ('jameson','Jameson',340),('olmeca-blanco','Olmeca Blanco',310),
      ('bacardi-carta-oro','Bacardi Carta Oro',320),('bacardi-carta-blanca','Bacardi Carta Blanca',300),
      ('beefeater','Beefeater',300),('absolut','Absolut',300),('triple-sec','Triple Sec',290),
      ('aperol','Aperol',330),('jagermeister','Jägermeister',330)]
    for slug,name,price,sr,en in cocktails:
        add(items,f'sp-20261205-{slug}','cocktails',name,sr,en,sr,en,price=price,available=True)
    for slug,name,price,sr,en in mocktails:
        add(items,f'sp-20261205-{slug}','mocktails',name,sr,en,sr,en,price=price,available=True)
    for slug,name,price in spirits:
        add(items,f'sp-20261205-{slug}','spirits',name,
            f'Žestoko piće, porcija 0,03 l.',f'Spirit, 30 ml serving.',
            name,name,price=price,pieces='0,03 l',available=True)

    cats['baked-sushi'] = dict(name_sr='Zapečeni sushi',name_en='Baked sushi',sort=0,visible=False)
    cats['mocktails'] = dict(name_sr='Bezalkoholni kokteli',name_en='Mocktails',sort=0,visible=True)
    cats['spirits'] = dict(name_sr='Žestoka pića',name_en='Spirits',sort=0,visible=True)
    order = ('dorucak','sashimi','nigiri','gunkan','hosomaki','futomaki','uramaki',
      'premium-rolls','baked-sushi','poke','ramen','supe','starters','salats',
      'hot-kitchen','side-dishes','coffee-cold-drinks','soft-drinks','teas','beer',
      'wines','sake','spirits','cocktails','mocktails','desserts')
    assert set(order)==set(cats)
    for sort,cat in enumerate(order,1): cats[cat]['sort']=sort

    rmap = json.loads(RMAP.read_text())
    stale = REMOVED | {'33f812fe','5ac79054'}
    rmap = {k:v for k,v in rmap.items() if v not in stale}
    assert all(v in items for v in rmap.values())
    missing_images = [x['img'] for x in items.values() if x.get('img') and not (ROOT/'site'/x['img']).is_file()]
    assert not missing_images, missing_images
    print(f'items={len(items)} categories={len(cats)} updated_delivery={len(delivery)} new_food={len(food)+len(baked)} new_bar={len(cocktails)+len(mocktails)+len(spirits)} removed={len(REMOVED)} recipe_links={len(rmap)}')
    if args.write:
        MENU.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n')
        RMAP.write_text(json.dumps(rmap,ensure_ascii=False,separators=(',',':'))+'\n')


if __name__ == '__main__': main()

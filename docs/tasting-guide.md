# The tasting guide

The app's Taste tab tells you what a cup should taste and feel like for a brewing method, a roast and
a type of coffee. This page says where that comes from, so anyone can check or improve it.

The text lives in [`apps/mobile/src/tasting.ts`](../apps/mobile/src/tasting.ts), the charts in
`apps/mobile/src/components/TasteCharts.tsx` and the screen in `apps/mobile/src/app/(tabs)/taste.tsx`.

## Two kinds of information

| On the screen                                                       | Where it comes from                                               |
| ------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Notes to look for** (the bars, the chips, "Don't go looking for") | Counted from the roasters' own tasting notes in this database     |
| **Everything else**                                                 | General guidance, written for this project from the sources below |

The screen says which is which. The general part is never shown as a roaster's claim or as a
measurement.

### Notes to look for

A bar is the share of beans, among those with tasting notes, that list at least one note in that
flavour family. The thin line is the same share over every bean with notes. Estimated flavours
(`bean_flavor_estimate`) are not counted.

At least 12 beans must match the roast and the type of coffee together. Otherwise the screen counts
the type alone, or the roast alone if the type also has fewer than 12, and says so.

### How it should feel

Acidity, sweetness, body and bitterness use the app's 1 to 4 scale. Each brewing method has a value
for a medium roast. The roast and the type of coffee then move it up or down, and the range drawn is
0.4 either side. These values are judgements, not data. They follow the sources for direction:

- Body follows the strength of the brew, so espresso, moka pot, Turkish coffee and the South Indian
  decoction are the heaviest and paper-filtered coffee the lightest [1].
- Darker roasts are less acid, fuller and more bitter. The few roasters here that publish these
  attributes say the same: average acidity falls from 2.8 for light roasts to 1.0 for dark ones, and
  body rises from 1.6 to 4.0 (2027-01-02).
- Cold brew is less sour and less bitter than the same coffee brewed hot [2].
- Robusta, monsooned coffee and chicory are all lower in acidity and heavier. Robusta and chicory
  are also more bitter.

### Taste it again as it cools

One study tasted the same coffee at six temperatures. Between 50 and 62 °C it was stronger overall,
more roasted and more bitter. Between 31 and 44 °C sweet and sour notes stood out [3]. In another,
most people found black coffee too hot above 70 °C [4]. Nothing was reported between 44 and 50 °C, so
the chart leaves that gap open.

### Fix the next cup

The map has the two axes of the coffee brewing control chart: how much the water takes out of the
coffee (left to right) and how strong the cup is (bottom to top). Sourness is higher when less is
extracted, and bitterness when more is [5][6]. What to change for each method is common brewing
advice.

### Faults

Phenol (medicine, sticking plaster), scorching (ash) and rancid oil on dark beans follow [7]. Sour,
grassy and mouldy beans follow [8]. The remaining ones, such as paper taste from an unrinsed filter
or coffee stewed on a hotplate, are common brewing advice.

## Changing it

- Every method, roast and type needs an `expect` or `line`, something that is **normal** and
  something that is a **fault**. A brewing method without an entry fails the type check.
- Keep what you notice and what it means short, and use tastes people know.
- Describe what to look for. Do not promise that it will be there.
- For a claim about taste that is not common brewing advice, add a source here.

## Sources

1. Gloess et al., _Comparison of nine common coffee extraction methods_, European Food Research and
   Technology, 2013. <https://doi.org/10.1007/s00217-013-1917-x>
2. Batali et al., _Sensory Analysis of Full Immersion Coffee_, Foods, 2022.
   <https://doi.org/10.3390/foods11162440>
3. _Influence of serving temperature on flavour perception and release of Bourbon Caturra coffee_,
   Food Chemistry, 2017. <https://doi.org/10.1016/j.foodchem.2016.09.113>
4. _Impact of beverage temperature on consumer preferences for black coffee_, Scientific Reports, 2022. <https://doi.org/10.1038/s41598-022-23904-4>
5. _Brew temperature, at fixed brew strength and extraction, has little impact on the sensory profile
   of drip brew coffee_, Scientific Reports, 2020. <https://doi.org/10.1038/s41598-020-73341-4>
6. _Effects of brew strength, brew yield, and roast on the sensory quality of drip brewed coffee_,
   Journal of Food Science, 2020. <https://doi.org/10.1111/1750-3841.15326>
7. Kaffeemacher, _Defects in coffee_.
   <https://kaffeemacher.de/en/blogs/coffee-knowledge/coffee-defects>
8. Perfect Daily Grind, _Coffee Defects & How to Avoid Them_.
   <https://perfectdailygrind.com/2018/01/coffee-defects-how-to-avoid-them-a-producers-guide/>

Sources 1, 3, 4 and 6 were read as abstracts only.

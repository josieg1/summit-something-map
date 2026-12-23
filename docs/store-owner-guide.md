# Store owner guide

Everyday changes, such as adding a flag or a shop, are made in Shopify. You don't need to touch the code.

- [Install the map](#install-the-map)
- [Add a new flag](#add-a-new-flag)
- [Add a local shop](#add-a-local-shop)
- [Set the "Become a stockist" link](#set-the-become-a-stockist-link)
- [Other settings](#other-settings)
- [If something looks wrong](#if-something-looks-wrong)

## Install the map

> **Check the file size first.** The section file is currently larger than Shopify's documented 256 KB limit, so Shopify may refuse to save it. If it does, ask your developer to follow [Known limits](developer-notes.md#known-limits).

1. In Shopify, go to **Online Store → Themes**. Duplicate your theme and work in the copy, so the live store isn't affected.
2. On the copy, open **Edit code**. In the **sections** folder, add a new file named `summit-map.liquid`.
3. Replace everything in it with the contents of `summit-map.liquid` from this project, then save.
4. Open **Customize** on the same copy. In the page picker at the top, choose **Pages**, then create a new template, for example `find-your-summit`.
5. In that template, choose **Add section → Summit map**. Remove or hide the default page section if you don't want its title above the map, then save.
6. Preview the copy on a computer and a phone. Publish it when you're happy.
7. Go to **Online Store → Pages** and add a page, for example "Find your summit". Set its **Theme template** to the one you made.
8. Add the page to your menu under **Navigation**.

The map shows the products in the collection with the handle `summit-flags`. To use a different one, pick it under **Collection** in the section's settings.

## Add a new flag

### One-time setup

Go to **Settings → Metafields and metaobjects → Products** and add these five fields. The key has to match exactly.

| Name | Key | Type | Example |
|---|---|---|---|
| Summit lat | `custom.summit_lat` | Decimal | 39.1178 |
| Summit lng | `custom.summit_lng` | Decimal | -106.4454 |
| Summit elevation ft | `custom.summit_elevation_ft` | Integer | 14433 |
| Summit name | `custom.summit_name` | Single line text | Mount Elbert |
| Summit location | `custom.summit_location` | Single line text | Sawatch Range, Colorado |

### For each flag

1. Create the product and make sure it's in the Summit Flags collection.
2. Fill in the five fields in the **Metafields** area of the product page.
3. If the summit is a state or country highpoint, add the product tag `Highpoint`, spelled exactly like that.
4. Save, then reload the map page.

Things to know:

- **Latitude and longitude are both needed for a pin.** Without them, the flag still appears in the list, but not on the map.
- **Coordinates west of Greenwich or south of the equator are negative.** Every longitude in the lower 48 states starts with a minus sign.
- **Include the state or country in the location.** It decides which region the flag is listed under. If the map doesn't recognize it, the flag goes under "More of the U.S." or "Around the world".
- **Filters are automatic.** "Colorado 14ers" needs an elevation of 14,000 ft or more and "Colorado" in the location. "Highpoints" needs the `Highpoint` tag. "International" goes by coordinates. "Parks & trails" needs "NP", "National" or "Trail" in the location. "Sold locally" needs a local shop.
- **Two flags at the same spot share one pin.** Their coordinates have to match to three decimal places.
- **To show something other than "Summit" as the card's label,** put it after the name with a middle dot: `Glacier NP · park high point`.

### Flags already on the map

The flags that were on the store when the map was made have their locations built in, so their fields can stay empty. To correct one, fill in all five fields. They replace the built-in entry completely, so a blank elevation or location shows as blank.

Built-in locations are tied to the product's URL handle. If you change the handle of one of those flags, fill in the five fields so it keeps its pin.

To take a flag off the map, remove it from the collection or unpublish it.

### Stickers, shirts and hoodies

Cards show matching gear when the gear's product title contains the summit's name and the word "sticker", "shirt", "tee" or "hoodie". Sold-out gear is hidden.

If an item doesn't match, or matches the wrong flag, add a single line text product metafield with the key `custom.summit_flag`. On the gear product, set it to the flag's handle, which is the last part of its web address, for example `mt-elbert-summit-flag`.

## Add a local shop

1. Open **Online Store → Themes → Customize** and go to the map page.
2. Under the **Summit map** section, choose **Add block → Local vendor**.
3. Pick the flag they sell and enter the shop name. Both are required, or the shop won't show.
4. Add the town, street address, short note and website if you have them.
5. For a shop pin on the map, add the shop's latitude and longitude.
6. Save.

A shop that carries several flags needs one block per flag. The section holds up to 50 blocks.

## Set the "Become a stockist" link

Summits with no local shop show "Run a shop near [summit]?". The link beside it stays hidden until you set it.

1. In the theme editor, click the **Summit map** section.
2. Under **Find it locally**, fill in **Stockist link**. It can be a wholesale form, your contact page, or an email link such as `mailto:you@example.com`.
3. Change **Stockist link label** if you want different wording, then save.

To remove this part of the card, turn off **Show local vendors on summit cards**. That also hides any shops you've added.

## Other settings

All of these are in the section's settings in the theme editor.

- **Text:** the heading, the intro line and the button label. Write `[count]` in the intro line to show the number of summits.
- **Layout:** *Full page* fills the screen and suits the map's own page. *Section* puts it inside a longer page.
- **Request a summit:** what shoppers see when a search finds nothing. If **Button link** is blank, it goes to `/pages/contact`.
- **More gear on summit cards:** turns gear on or off. If you have more than 250 products, choose a **Gear collection** that holds only gear, because the map reads the first 250.

## If something looks wrong

| What you see | What to check |
|---|---|
| A flag isn't in the list | It's in the Summit Flags collection and available on the Online Store |
| A flag is listed but has no pin | Latitude and longitude are both filled in |
| A pin is on the wrong side of the world | The longitude is missing its minus sign |
| A flag is in the wrong region | The location includes the state or country |
| "The map could not load" | Refresh. If it keeps happening, an outside map service may be down or blocked. Your developer can check the list in the developer notes |

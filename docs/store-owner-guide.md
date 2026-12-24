# Store owner guide

Everyday changes, such as adding a flag or a shop, are made in Shopify. You don't need to touch the code.

- [Install the map](#install-the-map)
- [Add a new flag](#add-a-new-flag)
- [Fill in locations automatically](#fill-in-locations-automatically)
- [Add a local shop](#add-a-local-shop)
- [Set the "Become a stockist" link](#set-the-become-a-stockist-link)
- [Other settings](#other-settings)
- [If something looks wrong](#if-something-looks-wrong)

## Install the map

Do this on a computer, not a phone.

### Before you start

- You need a Shopify login that can edit themes, pages, menus, products and settings.
- The store needs room for one more theme. Shopify limits how many a store can have.
- Know who can publish the theme, and when it's fine to do it. Publishing changes the live store.
- Open [summit-map.liquid](https://github.com/josieg1/summit-something-map/blob/main/summit-map.liquid) in a browser tab. No GitHub account is needed.

### 1. Add the map to a copy of the theme

1. In Shopify, go to **Online Store → Themes**. Open the **⋯** menu on the live theme and choose **Duplicate**. Do this right before installing, because later changes to the live theme won't be in the copy.
2. On the copy, open the **⋯** menu and choose **Edit code**.
3. Right-click the **sections** folder, choose **New file...**, name it `summit-map.liquid` and press Enter.
4. On the GitHub page, click **Copy raw file** (the two squares above the code). Copying this way gets the whole file; selecting the text by hand can miss some.
5. Back in Shopify, delete anything already in the new file, paste, and click **Save**. The last line should be `{% endschema %}`.

### 2. Make the map page's template

1. On the same copy, click **Edit theme** (called **Customize** in some stores).
2. Open the drop-down at the top that says **Home page**, choose **Pages**, then **Create template**.
3. Name it `find-your-summit`, base it on the default page, and create it.
4. Choose **Add section → Summit map**.
5. Hide the original page section so its title doesn't show above the map.
6. If the store has more than 250 products in all, click the **Summit map** section and choose a **Gear collection** that holds the stickers, shirts and hoodies. Without one, the map reads only the first 250 products, and some gear won't show.
7. Click **Save**.

### 3. Check it before publishing

The template can't be given to a page yet, because Shopify only offers templates from the live theme. The theme editor shows the map in the meantime, using any existing page as the sample.

- The climbers, terrain and place names appear, and the list beside them fills in.
- Clicking a climber opens its card with a photo and price, and **Shop this flag** opens the right product.
- Stickers, shirts and hoodies show on a card that should have them, such as Mount Sherman.
- The store's header doesn't cover the top of the map.
- The phone view in the editor works too: tap a climber, then drag the list up and down.

### 4. Put it live

1. In **Online Store → Themes**, find the copy under **Draft themes** and click **Publish**. The old theme moves to that list, so you can publish it again to go back.
2. Go to **Online Store → Pages → Add page**. Title it "Find your summit", set **Template** to `find-your-summit`, make it visible and save.
3. Go to **Content → Menus**, open the main menu, click **Add menu item**, link it to the new page and save.
4. Open the page on a real phone and check it once more.

The map shows the products in the collection with the handle `summit-flags`. To use a different one, pick it under **Collection** in the section's settings.

## Add a new flag

### One-time setup

Go to **Settings → Metafields and metaobjects → Products** and choose **Add definition** for each of these five fields. Shopify fills in the key from the name. Check that it matches the table exactly before saving, because the map looks for these keys.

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

## Fill in locations automatically

This optional setup uses Shopify Flow, Shopify's free automation app. When you add a flag, Flow finds the summit's name in the product title, looks it up in a built-in list of about 550 summits, and fills in the five fields. It works on the Basic plan.

If it can't be sure which summit you mean, it leaves the fields alone and tags the product `needs location`, and you fill them in by hand as described above.

### Set it up once

Create the five fields first, under [One-time setup](#one-time-setup). Then install **Shopify Flow** from the Shopify App Store, open it, and choose **Create workflow**.

1. **Trigger:** choose **Product added to store**.
2. **Add an action: Run code.** It has three boxes. Clear each one, then paste:

   Input:

   ```graphql
   query {
     product {
       title
     }
   }
   ```

   Output:

   ```graphql
   type Output {
     status: String!
     name: String!
     lat: String!
     lng: String!
     elevation: String!
     location: String!
   }
   ```

   Code: everything in [fill-summit-location.js](https://github.com/josieg1/summit-something-map/blob/main/shopify-flow/fill-summit-location.js). Use GitHub's **Copy raw file** button so nothing is missed.
3. **Add a condition** after it: the Run code variable **status**, equal to `found`.
4. On the **Then** side, add five **Update product metafield** actions, in this order. Pick the field from the list and type the value exactly as shown.

   | Field | Value |
   |---|---|
   | Summit name | `{{ runCode.name }}` |
   | Summit location | `{{ runCode.location }}` |
   | Summit elevation ft | `{{ runCode.elevation }}` |
   | Summit lat | `{{ runCode.lat }}` |
   | Summit lng | `{{ runCode.lng }}` |

5. After those, still on the **Then** side, add **Remove product tags** with the tag `needs location`.
6. On the **Otherwise** side, add a second condition: **status**, equal to `needs location`. On its **Then** side, add **Add product tags** with the tag `needs location`. Leave its **Otherwise** side empty.
7. Name the workflow "Fill in summit location" and turn it on.

### Test it

Add two draft products, wait a minute, and reload each one:

- `Mount Harvard Summit Flag | Colorado` should have all five fields filled in.
- `Test Peak Summit Flag` should have the tag `needs location` and empty fields.

Delete both afterwards. If nothing happened, open the workflow in Flow and look at its recent runs for an error.

### Using it

- **Put the summit's name first, then "Summit Flag",** as you do now. "Mt." and "Mount" both work.
- **Add the state or country after the name:** `Castle Peak Summit Flag | Colorado`. Many peaks share a name, and about 100 on the list are only filled in when the title says where they are.
- **Check each new pin on the map.** A summit that isn't on the list could share its name with one that is.
- **Give a duplicated product its new title as you duplicate it.** Flow reads the title once, when the product is created. A duplicate can also carry over the old flag's five fields, so if it's tagged `needs location`, replace them.
- **To run it again** after fixing a title, open the product and choose **More actions → Run Flow automation**. This replaces anything typed into the five fields if it finds a match.
- **Trails, parks and flags that aren't one summit** get the `needs location` tag too. Fill in the fields, or just remove the tag if the flag doesn't need a pin.
- **You still add the `Highpoint` tag yourself.**

## Add a local shop

1. Open **Online Store → Themes → Edit theme** and choose the `find-your-summit` template.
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
| A flag is listed but has no pin | Latitude and longitude are both filled in. If the product is tagged `needs location`, Flow didn't recognize the summit |
| A pin is on the wrong side of the world | The longitude is missing its minus sign |
| A flag is in the wrong region | The location includes the state or country |
| The new template isn't offered on the page | The theme copy is published. Shopify only lists templates from the live theme |
| Shopify won't save the file | All of it was pasted, from `{%- comment -%}` to `{% endschema %}`, and nothing else is in the file |
| "The map could not load" | Refresh. If it keeps happening, an outside map service may be down or blocked. Your developer can check the list in the developer notes |

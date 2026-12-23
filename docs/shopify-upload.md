# Automatic upload to Shopify

When `summit-map.liquid` changes on the `main` branch, GitHub uploads it to one Shopify theme as `sections/summit-map.liquid`. It doesn't change or delete the theme's other files, and it refuses to upload to the live theme.

Until the setup below is done, each run skips the upload and says which values are missing.

## One-time setup

### In Shopify (the store owner, or someone with the Themes permission)

1. Go to **Online Store → Themes** and duplicate the current theme. The upload goes to this copy.
2. Open the copy with **Edit code** or **Customize**. The theme ID is the number after `/themes/` in the browser's address bar.
3. Find the permanent store address, which ends in `.myshopify.com`, under **Settings → Domains**. The public web address won't work.
4. Install Shopify's free [Theme Access](https://apps.shopify.com/theme-access) app. Choose **Create theme password** and enter the details of the person setting up GitHub. Shopify emails them a link. It expires after 7 days and shows the password **only once**.

### In GitHub (someone with admin access to this repository)

Open **Settings → Secrets and variables → Actions**. On the **Secrets** tab, choose **New repository secret** and add these three:

| Name | Value |
|---|---|
| `SHOPIFY_THEME_PASSWORD` | The password from the Theme Access link |
| `SHOPIFY_STORE` | The store address, such as `example.myshopify.com` |
| `SHOPIFY_THEME_ID` | The theme copy's number, digits only |

Open the emailed link when you're ready to paste the password straight into GitHub. Don't send it by chat or email, or save it in a file here.

Then open the **Actions** tab, choose **Upload map to Shopify**, and click **Run workflow** to do the first upload.

## Everyday use

1. Change the files in `src/`, run `python3 src/build.py`, and push to `main`.
2. Check the run in the **Actions** tab. A green tick with "was uploaded" in the summary means the file is in the theme copy.
3. Preview the copy in Shopify, and publish it when it looks right.

The first time, also add the **Summit map** section to a page in the theme editor. The upload only delivers the file.

**After you publish the copy, uploads stop**, because it is now the live theme. Duplicate it again and put the new copy's number in `SHOPIFY_THEME_ID`.

Each upload replaces `sections/summit-map.liquid`, so edits made to that file in Shopify are lost. Settings chosen in the theme editor are kept.

## If a run fails

| Message | What to do |
|---|---|
| Map file is too large | The file is over Shopify's 256 KB limit. Make it smaller in `src/` and rebuild |
| Check SHOPIFY_THEME_ID | Save the secret again with only the number |
| Password was rejected | Check the store address. If it's right, create a new password in Theme Access |
| No themes match the ID | The copy was deleted or the number is wrong |
| Push theme files to the live theme? | The ID belongs to the published theme. Use an unpublished copy |

## Handing over

The new developer needs admin access to this repository and their own Theme Access password. They replace `SHOPIFY_THEME_PASSWORD` with it, and the store owner deletes the old password in the Theme Access app.

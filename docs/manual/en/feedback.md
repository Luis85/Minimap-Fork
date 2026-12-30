# Give feedback

Report a problem or suggest an idea for Minimap. Open **Help** › **Give Feedback…** from the app menu or select the same command in search (Ctrl+K, or ⌘K on a Mac). You can do this from the start page without opening a folder.

## New feedback

1. Under **Type**, choose **Problem** or **Idea**. Enter a short **Title** and describe what happened or what would help. For a problem, you can add **Steps to reproduce**.
2. Minimap saves your input automatically in your local profile. When you see **Saved to profile**, you can close the form and reopen the draft from the list later. The list shows each entry’s title, date and status. Select **New feedback** to start another draft.

To save a draft, keep the title within 256 characters and the description and steps to reproduce within 65,536 characters each. An emoji can count as more than one character. If your input is too long, shorten it or copy it before closing.

## Preview

You need the packaged Minimap app to preview and send an issue. The full issue text can be up to 65,536 characters, including headings, steps and any details you choose to include.

1. Fill in **Title** and **Description**, then select **Preview**. Minimap checks the GitHub account used by GitHub CLI (`gh`).
2. Check the title, text and **GitHub account** shown. The preview marks invisible characters, such as a tab shown as `⟦U+0009⟧`. A `⟦` you typed appears as `⟦⟦`. Copying and sending preserve the original characters. The issue will be public in the `MichaelKayos/Minimap` repository. Leave out personal details, local paths and credentials. The only details Minimap adds automatically are its version and your operating system. Select **Continue editing** to change the text or clear **Include version** and **Include operating system**.
3. When you’ve checked the preview, select **Create public issue**. If it succeeds, Minimap shows the issue number and a link. Once saved, the link is also available in the **Published** entry. If Minimap couldn’t save it, select **Save link to profile**. The issue is already public. Saving the link won’t send it again.

The entry shows **Sending…** while the issue is being submitted. You can see this status when you reopen the form or select the same feedback in another Minimap window. Keep Minimap and the window you sent it from open so they can receive the confirmation. The option to look for the issue appears only if the submission ends without a clear answer.

Just before sending, Minimap compares the login and account ID used by `gh` with the account in the preview. If either differs, Minimap stops the submission. If the account changes outside Minimap in the brief interval after that check, the issue can appear under a different name. If GitHub confirms a different login, Minimap shows both names and the link. If the names match but the account IDs differ, Minimap warns you about the account change.

## Unclear

1. If GitHub doesn’t confirm the submission, open the **Unclear** entry and select **Look for issue on GitHub**. Use the GitHub account shown in the preview. Minimap shows possible matches as far back as five minutes before the attempt, with each issue’s number, link and creation time. **Identical text** is a clue. An empty list leaves the submission unconfirmed.
2. Check the links. Select **This is my issue** for your own issue if it belongs to this feedback and is still unlinked. Issues already linked to other feedback and issues from other accounts with identical text appear as links for reference.
3. Select **None of these are mine** if you want to edit the draft again and none of the matches belongs to this feedback. The button appears when more than ten minutes have passed since the attempt according to GitHub’s clock at the end of the search. Sending again can create a duplicate issue, even after an empty search.

Minimap searches again after each choice. Review the matches again if they change. Only your confirmed choice links an issue or makes the draft editable again. To send again, open a fresh **Preview** and select **Create public issue** again.

## Back up feedback and start over

If the feedback file is damaged, restore it from a backup. If a newer version saved the file, update Minimap.

Minimap offers **Prepare backup** only if the file is damaged or was saved by a newer version. To start with an empty list, select this option and check the location shown. Selecting **Back up and start over** saves the file there and clears the list. If Minimap asks you to move the file yourself, use the path shown and reload feedback afterward.

## Copy text

Use **Copy text** to save the title and text, even when you can’t send them. If the clipboard is unavailable, copy the selected text from the field that appears.

If GitHub CLI is missing, install it in one of the locations shown in the message. If you’re signed out, run `gh auth login --hostname github.com` in a terminal. Then open the **Preview** again. For an **Unclear** entry, select **Look for issue on GitHub** instead. If GitHub is unreachable, check your connection. If you’ve reached the rate limit, wait before trying again.

# Give feedback

Report a problem or suggest an idea for Minimap. Open **Help** › **Give Feedback…** from the app menu or select the same command in search (Ctrl+K, or ⌘K on a Mac). You can do this from the start page without opening a folder.

## New feedback

1. Under **Type**, choose **Problem** or **Idea**. Enter a short **Title** and describe what happened or what would help. For a problem, you can add **Steps to reproduce**.
2. Minimap saves your input automatically in your local profile. When you see **Saved to profile**, you can close the form and reopen the draft from the list later. The list shows each entry’s title, date and status. Select **New feedback** to start another draft.

## Preview

1. Fill in **Title** and **Description**, then select **Preview**. Minimap checks the GitHub account used by GitHub CLI (`gh`).
2. Read the exact title and text and check the **GitHub account** shown. The issue will be public in the `MichaelKayos/Minimap` repository. Leave out personal details, local paths and credentials. The only details Minimap adds automatically are its version and your operating system. Select **Continue editing** to change the text or clear **Include version** and **Include operating system**.
3. When you’ve checked the preview, select **Create public issue**. If it succeeds, Minimap shows the issue number and a link. Once saved, the link is also available in the **Published** entry. If Minimap couldn’t save it, select **Save link to profile**. The issue is already public. Saving the link won’t send it again.

Just before sending, Minimap compares the login and account ID used by `gh` with the account in the preview. If either differs, Minimap stops the submission. If the account changes outside Minimap in the brief interval after that check, the issue can appear under a different name. If GitHub confirms the issue, Minimap then shows both names and the link.

## Unclear

If GitHub doesn’t confirm the submission, open the **Unclear** entry and select **Look for issue on GitHub**. If Minimap can uniquely match the issue, it shows the link. If the search returns the entry to a draft, check GitHub first in case the issue has since appeared. Minimap never resends automatically. To send again, open **Preview** and select **Create public issue**.

## Copy text

Use **Copy text** to save the title and text, even when you can’t send them. If the clipboard is unavailable, copy the selected text from the field that appears.

If GitHub CLI is missing, install it in one of the locations shown in the message. If you’re signed out, run `gh auth login` in a terminal and open the preview again. If GitHub is unreachable, check your connection. If you’ve reached the rate limit, wait before trying again.

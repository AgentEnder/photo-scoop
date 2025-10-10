# Facebook Feed Export - Quick Reference

## 🎯 What This Does

Downloads all photos from your Facebook feed, including:

-   Your own posts
-   Posts on your timeline by others
-   Posts where you're tagged
-   All photos from multi-image albums

## 🚦 Rate Limiting

Facebook limits to **200 API requests per hour**. The app handles this automatically:

-   Tracks remaining requests
-   Shows warnings when getting low
-   Automatically pauses when limit reached
-   Resumes when limit resets
-   **You can close the app and resume later!**

## 📝 Path Template Tokens

Customize where files are saved using these tokens:

| Token           | Description          | Example                |
| --------------- | -------------------- | ---------------------- |
| `{author}`      | Post author name     | `John_Doe`             |
| `{author_id}`   | Author's Facebook ID | `123456789`            |
| `{date_posted}` | Full date            | `2024-03-15`           |
| `{year}`        | Year only            | `2024`                 |
| `{month}`       | Month only           | `03`                   |
| `{day}`         | Day only             | `15`                   |
| `{time}`        | Time posted          | `14-30-25`             |
| `{post_id}`     | Post ID              | `987654321_123456789`  |
| `{album}`       | Album name (if any)  | `Summer_Vacation`      |
| `{index}`       | Image number         | `000`, `001`, `002`... |

### Template Examples

**Default**: `{year}/{month}/{author}_{date_posted}_{index}`  
Result: `2024/03/John_Doe_2024-03-15_000.jpg`

**By Author**: `{author}/{year}-{month}/{date_posted}_{time}_{index}`  
Result: `John_Doe/2024-03/2024-03-15_14-30-25_000.jpg`

**Flat**: `{author}_{date_posted}_{post_id}_{index}`  
Result: `John_Doe_2024-03-15_987654321_123456789_000.jpg`

## ⚡ Controls

| Button            | Action                                          |
| ----------------- | ----------------------------------------------- |
| **Start Export**  | Begin downloading (requires directory selected) |
| **Pause Export**  | Stop temporarily (can resume later)             |
| **Resume Export** | Continue from where you left off                |
| **Cancel Export** | Stop and clear all progress                     |

## 💾 Resumability

The export automatically saves progress:

-   ✅ Processed posts are remembered
-   ✅ Downloaded images are skipped
-   ✅ Pagination position is saved
-   ✅ Works across app restarts
-   ✅ Rate limit state persists

**To Resume**: Just click "Resume Export" - it will pick up exactly where it left off!

## ⚠️ Rate Limit Behavior

When you hit the limit:

1. App shows warning with countdown
2. Export automatically pauses
3. Timer counts down to reset (up to 1 hour)
4. Export automatically resumes
5. **OR** you can close the app and come back later!

## 📊 Progress Info

The UI shows:

-   Posts processed / total
-   Images downloaded / total
-   Current post being processed
-   Estimated time remaining
-   Rate limit status
-   Any errors encountered

## 🔧 Troubleshooting

### "Rate Limited" Warning

-   **Normal!** Facebook limits to 200 requests/hour
-   Wait for the countdown or close the app and resume later
-   Export will auto-resume when limit resets

### Photos Not Downloading

-   Check save directory has write permissions
-   Ensure enough disk space
-   Check error list for specific failures

### Export Stuck

-   Click "Pause" then "Resume"
-   If still stuck, "Cancel" and start fresh
-   Check console for error messages

### Resume Not Working

-   Make sure you're logged in with the same account
-   Check that you have valid permissions
-   Try canceling and starting fresh

## 🎨 UI Tips

-   **Token Help**: Click the `?` button to see all available template tokens
-   **Error Details**: Click to expand error list and see specifics
-   **Progress Bar**: Visual indicator of overall completion
-   **Dark Mode**: Automatically adapts to system theme

## 📱 Permissions Required

When logging in, you need to grant:

-   `public_profile` - Basic profile info
-   `email` - Email address
-   `user_posts` - **Required for feed access**

## 🔐 Privacy & Security

-   All data stays local on your computer
-   No cloud uploads or external services
-   Access token stored securely in Tauri store
-   You control exactly where files are saved
-   Can delete at any time

## 💡 Tips

1. **Start Small**: Try a small directory first to test the template
2. **Check Templates**: Use the token help to design your perfect path
3. **Monitor Progress**: Keep an eye on rate limits early on
4. **Be Patient**: Large exports can take hours due to rate limits
5. **Resume Anytime**: Don't worry about closing the app!

## 🚀 Typical Export Timeline

For a user with ~2000 posts:

-   **Initial Scan**: ~10-15 minutes (200 posts fetched)
-   **Rate Limit Hit**: Wait 1 hour
-   **Resume**: Another ~10-15 minutes (200 posts)
-   **Repeat**: Until all posts processed
-   **Total Time**: 10-15 hours spread over time

**Pro Tip**: Start the export, let it run until rate limited, then close the app and come back later!
